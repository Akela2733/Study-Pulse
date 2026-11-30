import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AssistantApp from '../assistant/AssistantApp.jsx';
import assistantCss from '../assistant/assistant.css?inline';
import { getLocal, setLocal } from '../shared/storage.js';
import { DEFAULT_SETTINGS } from '../shared/constants.js';

function FloatingShell({ initialAction, pageBridge, onRequestClose }) {
  const [prefs, setPrefs] = useState({
    theme_mode: DEFAULT_SETTINGS.theme_mode,
    assistant_position: DEFAULT_SETTINGS.assistant_position,
    assistant_font_size: DEFAULT_SETTINGS.assistant_font_size,
    assistant_width: DEFAULT_SETTINGS.assistant_width,
    assistant_height: DEFAULT_SETTINGS.assistant_height,
    assistant_collapsed: false,
  });
  const [floatCoords, setFloatCoords] = useState({ x: null, y: null });
  const [pendingAction, setPendingAction] = useState(initialAction || null);
  const shellRef = useRef(null);

  useEffect(() => {
    getLocal(
      [
        'theme_mode',
        'assistant_position',
        'assistant_font_size',
        'assistant_width',
        'assistant_height',
        'assistant_collapsed',
      ],
      DEFAULT_SETTINGS
    ).then((res) => setPrefs((p) => ({ ...p, ...res })));

    const onChanged = (changes, area) => {
      if (area !== 'local') return;
      setPrefs((prev) => {
        const next = { ...prev };
        for (const k of [
          'theme_mode',
          'assistant_position',
          'assistant_font_size',
          'assistant_width',
          'assistant_height',
          'assistant_collapsed',
        ]) {
          if (changes[k]) next[k] = changes[k].newValue;
        }
        return next;
      });
      if (changes.eg_pending_assistant_action?.newValue) {
        setPendingAction(changes.eg_pending_assistant_action.newValue);
      }
    };
    chrome?.storage?.onChanged?.addListener(onChanged);
    return () => chrome?.storage?.onChanged?.removeListener(onChanged);
  }, []);

  useEffect(() => {
    if (initialAction) setPendingAction(initialAction);
  }, [initialAction]);

  const startDrag = (e) => {
    if (e.button !== 0 || e.target.closest('button, input, select')) return;
    if (prefs.assistant_position !== 'floating') {
      // Switching to floating on drag
      const rect = shellRef.current?.getBoundingClientRect();
      if (rect) setFloatCoords({ x: rect.left, y: rect.top });
      setPrefs((p) => ({ ...p, assistant_position: 'floating' }));
      setLocal({ assistant_position: 'floating' });
    }
    const rect = shellRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = e.clientX - rect.left;
    const dy = e.clientY - rect.top;

    const onMove = (ev) => {
      const maxX = Math.max(0, window.innerWidth - rect.width);
      const maxY = Math.max(0, window.innerHeight - 60);
      setFloatCoords({
        x: Math.min(Math.max(0, ev.clientX - dx), maxX),
        y: Math.min(Math.max(0, ev.clientY - dy), maxY),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResize = (e, edge) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = prefs.assistant_width || 420;
    const startH = prefs.assistant_height || 620;
    let nextW = startW;
    let nextH = startH;

    const onMove = (ev) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (edge.includes('left')) nextW = Math.min(760, Math.max(330, startW - dx));
      if (edge.includes('right')) nextW = Math.min(760, Math.max(330, startW + dx));
      if (edge.includes('bottom')) nextH = Math.min(window.innerHeight - 32, Math.max(360, startH + dy));
      setPrefs((p) => ({ ...p, assistant_width: nextW, assistant_height: nextH }));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLocal({ assistant_width: nextW, assistant_height: nextH });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const toggleCollapse = () => {
    const next = !prefs.assistant_collapsed;
    setPrefs((p) => ({ ...p, assistant_collapsed: next }));
    setLocal({ assistant_collapsed: next });
  };

  const pos = prefs.assistant_position || 'right';
  const style = {};
  if (prefs.assistant_collapsed) {
    style.width = 'auto';
    style.height = 'auto';
  } else if (pos === 'floating') {
    style.width = `${prefs.assistant_width || 420}px`;
    style.height = `${prefs.assistant_height || 620}px`;
    if (floatCoords.x !== null) {
      style.left = `${floatCoords.x}px`;
      style.top = `${floatCoords.y}px`;
      style.right = 'auto';
      style.bottom = 'auto';
    }
  } else {
    style.width = `${prefs.assistant_width || 420}px`;
    style.height = 'calc(100vh - 24px)';
  }

  return (
    <div
      ref={shellRef}
      className={`eg-shell eg-pos-${pos} ${prefs.theme_mode === 'light' ? 'light-theme' : ''} ${
        prefs.assistant_collapsed ? 'is-collapsed' : ''
      } eg-font-${prefs.assistant_font_size || 'medium'}`}
      style={style}
    >
      {!prefs.assistant_collapsed && (
        <>
          {(pos === 'right' || pos === 'floating') && (
            <div className="eg-resize-left" onPointerDown={(e) => startResize(e, 'left')} title="Drag to resize" />
          )}
          {(pos === 'left' || pos === 'floating') && (
            <div className="eg-resize-right" onPointerDown={(e) => startResize(e, 'right')} title="Drag to resize" />
          )}
          {pos === 'floating' && (
            <div className="eg-resize-corner" onPointerDown={(e) => startResize(e, 'right-bottom')} title="Drag to resize" />
          )}
        </>
      )}

      <AssistantApp
        embedded={true}
        collapsed={!!prefs.assistant_collapsed}
        onToggleCollapse={toggleCollapse}
        onClose={onRequestClose}
        onDragHeaderPointerDown={startDrag}
        pageBridge={pageBridge}
        pendingAction={pendingAction}
        onClearPendingAction={() => {
          setPendingAction(null);
          setLocal({ eg_pending_assistant_action: null });
        }}
      />
    </div>
  );
}

let hostEl = null;
let rootInstance = null;
let currentAction = null;

export function mountOrUpdateAssistant({ open = true, initialAction = null, pageBridge }) {
  if (!open) {
    unmountAssistant();
    return;
  }
  if (initialAction) currentAction = initialAction;

  if (!hostEl || !hostEl.isConnected) {
    hostEl = document.createElement('div');
    hostEl.id = 'eg-floating-assistant-root';
    hostEl.setAttribute('data-eg-assistant-host', 'true');
    hostEl.style.cssText = 'position:fixed;z-index:2147483645;inset:0;pointer-events:none;';
    const shadow = hostEl.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = assistantCss;
    shadow.appendChild(styleEl);

    const mountPoint = document.createElement('div');
    mountPoint.style.cssText = 'pointer-events:auto;';
    shadow.appendChild(mountPoint);

    (document.body || document.documentElement).appendChild(hostEl);
    rootInstance = createRoot(mountPoint);
  }

  rootInstance.render(
    <FloatingShell
      initialAction={currentAction}
      pageBridge={pageBridge}
      onRequestClose={() => {
        setLocal({ assistant_open: false });
        unmountAssistant();
      }}
    />
  );
}

export function unmountAssistant() {
  if (rootInstance) {
    try { rootInstance.unmount(); } catch {}
    rootInstance = null;
  }
  hostEl?.remove();
  hostEl = null;
}

export function isAssistantMounted() {
  return !!(hostEl && hostEl.isConnected);
}
