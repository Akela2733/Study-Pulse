import {
  applyAnswerToCard,
  applyTextToPage,
  autoFillAllQuestions,
  extractQuestionFromCard,
  findAllQuestionCards,
  findQuestionCard,
  getPageSelectionContext,
  isVisibleElement,
  scrollAndCollectPage,
  startSelectionTracker,
} from './domExtractor.js';
import {
  applyStealthMark,
  attachAnswerDot,
  ensureInteractiveStyles,
  hideCursorSpinner,
  launchSnipOverlay,
  removeCardToast,
  sendBgMessage,
  showCardToast,
  showCursorSpinner,
  showModePill,
  showSideBanner,
  showStealthHud,
} from './overlays.js';
import {
  isAssistantMounted,
  mountOrUpdateAssistant,
  unmountAssistant,
} from './floatingAssistantHost.jsx';
import { DEFAULT_SETTINGS } from '../shared/constants.js';
import { getLocal, setLocal } from '../shared/storage.js';

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  console.log('[StudyPulse] Content script loaded.');
  startSelectionTracker();

  let extensionActive = true;
  const syncContentTheme = (themeMode) => {
    document.documentElement.dataset.spTheme = themeMode === 'light' ? 'light' : 'dark';
  };
  getLocal(['extension_active', 'theme_mode'], { extension_active: true, theme_mode: 'dark' }).then((res) => {
    if (res.extension_active !== undefined) extensionActive = res.extension_active;
    syncContentTheme(res.theme_mode);
  });

  chrome?.storage?.onChanged?.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.extension_active) {
      extensionActive = changes.extension_active.newValue;
      if (!extensionActive) unmountAssistant();
    }
    if (changes.theme_mode) syncContentTheme(changes.theme_mode.newValue);
    if (changes.solver_mode || changes.extension_active) {
      syncInlineButtons();
    }
    if (changes.assistant_open) {
      if (changes.assistant_open.newValue && extensionActive) {
        mountOrUpdateAssistant({ open: true, pageBridge });
      } else {
        unmountAssistant();
      }
    }
  });

  async function loadAllSolverSettings() {
    return getLocal(Object.keys(DEFAULT_SETTINGS), DEFAULT_SETTINGS);
  }

  // Page bridge exposed to Floating Assistant
  const pageBridge = {
    getPageContext: async () => getPageSelectionContext(),
    applyText: async ({ mode, text }) => applyTextToPage({ mode, text }),
    snipImage: () =>
      new Promise((resolve) => {
        if (!extensionActive) return resolve(null);
        launchSnipOverlay({
          getSettings: loadAllSolverSettings,
          onCapturedForAssistant: (dataUrl) => resolve(dataUrl),
        });
      }),
  };

  // Solve a single DOM question card
  async function solveCard(card, settings, mode) {
    if (!card || card.dataset.agySolving === 'true') return false;
    let solved = false;
    try {
      card.dataset.agySolving = 'true';
      setTimeout(() => {
        if (card) card.dataset.agySolving = 'false';
      }, 120000);
      ensureInteractiveStyles();

      const qData = extractQuestionFromCard(card);
      if (!qData || !qData.question) {
        card.dataset.agySolving = 'false';
        return false;
      }

      if (mode === 'invisible' && settings.invisible_spinner === true) showCursorSpinner();
      if (mode !== 'invisible') {
        card.classList.add('agy-card-solving');
        if (mode === 'explain') {
          showCardToast(card, '⚡ Solving with AI...', true);
          if (settings.explain_side_banner !== false) showSideBanner(qData, null, true);
        }
      }

      const resp = await sendBgMessage({ action: 'SOLVE_SINGLE_QUESTION', questionData: qData });
      if (mode !== 'invisible') card.classList.remove('agy-card-solving');

      if (resp?.success && resp.result) {
        solved = true;
        const r = resp.result;
        if (mode === 'invisible') {
          if (settings.invisible_autofill !== false) {
            const applied = applyAnswerToCard(card, r);
            if (settings.invisible_answer_dot === true) attachAnswerDot(card, applied);
          }
          if (settings.invisible_clipboard !== false) {
            navigator.clipboard?.writeText(r.answerText || r.correctOption || '').catch(() => {});
          }
        } else if (mode === 'stealth') {
          if (settings.stealth_autofill === false) {
            if (settings.stealth_highlight_only !== false) {
              applyStealthMark(card, r);
            } else if (settings.stealth_hints_only) {
              showStealthHud(
                Array.isArray(r.dropdownAnswers) && r.dropdownAnswers.length > 0
                  ? r.dropdownAnswers.join(' ➔ ')
                  : r.correctOption || r.answerText
              );
            }
          } else {
            applyAnswerToCard(card, r);
          }
        } else {
          if (settings.explain_autofill !== false) {
            applyAnswerToCard(card, r);
            card.classList.add('agy-card-success');
            setTimeout(() => card.classList.remove('agy-card-success'), 2000);
          }
          if (settings.explain_side_banner !== false) showSideBanner(qData, r, false);
          const ansPreview =
            Array.isArray(r.dropdownAnswers) && r.dropdownAnswers.length > 0
              ? r.dropdownAnswers.join(' ➔ ')
              : r.correctOption
              ? `${r.correctOption}) ${r.answerText}`
              : r.answerText;
          showCardToast(card, `✓ Solved: ${ansPreview}`, false);
        }
      } else {
        const errText = resp?.error || 'Failed to solve question';
        if (mode === 'explain') {
          showCardToast(card, `⚠️ ${errText}`, false);
          if (settings.explain_side_banner !== false) showSideBanner(qData, { isError: true, error: errText }, false);
        }
      }
    } catch (err) {
      console.warn('[Interactive Solver Error]:', err);
    } finally {
      hideCursorSpinner();
      if (card) card.dataset.agySolving = 'false';
    }
    return solved;
  }

  // Double-click solving
  document.addEventListener('dblclick', async (e) => {
    if (!extensionActive) return;
    try {
      const settings = await loadAllSolverSettings();
      if (settings.extension_active === false) return;
      const mode = settings.solver_mode || 'stealth';
      if (
        settings.enable_double_click === false ||
        (mode === 'invisible' && settings.invisible_double_click === false) ||
        (mode === 'stealth' && settings.stealth_double_click === false) ||
        (mode === 'explain' && settings.explain_autofill === false)
      ) {
        return;
      }
      const card = findQuestionCard(e.target);
      if (!card) return;
      window.getSelection()?.removeAllRanges();
      await solveCard(card, settings, mode);
    } catch (err) {
      console.warn('[DoubleClick Solver Error]:', err);
    }
  });

  // Inline "StudyPulse AI" pill buttons on question cards in Stealth & Explain modes
  const injectedHosts = new Set();
  let buttonsEnabled = false;
  let syncDebounce = null;
  let qidCounter = 0;

  const normalizeSpace = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const isPointsBadge = (el) => {
    const t = normalizeSpace(el);
    return t.length <= 16 && /^\d+(\.\d+)?\s*(pts?|points?)\.?$/i.test(t);
  };

  function findPointsEl(card) {
    const explicit = card.querySelector('.question_points_holder, .question_points, .points');
    if (explicit && !explicit.closest('[data-agy-btn-host]')) return explicit.closest('.question_points_holder') || explicit;
    for (const el of card.querySelectorAll('*')) {
      if (
        !el.closest('[data-agy-btn-host]') &&
        el.children.length <= 4 &&
        isPointsBadge(el) &&
        !(el.parentElement && isPointsBadge(el.parentElement)) &&
        isVisibleElement(el)
      ) {
        return el;
      }
    }
    return null;
  }

  function findQuestionHeaderSlot(card, allCards) {
    for (let cur = card; cur && cur !== document.body && cur !== document.documentElement; cur = cur.parentElement) {
      const pts = findPointsEl(cur);
      if (pts) return { el: pts, before: true, pts: true };
      for (const el of cur.querySelectorAll('*')) {
        if (!el.closest('[data-agy-btn-host]') && el.children.length <= 2 && /^question\s*\d+/i.test(normalizeSpace(el)) && normalizeSpace(el).length <= 40 && isVisibleElement(el)) {
          let row = el;
          while (row.parentElement && row.parentElement !== cur && row.parentElement.children.length < 2) row = row.parentElement;
          const parent = row.parentElement;
          if (parent) {
            const last = parent.lastElementChild;
            return last && last !== row ? { el: last, before: true } : { el: parent, append: true };
          }
        }
      }
      if (allCards.some((other) => other !== card && cur.parentElement?.contains(other))) break;
    }
    return null;
  }

  function createPillHost(card) {
    const host = document.createElement('div');
    host.setAttribute('data-agy-btn-host', 'true');
    const shadow = host.attachShadow({ mode: 'closed' });
    let iconUrl = '';
    try {
      if (chrome.runtime?.id) iconUrl = chrome.runtime.getURL('icons/icon48.png');
    } catch {}

    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; margin: 8px 0 18px; }
      :host([data-inline]) { display: inline-block; margin: 0 14px; vertical-align: middle; }
      :host([data-inline]) .row { display: block; }
      :host([data-inline]) button { padding: 4px 12px 4px 5px; font-size: 12px; }
      :host([data-inline]) img { width: 18px; height: 18px; }
      .row { display: flex; justify-content: flex-end; }
      button {
        all: unset; box-sizing: border-box; cursor: pointer;
        display: inline-flex; align-items: center; gap: 8px;
        padding: 7px 14px 7px 8px; border-radius: 999px;
        background: #101317; color: #F5F6F8;
        border: 1px solid #2F66DC;
        box-shadow: 5px 5px 10px rgba(0, 0, 0, .68);
        font: 600 13px/1 system-ui, 'Segoe UI', Roboto, sans-serif;
        transition: box-shadow .2s, background .2s, transform .1s;
      }
      button:hover { background: #15191F; box-shadow: 7px 7px 13px rgba(0, 0, 0, .76); }
      button:active { transform: scale(0.97); box-shadow: inset 3px 3px 6px rgba(0, 0, 0, 0.5); }
      img { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; display: block; }
      .label b { color: #2F66DC; font-weight: 700; }
      button[data-state="solving"] { cursor: progress; border-color: #2F66DC; }
      button[data-state="solving"] img { animation: spin 1s linear infinite; }
      button[data-state="done"] { background: #101317; border-color: #2F66DC; }
      button[data-state="error"] { border-color: #D94A44; }
      :host-context(html[data-sp-theme="light"]) button { background: #FFFFFF; color: #111111; box-shadow: 4px 4px 10px rgba(0, 0, 0, .16); }
      :host-context(html[data-sp-theme="light"]) button:hover { background: #FFFFFF; }
      :host-context(html[data-sp-theme="light"]) .label b { color: #B45400; }
      @keyframes spin { to { transform: rotate(360deg); } }
    `;
    const row = document.createElement('div');
    row.className = 'row';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = 'Answer this question with StudyPulse AI';
    btn.innerHTML = `${iconUrl ? `<img src="${iconUrl}" alt="">` : ''}<span class="label">StudyPulse <b>AI</b></span>`;
    row.appendChild(btn);
    shadow.append(style, row);

    const stop = (ev) => ev.stopPropagation();
    ['dblclick', 'mousedown', 'mouseup'].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener('click', async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (!extensionActive || btn.dataset.state === 'solving') return;
      const settings = await loadAllSolverSettings();
      const mode = settings.solver_mode || 'stealth';
      if (mode !== 'stealth' && mode !== 'explain') return;
      btn.dataset.state = 'solving';
      btn.querySelector('.label').innerHTML = 'Solving…';
      const ok = await solveCard(card, settings, mode);
      if (ok) {
        btn.dataset.state = 'done';
        btn.querySelector('.label').innerHTML = '✓ Answered';
        setTimeout(() => {
          btn.dataset.state = 'idle';
          btn.querySelector('.label').innerHTML = 'StudyPulse <b>AI</b>';
        }, 2500);
      } else {
        btn.dataset.state = 'error';
        btn.querySelector('.label').innerHTML = 'Retry <b>StudyPulse AI</b>';
      }
    });
    return host;
  }

  function renderPillButtons() {
    if (!buttonsEnabled) return;
    const cards = findAllQuestionCards();
    document.querySelectorAll('[data-agy-btn-host]').forEach((h) => {
      if (!h.isConnected || !h._agyCard?.isConnected || !cards.includes(h._agyCard)) {
        h.remove();
        injectedHosts.delete(h);
      }
    });
    cards.forEach((card) => {
      if (!card.dataset.agyQid) card.dataset.agyQid = String(++qidCounter);
      const qid = card.dataset.agyQid;
      const existing = Array.from(document.querySelectorAll('[data-agy-btn-host]')).filter(
        (el) => el.getAttribute('data-agy-for') === qid
      );
      if (existing.length === 1 && existing[0].isConnected) return;
      existing.forEach((el) => {
        el.remove();
        injectedHosts.delete(el);
      });
      const host = createPillHost(card);
      host.setAttribute('data-agy-for', qid);
      host._agyCard = card;
      injectedHosts.add(host);

      const slot = findQuestionHeaderSlot(card, cards);
      if (!slot) {
        const hdr = card.querySelector('.header, [class*="header"]');
        if (hdr) {
          host.setAttribute('data-inline', 'true');
          hdr.appendChild(host);
        } else {
          card.insertAdjacentElement('afterbegin', host);
        }
      } else {
        host.setAttribute('data-inline', 'true');
        if (slot.append) slot.el.appendChild(host);
        else {
          const floatRight = getComputedStyle(slot.el).float === 'right';
          slot.el.insertAdjacentElement(floatRight ? 'afterend' : 'beforebegin', host);
          if (floatRight) host.style.float = 'right';
        }
      }
    });
  }

  async function syncInlineButtons() {
    const { extension_active, solver_mode } = await getLocal(['extension_active', 'solver_mode'], {
      extension_active: true,
      solver_mode: 'stealth',
    });
    const mode = solver_mode || 'stealth';
    buttonsEnabled = extension_active !== false && (mode === 'stealth' || mode === 'explain');
    if (buttonsEnabled) renderPillButtons();
    else {
      injectedHosts.forEach((h) => h.remove());
      injectedHosts.clear();
    }
  }

  new MutationObserver(() => {
    if (buttonsEnabled) {
      clearTimeout(syncDebounce);
      syncDebounce = setTimeout(renderPillButtons, 400);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  syncInlineButtons();

  // Check if floating assistant was left open
  getLocal(['assistant_open', 'extension_active'], { assistant_open: false, extension_active: true }).then((res) => {
    if (res.assistant_open && res.extension_active !== false) {
      mountOrUpdateAssistant({ open: true, pageBridge });
    }
  });

  // Message listener
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'EXTRACT_QUESTIONS_WITH_SCROLL') {
      scrollAndCollectPage()
        .then((res) => sendResponse(res))
        .catch((err) => sendResponse({ success: false, error: err.message }));
      return true;
    }
    if (msg.action === 'AUTO_FILL_ANSWERS') {
      try {
        sendResponse({ success: true, filledCount: autoFillAllQuestions(msg.questions) });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
      return true;
    }
    if (msg.action === 'TRIGGER_SNIP_MODE') {
      if (!extensionActive) {
        sendResponse({ success: false, error: 'Extension is turned OFF' });
        return true;
      }
      launchSnipOverlay({ getSettings: loadAllSolverSettings });
      sendResponse({ success: true });
      return true;
    }
    if (msg.action === 'GET_PAGE_CONTEXT') {
      sendResponse({ success: true, context: getPageSelectionContext() });
      return true;
    }
    if (msg.action === 'APPLY_PAGE_TEXT') {
      sendResponse(applyTextToPage(msg.payload || {}));
      return true;
    }
    if (msg.action === 'OPEN_FLOATING_ASSISTANT') {
      if (!extensionActive) return sendResponse({ success: false, error: 'Extension is turned OFF' }), true;
      setLocal({ assistant_open: true });
      mountOrUpdateAssistant({ open: true, initialAction: msg.payload || null, pageBridge });
      sendResponse({ success: true });
      return true;
    }
    if (msg.action === 'TOGGLE_FLOATING_ASSISTANT') {
      if (!extensionActive) return sendResponse({ success: false, error: 'Extension is turned OFF' }), true;
      const next = !isAssistantMounted();
      setLocal({ assistant_open: next });
      mountOrUpdateAssistant({ open: next, pageBridge });
      sendResponse({ success: true, open: next });
      return true;
    }
    if (msg.action === 'SOLVE_SELECTION_TEXT') {
      if (!extensionActive || !msg.text) return sendResponse({ success: false }), true;
      showSideBanner({ question: msg.text }, null, true);
      sendBgMessage({
        action: 'SOLVE_SINGLE_QUESTION',
        questionData: { question: msg.text, options: [], type: 'short' },
      }).then((resp) => {
        if (resp?.success) showSideBanner({ question: msg.text }, resp.result, false);
        else showSideBanner({ question: msg.text }, { isError: true, error: resp?.error || 'Failed' }, false);
      });
      sendResponse({ success: true });
      return true;
    }
  });

  // Keyboard shortcuts: Alt+1, Alt+2, Alt+3, Alt+S, Alt+G
  window.addEventListener('keydown', (e) => {
    if (!extensionActive || !e.altKey) return;
    if (e.code === 'Digit1' || e.key === '1' || e.key === '¡') {
      e.preventDefault();
      setLocal({ solver_mode: 'invisible' });
      showModePill('invisible');
    } else if (e.code === 'Digit2' || e.key === '2' || e.key === '™') {
      e.preventDefault();
      setLocal({ solver_mode: 'stealth' });
      showModePill('stealth');
    } else if (e.code === 'Digit3' || e.key === '3' || e.key === '£') {
      e.preventDefault();
      setLocal({ solver_mode: 'explain' });
      showModePill('explain');
    } else if (e.code === 'KeyS' || (e.key && e.key.toLowerCase() === 's') || e.key === 'ß') {
      e.preventDefault();
      launchSnipOverlay({ getSettings: loadAllSolverSettings });
    } else if (e.code === 'KeyG' || (e.key && e.key.toLowerCase() === 'g')) {
      e.preventDefault();
      const next = !isAssistantMounted();
      setLocal({ assistant_open: next });
      mountOrUpdateAssistant({ open: next, pageBridge });
    }
  });
}
