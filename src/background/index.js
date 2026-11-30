import {
  solveFullPage,
  solveImageQuestion,
  solveSingleQuestion,
} from './examSolver.js';
import {
  runAnalyseVisual,
  runChat,
  runCompareDocuments,
  runCorrectWriting,
  runExplainQuizAnswer,
  runGenerateFlashcards,
  runGenerateQuiz,
  runRevisionPlan,
  runSummarise,
  runTranslate,
  runWriteAssistant,
} from './assistantTasks.js';
import { getLocal, pullLibraryFromCloud, setLocal, syncLibraryToCloud } from '../shared/storage.js';

console.log('[StudyPulse] Background service worker active.');

const CONTEXT_MENU_ACTIONS = [
  { id: 'eg_explain', title: 'Explain in Simple Language', tab: 'chat', preset: 'explain_simple' },
  { id: 'eg_translate', title: 'Translate (Sinhala / English / Other)', tab: 'write', preset: 'translate' },
  { id: 'eg_correct', title: 'Correct Grammar & Spelling', tab: 'correct', preset: 'correct' },
  { id: 'eg_rewrite', title: 'Rewrite / Change Tone', tab: 'write', preset: 'tone' },
  { id: 'eg_summarise', title: 'Summarise & Key Points', tab: 'summarise', preset: 'summarise' },
  { id: 'eg_flashcards', title: 'Create Flashcards / Study Notes', tab: 'notes', preset: 'flashcards' },
  { id: 'eg_solve', title: 'Solve Selected Question', tab: 'solve', preset: 'solve' },
  { id: 'eg_ask', title: 'Ask StudyPulse Assistant', tab: 'chat', preset: 'ask' },
];

function setupContextMenus() {
  if (!chrome?.contextMenus) return;
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'eg_root',
      title: 'StudyPulse AI',
      contexts: ['selection', 'page'],
    });
    for (const item of CONTEXT_MENU_ACTIONS) {
      chrome.contextMenus.create({
        id: item.id,
        parentId: 'eg_root',
        title: item.title,
        contexts: ['selection', 'page'],
      });
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenus();
  pullLibraryFromCloud().catch(() => {});
});

chrome.runtime.onStartup?.addListener(() => {
  setupContextMenus();
  pullLibraryFromCloud().catch(() => {});
});

// Spaced-repetition reminder alarms
chrome.alarms?.onAlarm?.addListener((alarm) => {
  if (!alarm.name.startsWith('eg_rev_')) return;
  const topic = alarm.name.replace(/^eg_rev_\d+_/, '') || 'Scheduled Revision';
  chrome.notifications?.create(alarm.name, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'StudyPulse Spaced-Repetition Reminder',
    message: `Time to review: ${topic.replace(/_/g, ' ')}`,
    priority: 1,
  });
});

// Context menu click -> open floating assistant in active tab (or side panel fallback)
chrome.contextMenus?.onClicked?.addListener(async (info, tab) => {
  const cfg = CONTEXT_MENU_ACTIONS.find((a) => a.id === info.menuItemId);
  if (!cfg) return;
  const { extension_active } = await getLocal(['extension_active'], { extension_active: true });
  if (extension_active === false) return;

  const selectedText = info.selectionText || '';
  if (cfg.id === 'eg_solve' && tab?.id) {
    chrome.tabs
      .sendMessage(tab.id, { action: 'SOLVE_SELECTION_TEXT', text: selectedText })
      .catch(() => {});
    return;
  }

  const payload = {
    tab: cfg.tab,
    preset: cfg.preset,
    text: selectedText,
    pageUrl: info.pageUrl || tab?.url || '',
    pageTitle: tab?.title || '',
    ts: Date.now(),
  };
  await setLocal({ eg_pending_assistant_action: payload });

  if (tab?.id) {
    chrome.tabs
      .sendMessage(tab.id, { action: 'OPEN_FLOATING_ASSISTANT', payload })
      .catch(async () => {
        if (chrome.sidePanel?.open && tab?.windowId) {
          try {
            await chrome.sidePanel.open({ windowId: tab.windowId });
          } catch {}
        }
      });
  }
});

// Keyboard commands
chrome.commands?.onCommand?.addListener(async (command) => {
  const { extension_active } = await getLocal(['extension_active'], { extension_active: true });
  if (extension_active === false) return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  if (command === 'trigger_snip') {
    chrome.tabs.sendMessage(tab.id, { action: 'TRIGGER_SNIP_MODE' }).catch(() => {});
  } else if (command === 'toggle_assistant') {
    chrome.tabs.sendMessage(tab.id, { action: 'TOGGLE_FLOATING_ASSISTANT' }).catch(async () => {
      if (chrome.sidePanel?.open && tab.windowId) {
        try {
          await chrome.sidePanel.open({ windowId: tab.windowId });
        } catch {}
      }
    });
  }
});

// Unified async message dispatcher
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handleMessage(msg, sender)
    .then((res) => sendResponse(res))
    .catch((err) => {
      console.error('[StudyPulse Background] Error:', err);
      sendResponse({ success: false, error: err?.message || 'Unknown error' });
    });
  return true;
});

async function handleMessage(msg, sender) {
  switch (msg?.action) {
    // --- Part 1 Exam Solver & Screen Capture ---
    case 'SOLVE_SINGLE_QUESTION':
      return solveSingleQuestion(msg.questionData);

    case 'SOLVE_IMAGE_QUESTION':
      return solveImageQuestion(msg.imageData, msg.optionsList, msg.domContext);

    case 'SOLVE_FULL_PAGE':
      return solveFullPage(msg.pageData);

    case 'CAPTURE_VISIBLE_TAB': {
      const windowId = sender.tab && typeof sender.tab.windowId === 'number' ? sender.tab.windowId : null;
      return new Promise((resolve) => {
        chrome.tabs.captureVisibleTab(windowId, { format: 'png' }, (dataUrl) => {
          if (chrome.runtime.lastError) {
            resolve({ success: false, error: chrome.runtime.lastError.message });
          } else {
            resolve({ success: true, dataUrl });
          }
        });
      });
    }

    // --- Part 2 AI Features ---
    case 'AI_TRANSLATE': {
      const result = await runTranslate(msg.payload);
      return { success: true, result };
    }
    case 'AI_CHAT': {
      const result = await runChat(msg.payload);
      return { success: true, result };
    }
    case 'AI_EXPLAIN_TEXT': {
      const result = await runChat({
        messages: [
          {
            role: 'user',
            text:
              msg.payload?.mode === 'concept'
                ? `Explain this concept clearly with concrete, easy-to-follow examples:\n\n${msg.payload?.text}`
                : `Explain the following text in very simple, easy-to-understand language:\n\n${msg.payload?.text}`,
          },
        ],
        pageContext: msg.payload?.pageContext,
      });
      return { success: true, result };
    }
    case 'AI_SUMMARISE': {
      const result = await runSummarise(msg.payload);
      return { success: true, result };
    }
    case 'AI_COMPARE_DOCS': {
      const result = await runCompareDocuments(msg.payload);
      return { success: true, result };
    }
    case 'AI_GENERATE_QUIZ': {
      const result = await runGenerateQuiz(msg.payload);
      return { success: true, result };
    }
    case 'AI_EXPLAIN_QUIZ_ANSWER': {
      const result = await runExplainQuizAnswer(msg.payload);
      return { success: true, result };
    }
    case 'AI_GENERATE_FLASHCARDS': {
      const result = await runGenerateFlashcards(msg.payload);
      return { success: true, result };
    }
    case 'AI_REVISION_PLAN': {
      const result = await runRevisionPlan(msg.payload);
      return { success: true, result };
    }
    case 'AI_ANALYSE_IMAGE': {
      const result = await runAnalyseVisual(msg.payload);
      return { success: true, result };
    }
    case 'AI_WRITE': {
      const result = await runWriteAssistant(msg.payload);
      return { success: true, result };
    }
    case 'AI_CORRECT': {
      const result = await runCorrectWriting(msg.payload);
      return { success: true, result };
    }

    // --- Panel, Alarms, Sync ---
    case 'OPEN_SIDE_PANEL': {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (chrome.sidePanel?.open && tab?.windowId) {
        await chrome.sidePanel.open({ windowId: tab.windowId });
        return { success: true };
      }
      return { success: false, error: 'Side Panel API not available in this browser.' };
    }

    case 'SCHEDULE_REVISION_ALARM': {
      const { topic, delayMinutes, dayOffset } = msg.payload || {};
      const mins = delayMinutes || Math.max(1, (dayOffset || 1) * 1440);
      const safeTopic = (topic || 'Review').replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 32);
      const alarmName = `eg_rev_${Date.now()}_${safeTopic}`;
      chrome.alarms?.create(alarmName, { delayInMinutes: mins });
      return { success: true, alarmName };
    }

    case 'SYNC_LIBRARY_NOW': {
      const push = await syncLibraryToCloud();
      const pull = await pullLibraryFromCloud();
      return { success: true, push, pull };
    }

    default:
      return { success: false, error: `Unknown action: ${msg?.action}` };
  }
}
