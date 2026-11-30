import {
  applyAnswerByBoundingRect,
  applyAnswerToCard,
  buildOptionMeta,
  cleanOptionText,
  extractCleanText,
  findLabelForInput,
  findOptionContainers,
  findQuestionCard,
  matchOptionIndices,
} from './domExtractor.js';

export function ensureInteractiveStyles() {
  if (document.getElementById('agy-interactive-styles')) return;
  const style = document.createElement('style');
  style.id = 'agy-interactive-styles';
  style.textContent = `
    @keyframes agyPulseGlow {
      0% { box-shadow: 0 0 0 0 rgba(255, 184, 0, 0.6); }
      70% { box-shadow: 0 0 0 12px rgba(255, 184, 0, 0); }
      100% { box-shadow: 0 0 0 0 rgba(255, 184, 0, 0); }
    }
    @keyframes agySuccessGlow {
      0% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.7); }
      70% { box-shadow: 0 0 0 14px rgba(52, 211, 153, 0); }
      100% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
    }
    @keyframes agyFadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes agyBannerSlideIn {
      from { transform: translateX(115%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    .agy-card-solving {
      outline: 2px solid #2F66DC !important;
      animation: agyPulseGlow 1.5s infinite !important;
      position: relative !important;
      transition: all 0.3s ease !important;
    }
    .agy-card-success {
      outline: 2px solid #34D399 !important;
      animation: agySuccessGlow 1.2s ease-out !important;
    }
    .agy-floating-toast {
      position: absolute;
      top: -38px;
      right: 12px;
      background: #08090B;
      color: #5B86E5;
      border: 1px solid rgba(255, 196, 0, 0.4);
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
      padding: 5px 12px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 6px;
      pointer-events: none;
      animation: agyFadeIn 0.25s ease;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .agy-floating-toast.solving {
      color: #5B86E5;
      border-color: rgba(255, 196, 0, 0.4);
    }
    .agy-side-banner {
      position: fixed !important;
      top: 28px !important;
      right: 24px !important;
      width: 340px !important;
      max-width: calc(100vw - 32px) !important;
      background: #101317 !important;
      border: 1px solid #252A31 !important;
      border-top: 2px solid #2F66DC !important;
      border-radius: 14px !important;
      box-shadow: 0 14px 32px rgba(0, 0, 0, 0.72) !important;
      color: #F5F6F8 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
      z-index: 2147483647 !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      box-sizing: border-box !important;
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease !important;
      animation: agyBannerSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) !important;
    }
    .agy-side-banner.hidden {
      transform: translateX(115%) !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    .agy-banner-header {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      padding: 10px 14px !important;
      cursor: grab !important;
      user-select: none !important;
      touch-action: none !important;
      background: #101317 !important;
      border-bottom: 1px solid #252A31 !important;
    }
    .agy-side-banner.agy-dragging { transition: none !important; animation: none !important; }
    .agy-side-banner.agy-dragging .agy-banner-header { cursor: grabbing !important; }
    .agy-banner-badge {
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      text-transform: uppercase !important;
      letter-spacing: 0.5px !important;
      color: #2F66DC !important;
    }
    .agy-banner-badge.solved {     color: #34d399 !important; }
    .agy-banner-actions { display: flex !important; align-items: center !important; gap: 6px !important; }
    .agy-banner-btn {
      background: #15191F !important;
      border: 1px solid #252A31 !important;
      color: #A6ACB5 !important;
      cursor: pointer !important;
      width: 24px !important;
      height: 24px !important;
      border-radius: 6px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      font-size: 12px !important;
      transition: all 0.2s ease !important;
      padding: 0 !important;
      box-shadow: 4px 4px 10px rgba(0, 0, 0, .72) !important;
    }
    .agy-banner-btn:hover { background: #252A31 !important; color: #F5F6F8 !important; box-shadow: inset 2px 2px 5px rgba(0, 0, 0, .72) !important; }
    .agy-banner-btn.pinned { background: #2F66DC !important; color: #111111 !important; }
    .agy-banner-body {
      padding: 12px 14px !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 10px !important;
      font-size: 13px !important;
      line-height: 1.45 !important;
    }
    .agy-banner-qtitle {
      font-size: 11.5px !important;
      color: #A6ACB5 !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
    }
    .agy-banner-answer-card {
      background: #141414 !important;
      border: 1px solid #252A31 !important;
      border-radius: 8px !important;
      padding: 9px 12px !important;
      box-shadow: inset 4px 4px 8px rgba(0, 0, 0, .78) !important;
    }
    .agy-banner-answer-val {
      color: #5B86E5 !important;
      font-size: 13.5px !important;
      font-weight: 700 !important;
      word-break: break-word !important;
    }
    .agy-banner-answer {
      display: inline !important;
    }
    .agy-banner-answer.hidden {
      display: none !important;
    }
    .agy-banner-reveal {
      min-height: 30px !important;
      border: 1px solid #252A31 !important;
      border-radius: 8px !important;
      background: #15191F !important;
      color: #2F66DC !important;
      font-family: inherit !important;
      font-size: 11.5px !important;
      font-weight: 700 !important;
      padding: 6px 10px !important;
      cursor: pointer !important;
      box-shadow: 4px 4px 10px rgba(0, 0, 0, .72) !important;
    }
    .agy-banner-reveal:active { box-shadow: inset 3px 3px 7px rgba(0, 0, 0, .78) !important; }
    .agy-banner-explanation {
      font-size: 11.5px !important;
      color: #F5F6F8 !important;
      line-height: 1.5 !important;
      background: #15191F !important;
      border-radius: 8px !important;
      padding: 8px 10px !important;
      border-left: 2px solid #5B86E5 !important;
      box-shadow: inset 3px 3px 7px rgba(0, 0, 0, 0.4) !important;
    }
    .agy-banner-progress { height: 3px !important;     background: #252A31 !important; width: 100% !important; }
    .agy-banner-progress-fill { height: 100% !important; background: #2F66DC !important; width: 100% !important; transition: width 0.1s linear !important; }

    #agy-snip-overlay {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      z-index: 2147483646 !important;
      cursor: crosshair !important;
      user-select: none !important;
      background: rgba(0, 0, 0, 0.35) !important;
    }
    #agy-snip-instructions {
      position: fixed !important;
      top: 24px !important;
      left: 50% !important;
      transform: translateX(-50%) !important;
      background: #101317 !important;
      color: #F5F6F8 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      padding: 9px 20px !important;
      border-radius: 999px !important;
      border: 1px solid #252A31 !important;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5) !important;
      z-index: 2147483647 !important;
      display: flex !important;
      align-items: center !important;
      gap: 12px !important;
      pointer-events: none !important;
    }
    #agy-snip-selection {
      position: fixed !important;
      border: 2px dashed #2F66DC !important;
      background: rgba(255, 138, 0, 0.14) !important;
      box-shadow: 0 0 20px rgba(255, 138, 0, 0.32), inset 0 0 15px rgba(255, 138, 0, 0.12) !important;
      pointer-events: none !important;
      z-index: 2147483647 !important;
      border-radius: 5px !important;
    }
    .agy-stealth-mark { position: relative !important; transition: all 0.2s ease !important; }
    .agy-stealth-mark::after {
      content: " ✓" !important;
      color: #2F66DC !important;
      font-weight: 700 !important;
      font-size: 11px !important;
      margin-left: 5px !important;
    }
    .agy-stealth-hud {
      position: fixed !important;
      top: 24px !important;
      right: 24px !important;
      background: #101317 !important;
      color: #5B86E5 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-size: 12.5px !important;
      font-weight: 700 !important;
      padding: 7px 16px !important;
      border-radius: 999px !important;
      border: 1px solid rgba(255, 196, 0, 0.4) !important;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.5) !important;
      z-index: 2147483647 !important;
      animation: agyFadeIn 0.25s ease !important;
    }
    html[data-sp-theme="light"] .agy-floating-toast {
      background: #FFFFFF !important;
      color: #B45400 !important;
      border-color: rgba(180, 84, 0, .28) !important;
      box-shadow: 0 4px 15px rgba(0, 0, 0, .16) !important;
    }
    html[data-sp-theme="light"] .agy-side-banner {
      background: #FFFFFF !important;
      border-color: #D5D5D5 !important;
      color: #111111 !important;
      box-shadow: 0 12px 30px rgba(0, 0, 0, .2) !important;
    }
    html[data-sp-theme="light"] .agy-banner-header {
      background: #FFFFFF !important;
      border-bottom-color: #E1E1E1 !important;
    }
    html[data-sp-theme="light"] .agy-banner-badge,
    html[data-sp-theme="light"] .agy-banner-answer-val,
    html[data-sp-theme="light"] .agy-banner-reveal {
      color: #B45400 !important;
    }
    html[data-sp-theme="light"] .agy-banner-btn {
      background: #FFFFFF !important;
      border-color: #E1E1E1 !important;
      color: #62666D !important;
      box-shadow: 0 2px 6px rgba(0, 0, 0, .16) !important;
    }
    html[data-sp-theme="light"] .agy-banner-btn:hover {
      background: #FFFFFF !important;
      color: #111111 !important;
    }
    html[data-sp-theme="light"] .agy-banner-btn.pinned {
      background: #2F66DC !important;
      color: #111111 !important;
    }
    html[data-sp-theme="light"] .agy-banner-qtitle { color: #62666D !important; }
    html[data-sp-theme="light"] .agy-banner-answer-card {
      background: #FFFFFF !important;
      border-color: #E1E1E1 !important;
      box-shadow: inset 0 2px 6px rgba(0, 0, 0, .12) !important;
    }
    html[data-sp-theme="light"] .agy-banner-reveal {
      background: #FFFFFF !important;
      border-color: #E1E1E1 !important;
      box-shadow: 0 2px 6px rgba(0, 0, 0, .16) !important;
    }
    html[data-sp-theme="light"] .agy-banner-reveal:active {
      box-shadow: inset 0 2px 6px rgba(0, 0, 0, .16) !important;
    }
    html[data-sp-theme="light"] .agy-banner-explanation {
      background: #FFFFFF !important;
      color: #111111 !important;
      border-left-color: #5B86E5 !important;
      box-shadow: inset 0 2px 6px rgba(0, 0, 0, .1) !important;
    }
    html[data-sp-theme="light"] .agy-banner-progress { background: #E1E1E1 !important; }
    html[data-sp-theme="light"] #agy-snip-instructions {
      background: #FFFFFF !important;
      border-color: #E1E1E1 !important;
      color: #111111 !important;
      box-shadow: 0 10px 30px rgba(0, 0, 0, .2) !important;
    }
    html[data-sp-theme="light"] .agy-stealth-mark::after { color: #B45400 !important; }
    html[data-sp-theme="light"] .agy-stealth-hud {
      background: #FFFFFF !important;
      border-color: rgba(180, 84, 0, .28) !important;
      color: #B45400 !important;
      box-shadow: 0 6px 22px rgba(0, 0, 0, .2) !important;
    }
  `;
  document.head.appendChild(style);
}

export function sendBgMessage(payload) {
  return new Promise((resolve) => {
    try {
      if (typeof chrome === 'undefined' || !chrome.runtime?.id) {
        return resolve({ success: false, error: 'Extension updated. Please refresh this page (F5).' });
      }
      chrome.runtime.sendMessage(payload, (resp) => {
        if (chrome.runtime?.lastError) {
          resolve({ success: false, error: chrome.runtime.lastError.message });
        } else {
          resolve(resp);
        }
      });
    } catch {
      resolve({ success: false, error: 'Extension context disconnected. Please refresh this page (F5).' });
    }
  });
}

function escapeHtml(s) {
  return s
    ? s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;')
    : '';
}

export function showStealthHud(text) {
  let hud = document.getElementById('agy-stealth-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'agy-stealth-hud';
    hud.className = 'agy-stealth-hud';
    document.body.appendChild(hud);
  }
  hud.innerText = `● Hint: [${text || 'Solved'}]`;
  hud.style.display = 'block';
  clearTimeout(hud._timer);
  hud._timer = setTimeout(() => {
    if (hud) hud.style.display = 'none';
  }, 2500);
}

export function applyStealthMark(card, result) {
  const selects = Array.from(card.querySelectorAll('select'));
  if (selects.length > 0) {
    selects.forEach((s) => s.classList.add('agy-stealth-mark'));
    showStealthHud(
      Array.isArray(result.dropdownAnswers) && result.dropdownAnswers.length > 0
        ? result.dropdownAnswers.join(' ➔ ')
        : result.answerText || 'Solved'
    );
    card.classList.add('answered');
    return;
  }

  const letters =
    Array.isArray(result.correctOptions) && result.correctOptions.length > 0
      ? result.correctOptions
      : result.correctOption
      ? [result.correctOption]
      : [];
  const inputs = Array.from(card.querySelectorAll('input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]'));
  const containers = inputs.length > 0 ? inputs.map((i) => findLabelForInput(card, i)).filter(Boolean) : findOptionContainers(card);

  if (containers.length > 0) {
    const matched = matchOptionIndices(
      containers.map((c, idx) => buildOptionMeta(c, idx)),
      letters,
      result.answerText,
      result.isMultiSelect || letters.length > 1
    );
    containers.forEach((c, idx) => {
      if (matched.has(idx)) c.classList.add('agy-stealth-mark');
      else c.classList.remove('agy-stealth-mark');
    });
  }

  const textInput = card.querySelector('.text-input-field, textarea, input[type="text"], input:not([type])');
  if (textInput && result.answerText) {
    textInput.classList.add('agy-stealth-mark');
    navigator.clipboard?.writeText(result.answerText).catch(() => {});
  }
  card.classList.add('answered');
}

export function showModePill(mode) {
  if (mode === 'invisible') return;
  ensureInteractiveStyles();
  let pill = document.getElementById('agy-mode-pill');
  if (!pill) {
    pill = document.createElement('div');
    pill.id = 'agy-mode-pill';
    pill.className = 'agy-stealth-hud';
    document.body.appendChild(pill);
  }
  if (mode === 'stealth') {
    pill.innerHTML = '<span>🥷 <strong>Stealth Mode</strong> Active (Alt+2)</span>';
    pill.style.borderColor = 'rgba(255, 196, 0, 0.4)';
    pill.style.color = '#5B86E5';
  } else if (mode === 'explain') {
    pill.innerHTML = '<span>📚 <strong>Explain Mode</strong> Active (Alt+3)</span>';
    pill.style.borderColor = 'rgba(255, 196, 0, 0.4)';
    pill.style.color = '#5B86E5';
  }
  pill.style.display = 'block';
  clearTimeout(pill._timer);
  pill._timer = setTimeout(() => {
    if (pill) pill.style.display = 'none';
  }, 1400);
}

// Cursor loading spinner for Invisible mode
const mousePos = { x: -100, y: -100 };
window.addEventListener(
  'mousemove',
  (e) => {
    mousePos.x = e.clientX;
    mousePos.y = e.clientY;
  },
  { passive: true, capture: true }
);

let spinnerEl = null;
let spinnerMoveFn = null;
let spinnerAnim = null;

export function showCursorSpinner() {
  hideCursorSpinner();
  const el = document.createElement('div');
  el.setAttribute('data-agy-cursor-spinner', 'true');
  el.style.cssText =
    'position:fixed;left:0;top:0;width:12px;height:12px;box-sizing:border-box;border-radius:50%;border:2px solid rgba(255,255,255,0.28);border-top-color:#fff;mix-blend-mode:difference;pointer-events:none;z-index:2147483647;will-change:transform;';
  const update = (x, y) => {
    el.style.left = `${x + 14}px`;
    el.style.top = `${y + 16}px`;
  };
  update(mousePos.x, mousePos.y);
  (document.body || document.documentElement).appendChild(el);
  spinnerMoveFn = (e) => update(e.clientX, e.clientY);
  window.addEventListener('mousemove', spinnerMoveFn, { passive: true, capture: true });
  try {
    spinnerAnim = el.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
      duration: 700,
      iterations: Infinity,
      easing: 'linear',
    });
  } catch {}
  spinnerEl = el;
}

export function hideCursorSpinner() {
  if (spinnerMoveFn) window.removeEventListener('mousemove', spinnerMoveFn, { capture: true });
  spinnerMoveFn = null;
  try { spinnerAnim?.cancel(); } catch {}
  spinnerAnim = null;
  spinnerEl?.remove();
  spinnerEl = null;
}

const dotCleanups = new WeakMap();
export function attachAnswerDot(card, appliedItems) {
  const prev = dotCleanups.get(card);
  if (prev) {
    prev();
    dotCleanups.delete(card);
  }
  if (!card || !Array.isArray(appliedItems) || appliedItems.length === 0) return;

  const isChecked = (el) => (typeof el.checked === 'boolean' ? el.checked : el.getAttribute('aria-checked') === 'true');
  const tracked = appliedItems.map((it) => ({ ...it, dot: null }));

  const makeDot = (title) => {
    const d = document.createElement('span');
    d.setAttribute('data-agy-answer-dot', 'true');
    d.style.cssText =
      'display:inline-block;width:7px;height:7px;margin:0 6px;border-radius:50%;vertical-align:middle;background:#fff;mix-blend-mode:difference;pointer-events:none;flex:none;';
    if (title) d.title = title;
    return d;
  };

  const syncDots = () => {
    tracked.forEach((item) => {
      if (!item.el.isConnected) return;
      const changed = item.type === 'select' ? item.el.selectedIndex !== item.index : !isChecked(item.el);
      if (changed) {
        if (!item.dot || !item.dot.isConnected) {
          item.dot = makeDot(item.type === 'select' ? item.text : '');
          if (item.type === 'select') item.el.insertAdjacentElement('afterend', item.dot);
          else if (item.label && item.label !== item.el && !item.label.contains(item.dot)) item.label.appendChild(item.dot);
          else item.el.insertAdjacentElement('afterend', item.dot);
        }
      } else if (item.dot) {
        item.dot.remove();
        item.dot = null;
      }
    });
  };

  const onEvent = () => setTimeout(syncDots, 0);
  card.addEventListener('change', onEvent, true);
  card.addEventListener('click', onEvent, true);
  const obs = new MutationObserver(onEvent);
  obs.observe(card, { childList: true, subtree: true });

  dotCleanups.set(card, () => {
    card.removeEventListener('change', onEvent, true);
    card.removeEventListener('click', onEvent, true);
    obs.disconnect();
    tracked.forEach((it) => it.dot?.remove());
  });
  syncDots();
}

export function showCardToast(card, text, solving = false) {
  removeCardToast(card);
  const toast = document.createElement('div');
  toast.className = `agy-floating-toast ${solving ? 'solving' : ''}`;
  toast.innerText = text;
  card.style.position = 'relative';
  card.appendChild(toast);
  if (!solving) setTimeout(() => removeCardToast(card), 3200);
}

export function removeCardToast(card) {
  card?.querySelector('.agy-floating-toast')?.remove();
}

// Floating Answer Panel (#agy-side-banner)
let hideTimer = null;
let progressTimer = null;
let isBannerPinned = false;

function enableBannerDrag(banner) {
  let drag = null;
  banner.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.target.closest?.('.agy-banner-header') || e.target.closest('button')) return;
    const rect = banner.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    banner.classList.add('agy-dragging');
    try { banner.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
  });
  banner.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const maxX = Math.max(0, window.innerWidth - banner.offsetWidth);
    const maxY = Math.max(0, window.innerHeight - banner.offsetHeight);
    const x = Math.min(Math.max(0, e.clientX - drag.dx), maxX);
    const y = Math.min(Math.max(0, e.clientY - drag.dy), maxY);
    banner.style.setProperty('left', `${x}px`, 'important');
    banner.style.setProperty('top', `${y}px`, 'important');
    banner.style.setProperty('right', 'auto', 'important');
  });
  const endDrag = (e) => {
    if (drag && e.pointerId === drag.id) {
      drag = null;
      banner.classList.remove('agy-dragging');
      try { banner.releasePointerCapture(e.pointerId); } catch {}
    }
  };
  banner.addEventListener('pointerup', endDrag);
  banner.addEventListener('pointercancel', endDrag);
}

function startBannerCountdown(fillEl, banner) {
  clearInterval(progressTimer);
  clearTimeout(hideTimer);
  const duration = 6000;
  let remaining = duration;
  if (fillEl) fillEl.style.width = '100%';
  progressTimer = setInterval(() => {
    remaining -= 100;
    if (fillEl) fillEl.style.width = `${Math.max(0, (remaining / duration) * 100)}%`;
    if (remaining <= 0) clearInterval(progressTimer);
  }, 100);
  hideTimer = setTimeout(() => {
    banner.classList.add('hidden');
  }, duration);
}

export function showSideBanner(questionObj, result, isLoading) {
  ensureInteractiveStyles();
  let banner = document.getElementById('agy-side-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'agy-side-banner';
    banner.className = 'agy-side-banner';
    document.body.appendChild(banner);
    enableBannerDrag(banner);
  }
  clearInterval(progressTimer);
  clearTimeout(hideTimer);
  banner.classList.remove('hidden');

  const qFull = (questionObj?.question || 'Question').trim();
  const qShort = qFull.length > 55 ? `${qFull.substring(0, 52)}...` : qFull;

  if (isLoading) {
    banner.innerHTML = `
      <div class="agy-banner-header">
        <div class="agy-banner-badge"><span>⚡</span><span>Solving with AI...</span></div>
        <div class="agy-banner-actions"><button class="agy-banner-btn" id="agy-banner-close" title="Close">✕</button></div>
      </div>
      <div class="agy-banner-body">
        <div class="agy-banner-qtitle" title="${escapeHtml(qFull)}">${escapeHtml(qShort)}</div>
        <div class="agy-banner-answer-card">
          <span class="agy-banner-answer-val" style="color:#5B86E5;font-size:12.5px;">Analyzing question & options...</span>
        </div>
      </div>`;
    document.getElementById('agy-banner-close')?.addEventListener('click', () => banner.classList.add('hidden'));
    return;
  }

  if (result?.isError) {
    banner.innerHTML = `
      <div class="agy-banner-header">
        <div class="agy-banner-badge" style="color:#f87171;"><span>⚠️</span><span>Solver Error</span></div>
        <div class="agy-banner-actions"><button class="agy-banner-btn" id="agy-banner-close" title="Close">✕</button></div>
      </div>
      <div class="agy-banner-body">
        <div class="agy-banner-qtitle" title="${escapeHtml(qFull)}">${escapeHtml(qShort)}</div>
        <div class="agy-banner-answer-card" style="background:rgba(239,68,68,0.12);border-color:rgba(239,68,68,0.35);">
          <div style="font-size:10px;text-transform:uppercase;color:#f87171;font-weight:700;margin-bottom:2px;">Error Notice</div>
          <span class="agy-banner-answer-val" style="color:#fca5a5;font-size:12px;">${escapeHtml(result.error || 'Failed to communicate with AI model.')}</span>
        </div>
        <div style="font-size:11px;color:#A6ACB5;">Check your Gemini API Key in Extension Settings or retry.</div>
      </div>`;
    document.getElementById('agy-banner-close')?.addEventListener('click', () => banner.classList.add('hidden'));
    return;
  }

  const dropdownAns =
    Array.isArray(result?.dropdownAnswers) && result.dropdownAnswers.length > 0
      ? result.dropdownAnswers
      : typeof result?.answerText === 'string' && result.answerText.includes('➔')
      ? result.answerText.split('➔').map((s) => s.trim())
      : null;

  let answerHtml = '';
  let copyText = '';

  if (Array.isArray(dropdownAns) && dropdownAns.length > 0) {
    answerHtml = `
      <div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.5px;color:#34d399;font-weight:700;margin-bottom:4px;">Predicted Dropdown Selections</div>
        <button class="agy-banner-reveal" id="agy-banner-reveal" type="button">Reveal selections</button>
        <div id="agy-banner-answer" class="agy-banner-answer hidden">
        ${dropdownAns
          .map(
            (ans, idx) => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px dashed rgba(255,255,255,0.08);font-size:12px;">
            <span style="color:#A6ACB5;font-weight:600;">Blank ${idx + 1}:</span>
            <span style="color:#34d399;font-weight:700;">${escapeHtml(ans)}</span>
          </div>`
          )
          .join('')}
        </div>
      </div>`;
    copyText = dropdownAns.map((a, i) => `[Blank ${i + 1}]: ${a}`).join('\n');
  } else {
    const letters =
      Array.isArray(result?.correctOptions) && result.correctOptions.length > 0
        ? result.correctOptions
        : result?.correctOption
        ? [result.correctOption]
        : [];
    let prefix = '';
    if (result?.isMultiSelect || letters.length > 1) prefix = `[${letters.join(', ')}] `;
    else if (result?.correctOption) prefix = `${result.correctOption}) `;
    copyText = `${prefix}${result?.answerText || ''}`.trim() || 'Answer Detected';
    answerHtml = `
      <div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.5px;color:#34d399;font-weight:700;margin-bottom:2px;">Predicted Answer</div>
        <button class="agy-banner-reveal" id="agy-banner-reveal" type="button">Reveal answer</button>
        <span id="agy-banner-answer" class="agy-banner-answer hidden agy-banner-answer-val">${escapeHtml(copyText)}</span>
      </div>`;
  }

  const explanation = result?.explanation ? result.explanation.trim() : '';
  banner.innerHTML = `
    <div class="agy-banner-header">
      <div class="agy-banner-badge solved"><span>✓</span><span>Answer Solved</span></div>
      <div class="agy-banner-actions">
        <button class="agy-banner-btn ${isBannerPinned ? 'pinned' : ''}" id="agy-banner-pin" title="${isBannerPinned ? 'Unpin' : 'Pin'}">📌</button>
        <button class="agy-banner-btn" id="agy-banner-copy" title="Copy Answer">📋</button>
        <button class="agy-banner-btn" id="agy-banner-close" title="Close">✕</button>
      </div>
    </div>
    <div class="agy-banner-body">
      <div class="agy-banner-qtitle" title="${escapeHtml(qFull)}">${escapeHtml(qShort)}</div>
      <div class="agy-banner-answer-card solved">${answerHtml}</div>
      ${explanation ? `<div class="agy-banner-explanation"><strong>Rationale:</strong> ${escapeHtml(explanation)}</div>` : ''}
    </div>
    <div class="agy-banner-progress"><div class="agy-banner-progress-fill" id="agy-banner-pfill"></div></div>`;

  const closeBtn = document.getElementById('agy-banner-close');
  const pinBtn = document.getElementById('agy-banner-pin');
  const copyBtn = document.getElementById('agy-banner-copy');
  const revealBtn = document.getElementById('agy-banner-reveal');
  const answerEl = document.getElementById('agy-banner-answer');
  const fillEl = document.getElementById('agy-banner-pfill');

  revealBtn?.addEventListener('click', () => {
    answerEl?.classList.remove('hidden');
    revealBtn.textContent = 'Answer revealed';
    revealBtn.disabled = true;
  });

  closeBtn?.addEventListener('click', () => {
    clearInterval(progressTimer);
    clearTimeout(hideTimer);
    banner.classList.add('hidden');
  });
  pinBtn?.addEventListener('click', () => {
    isBannerPinned = !isBannerPinned;
    pinBtn.classList.toggle('pinned', isBannerPinned);
    if (isBannerPinned) {
      clearInterval(progressTimer);
      clearTimeout(hideTimer);
      if (fillEl) fillEl.style.width = '100%';
    } else {
      startBannerCountdown(fillEl, banner);
    }
  });
  copyBtn?.addEventListener('click', () => {
    navigator.clipboard.writeText(copyText);
    copyBtn.innerText = '✓';
    setTimeout(() => {
      copyBtn.innerText = '📋';
    }, 1500);
  });

  if (!isBannerPinned) startBannerCountdown(fillEl, banner);
  banner.onmouseenter = () => {
    if (!isBannerPinned) {
      clearInterval(progressTimer);
      clearTimeout(hideTimer);
    }
  };
  banner.onmouseleave = () => {
    if (!isBannerPinned) startBannerCountdown(fillEl, banner);
  };
}

// Screen Snipping Overlay (Alt+S)
let isSnipping = false;

function cropDataUrl(dataUrl, x, y, w, h) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const dpr = window.devicePixelRatio || 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas
        .getContext('2d')
        .drawImage(
          img,
          Math.round(x * dpr),
          Math.round(y * dpr),
          Math.round(w * dpr),
          Math.round(h * dpr),
          0,
          0,
          Math.round(w * dpr),
          Math.round(h * dpr)
        );
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

function findOptionsInRect(rect) {
  try {
    const els = Array.from(document.querySelectorAll('label, .option, .option-label, [class*="option"], li')).filter((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        r.left >= rect.x - 15 &&
        r.right <= rect.x + rect.width + 15 &&
        r.top >= rect.y - 15 &&
        r.bottom <= rect.y + rect.height + 15
      );
    });
    return els
      .filter((el) => !els.some((other) => other !== el && other.contains(el)))
      .map((el) => extractCleanText(el).replace(/\s*\n\s*/g, ' '))
      .filter(Boolean)
      .slice(0, 10);
  } catch {
    return [];
  }
}

export function launchSnipOverlay({ getSettings, onSolvedSnip, onCapturedForAssistant } = {}) {
  if (isSnipping) return;
  isSnipping = true;
  ensureInteractiveStyles();

  const overlay = document.createElement('div');
  overlay.id = 'agy-snip-overlay';
  const instructions = document.createElement('div');
  instructions.id = 'agy-snip-instructions';
  instructions.innerHTML = `
    <span>✂️ <strong>Snip Tool</strong>: ${
      onCapturedForAssistant ? 'Drag to capture diagram, chart, or text for Visual Studio' : 'Drag around question & options'
    }</span>
    <span style="opacity:0.4;">|</span>
    <span style="font-size:11.5px;color:#A6ACB5;">Press <strong>Esc</strong> to cancel</span>`;
  const box = document.createElement('div');
  box.id = 'agy-snip-selection';
  box.style.display = 'none';
  overlay.appendChild(instructions);
  overlay.appendChild(box);
  document.body.appendChild(overlay);

  let sx = 0;
  let sy = 0;
  let dragging = false;

  const cleanup = () => {
    isSnipping = false;
    overlay.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('keydown', onKey);
    overlay.parentNode?.removeChild(overlay);
  };

  const onDown = (e) => {
    if (e.button !== 0) return;
    dragging = true;
    sx = e.clientX;
    sy = e.clientY;
    box.style.left = `${sx}px`;
    box.style.top = `${sy}px`;
    box.style.width = '0px';
    box.style.height = '0px';
    box.style.display = 'block';
  };

  const onMove = (e) => {
    if (!dragging) return;
    const x = Math.min(sx, e.clientX);
    const y = Math.min(sy, e.clientY);
    const w = Math.abs(e.clientX - sx);
    const h = Math.abs(e.clientY - sy);
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;
  };

  const onKey = (e) => {
    if (e.key === 'Escape') cleanup();
  };

  const onUp = async () => {
    if (!dragging) return;
    dragging = false;
    const rect = box.getBoundingClientRect();
    cleanup();
    if (rect.width < 25 || rect.height < 25) return;

    try {
      const cap = await sendBgMessage({ action: 'CAPTURE_VISIBLE_TAB' });
      if (!cap?.success || !cap.dataUrl) {
        if (!onCapturedForAssistant) {
          showSideBanner({ question: 'Snip Solver' }, { isError: true, error: cap?.error || 'Screen capture failed.' }, false);
        }
        return;
      }
      const cropped = await cropDataUrl(cap.dataUrl, rect.left, rect.top, rect.width, rect.height);
      if (onCapturedForAssistant) {
        onCapturedForAssistant(cropped);
        return;
      }
      await handleSnipSolve(cropped, rect, getSettings, onSolvedSnip);
    } catch (err) {
      if (!onCapturedForAssistant) {
        showSideBanner({ question: 'Snip Solver' }, { isError: true, error: err.message || 'Could not process the captured region.' }, false);
      }
    }
  };

  overlay.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  window.addEventListener('keydown', onKey);
}

async function handleSnipSolve(croppedDataUrl, rect, getSettings) {
  let settings = {};
  let mode = 'stealth';
  let card = null;
  try {
    settings = await getSettings();
    mode = settings.solver_mode || 'stealth';
    const showResultBanner =
      mode === 'stealth' || (mode === 'explain' && settings.explain_side_banner !== false);
    if (showResultBanner) showSideBanner({ question: 'Analyzing Snip Selection...' }, null, true);

    const centerEl = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    const cornerEl = document.elementFromPoint(rect.left + 20, rect.top + 20);
    card = findQuestionCard(centerEl) || findQuestionCard(cornerEl);

    if (card && mode !== 'invisible') {
      card.classList.add('agy-card-solving');
      if (mode === 'explain') showCardToast(card, '⚡ Solving Snip...', true);
    }

    const optionsList = findOptionsInRect(rect);
    let domContext = null;
    if (card) {
      try {
        const { extractQuestionFromCard } = await import('./domExtractor.js');
        domContext = extractQuestionFromCard(card);
      } catch {}
    }
    if (!domContext || !domContext.question) {
      try {
        const nearbyText = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,p,legend,.question-text,[class*="title"]'))
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.width > 0 &&
              r.height > 0 &&
              r.left >= rect.x - 25 &&
              r.right <= rect.x + rect.width + 25 &&
              r.top >= rect.y - 25 &&
              r.bottom <= rect.y + rect.height + 25
            );
          })
          .map((el) => extractCleanText(el))
          .filter(Boolean)
          .join(' ');
        if (nearbyText || optionsList.length > 0) {
          domContext = {
            question: nearbyText || '',
            options: optionsList.map((t, i) => ({ label: String.fromCharCode(65 + i), text: t })),
            isMultiHint: false,
          };
        }
      } catch {}
    }

    const resp = await sendBgMessage({
      action: 'SOLVE_IMAGE_QUESTION',
      imageData: croppedDataUrl,
      optionsList,
      domContext,
    });

    if (card && mode !== 'invisible') card.classList.remove('agy-card-solving');
    if (!resp?.success || !resp.result) {
      throw new Error(resp?.error || 'Failed to solve cropped question.');
    }

    const qText = resp.result.questionText || 'Snip Question';
    if (mode === 'invisible') {
      if (settings.invisible_autofill !== false) {
        if (card) {
          const applied = applyAnswerToCard(card, resp.result);
          if (settings.invisible_answer_dot === true) attachAnswerDot(card, applied);
        } else {
          applyAnswerByBoundingRect(rect, resp.result);
        }
      }
      if (settings.invisible_clipboard !== false) {
        navigator.clipboard?.writeText(resp.result.answerText || resp.result.correctOption || '').catch(() => {});
      }
    } else if (mode === 'stealth') {
      if (settings.stealth_autofill === false) {
        if (settings.stealth_highlight_only !== false) {
          if (card) applyStealthMark(card, resp.result);
          else if (settings.stealth_hints_only) {
            showStealthHud(
              Array.isArray(resp.result.dropdownAnswers) && resp.result.dropdownAnswers.length > 0
                ? resp.result.dropdownAnswers.join(' ➔ ')
                : resp.result.correctOption || resp.result.answerText
            );
          }
        }
      } else {
        if (card) applyAnswerToCard(card, resp.result);
        else applyAnswerByBoundingRect(rect, resp.result);
      }
    } else {
      if (settings.explain_autofill !== false && settings.snip_auto_fill !== false) {
        if (card) {
          applyAnswerToCard(card, resp.result);
          card.classList.add('agy-card-success');
          setTimeout(() => card.classList.remove('agy-card-success'), 2000);
          showCardToast(card, '✓ Solved & Auto-filled', false);
        } else {
          applyAnswerByBoundingRect(rect, resp.result);
        }
      }
    }

    if (mode === 'stealth' || (mode === 'explain' && settings.explain_side_banner !== false)) {
      showSideBanner({ question: qText }, resp.result, false);
    }
  } catch (err) {
    if (card && mode !== 'invisible') {
      card.classList.remove('agy-card-solving');
      showCardToast(card, `⚠️ ${err.message}`, false);
    }
    if (mode === 'stealth' || (mode === 'explain' && settings.explain_side_banner !== false)) {
      showSideBanner({ question: 'Snip Solver' }, { isError: true, error: err.message }, false);
    }
  }
}
