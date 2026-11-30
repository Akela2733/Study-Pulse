// Bridge helpers for background AI calls and active webpage DOM interaction

export function callBg(action, payload) {
  return new Promise((resolve, reject) => {
    try {
      if (typeof chrome === 'undefined' || !chrome.runtime?.id) {
        return reject(new Error('Extension context disconnected. Refresh the page.'));
      }
      chrome.runtime.sendMessage({ action, payload }, (resp) => {
        if (chrome.runtime.lastError) {
          return reject(new Error(chrome.runtime.lastError.message));
        }
        if (!resp?.success) {
          return reject(new Error(resp?.error || 'AI request failed.'));
        }
        resolve(resp.result);
      });
    } catch (err) {
      reject(err);
    }
  });
}

export async function getActiveTabInfo() {
  if (typeof chrome === 'undefined' || !chrome.tabs?.query) return null;
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs?.[0] || null;
}

export async function fetchPageContext(pageBridge) {
  if (pageBridge?.getPageContext) {
    return pageBridge.getPageContext();
  }
  const tab = await getActiveTabInfo();
  if (!tab?.id) return { title: 'No active tab', url: '', selection: '', pageText: '' };
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tab.id, { action: 'GET_PAGE_CONTEXT' }, (resp) => {
      if (chrome.runtime.lastError || !resp?.success) {
        resolve({ title: tab.title || '', url: tab.url || '', selection: '', pageText: '' });
      } else {
        resolve(resp.context);
      }
    });
  });
}

export async function applyTextWithBridge(pageBridge, { mode, text }) {
  if (pageBridge?.applyText) {
    return pageBridge.applyText({ mode, text });
  }
  const tab = await getActiveTabInfo();
  if (!tab?.id) return { success: false, error: 'No active tab.' };
  return new Promise((resolve) => {
    chrome.tabs.sendMessage(tab.id, { action: 'APPLY_PAGE_TEXT', payload: { mode, text } }, (resp) => {
      if (chrome.runtime.lastError) {
        resolve({ success: false, error: 'Cannot edit this page directly. Text copied to clipboard.' });
      } else {
        resolve(resp || { success: false });
      }
    });
  });
}

export async function triggerSnipForAssistant(pageBridge) {
  if (pageBridge?.snipImage) {
    return pageBridge.snipImage();
  }
  const tab = await getActiveTabInfo();
  if (!tab?.id) return null;
  chrome.tabs.sendMessage(tab.id, { action: 'TRIGGER_SNIP_MODE' }).catch(() => {});
  return null;
}
