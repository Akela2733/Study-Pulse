import React, { useEffect, useState } from 'react';
import {
  BookMarked,
  Check,
  FileText,
  Maximize2,
  MessageSquare,
  Minimize2,
  Moon,
  PenTool,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { DEFAULT_SETTINGS } from '../shared/constants.js';
import { getLocal, setLocal } from '../shared/storage.js';
import { applyTextWithBridge } from './bridge.js';
import ChatTab from './components/ChatTab.jsx';
import WriteTab from './components/WriteTab.jsx';
import CorrectTab from './components/CorrectTab.jsx';
import SummariseTab from './components/SummariseTab.jsx';
import NotesTab from './components/NotesTab.jsx';

const TABS = [
  { id: 'chat', label: 'Chat', title: 'AI Study Chat', subtitle: 'Context-aware tutor & Q&A', icon: MessageSquare },
  { id: 'write', label: 'Write', title: 'Write & Translate', subtitle: 'Draft, rewrite & bilingual mode', icon: PenTool },
  { id: 'correct', label: 'Correct', title: 'Grammar Studio', subtitle: 'Proofread, tone & diff view', icon: ShieldCheck },
  { id: 'summarise', label: 'Summarise', title: 'Docs & Visuals', subtitle: 'Webpages, PDFs & image OCR', icon: FileText },
  { id: 'notes', label: 'Notes', title: 'Knowledge Hub', subtitle: 'Notes, flashcards & quizzes', icon: BookMarked },
];

export default function AssistantApp({
  embedded = false,
  collapsed = false,
  onToggleCollapse,
  onClose,
  onDragHeaderPointerDown,
  pageBridge = null,
  pendingAction = null,
  onClearPendingAction,
}) {
  const [activeTab, setActiveTab] = useState('chat');
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState({
    theme_mode: DEFAULT_SETTINGS.theme_mode,
    assistant_position: DEFAULT_SETTINGS.assistant_position,
    assistant_font_size: DEFAULT_SETTINGS.assistant_font_size,
  });
  const [confirmApply, setConfirmApply] = useState(null);
  const [applyError, setApplyError] = useState('');
  const [toast, setToast] = useState('');
  const [activeDocContext, setActiveDocContext] = useState(null);
  const [notesStudySub, setNotesStudySub] = useState(null);

  useEffect(() => {
    getLocal(['assistant_tab', 'theme_mode', 'assistant_position', 'assistant_font_size', 'eg_pending_assistant_action'], DEFAULT_SETTINGS).then(
      (res) => {
        if (res.assistant_tab) setActiveTab(res.assistant_tab);
        setPrefs({
          theme_mode: res.theme_mode || 'dark',
          assistant_position: res.assistant_position || 'right',
          assistant_font_size: res.assistant_font_size || 'medium',
        });
        if (!embedded && res.eg_pending_assistant_action?.tab) {
          setActiveTab(res.eg_pending_assistant_action.tab);
        }
      }
    );
  }, [embedded]);

  useEffect(() => {
    if (pendingAction?.tab) {
      setActiveTab(pendingAction.tab);
      setLocal({ assistant_tab: pendingAction.tab });
    }
  }, [pendingAction]);

  const updatePref = (patch) => {
    setPrefs((p) => ({ ...p, ...patch }));
    setLocal(patch);
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const handleConfirmApply = async (mode) => {
    if (!confirmApply?.text) return;
    setApplyError('');
    const res = await applyTextWithBridge(pageBridge, { mode, text: confirmApply.text });
    if (res?.success) {
      setConfirmApply(null);
      showToast(mode === 'replace' ? 'Replaced selected text on page!' : 'Inserted text on page!');
    } else {
      await navigator.clipboard?.writeText(confirmApply.text).catch(() => {});
      setApplyError(res?.error || 'Could not edit target directly. Text copied to clipboard.');
    }
  };

  const logoSrc = typeof chrome !== 'undefined' && chrome.runtime?.getURL ? chrome.runtime.getURL('icons/icon48.png') : '/icons/icon48.png';
  const lightWordmarkSrc = typeof chrome !== 'undefined' && chrome.runtime?.getURL
    ? chrome.runtime.getURL('branding/StudyPulse Education Logo light theme.png')
    : '/branding/StudyPulse%20Education%20Logo%20light%20theme.png';
  const darkWordmarkSrc = typeof chrome !== 'undefined' && chrome.runtime?.getURL
    ? chrome.runtime.getURL('branding/StudyPulse Education Logo.png')
    : '/branding/StudyPulse%20Education%20Logo.png';
  const currentTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  if (collapsed && embedded) {
    return (
      <div className="eg-app eg-app-collapsed" style={{ borderRadius: 999 }}>
        <div
          className="eg-topbar"
          style={{ borderBottom: 'none', padding: '7px 14px' }}
          onPointerDown={onDragHeaderPointerDown}
        >
          <div className="eg-brand" onClick={onToggleCollapse} style={{ cursor: 'pointer' }}>
            <img src={logoSrc} alt="StudyPulse" />
            <span className="eg-brand-title">StudyPulse Studio</span>
          </div>
          <div className="eg-topbar-actions">
            <button className="eg-icon-btn" onClick={onToggleCollapse} title="Expand Studio">
              <Maximize2 size={13} />
            </button>
            <button className="eg-icon-btn" onClick={onClose} title="Close">
              <X size={13} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`eg-app ${!embedded ? `eg-shell eg-sidepanel-mode eg-font-${prefs.assistant_font_size} ${prefs.theme_mode === 'light' ? 'light-theme' : ''}` : ''}`}
    >
      {/* Left Vertical Navigation Rail */}
      <aside className="sp-rail" aria-label="StudyPulse Studio Navigation">
        <div className="sp-rail-brand" title="StudyPulse Studio">
          <img src={logoSrc} alt="StudyPulse" />
        </div>

        <nav className="eg-tabs sp-rail-nav" role="tablist" aria-orientation="vertical">
          {TABS.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                className={`eg-tab-btn ${isActive ? 'active' : ''}`}
                role="tab"
                aria-selected={isActive}
                title={t.title}
                onClick={() => {
                  setActiveTab(t.id);
                  setLocal({ assistant_tab: t.id });
                }}
              >
                <span className="sp-rail-icon-wrap">
                  <Icon size={16} strokeWidth={isActive ? 2.3 : 1.9} />
                </span>
                <span className="sp-rail-label">{t.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sp-rail-footer">
          <button
            className="eg-icon-btn"
            title={`Switch to ${prefs.theme_mode === 'dark' ? 'Light' : 'Dark'} Theme`}
            onClick={() => updatePref({ theme_mode: prefs.theme_mode === 'dark' ? 'light' : 'dark' })}
          >
            {prefs.theme_mode === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <button
            className={`eg-icon-btn ${showPrefs ? 'active' : ''}`}
            title="Customise Position, Font Size & Theme"
            onClick={() => setShowPrefs((v) => !v)}
          >
            <SlidersHorizontal size={14} />
          </button>
        </div>
      </aside>

      {/* Right Main Studio Workspace */}
      <div className="sp-workspace">
        <header className="eg-topbar" onPointerDown={onDragHeaderPointerDown}>
          <div className="sp-topbar-leading">
            <span className="sp-studio-wordmark-wrap">
              <img className="sp-studio-wordmark" src={lightWordmarkSrc} alt="StudyPulse" />
              <img
                className="sp-studio-wordmark sp-studio-wordmark-dark"
                src={darkWordmarkSrc}
                alt="StudyPulse"
              />
            </span>
            <div className="sp-header-info">
              <div className="sp-header-title-row">
                <h1 className="eg-brand-title">{currentTabMeta.title}</h1>
                <span className="sp-studio-pill">
                  <Sparkles size={10} />
                  <span>Studio</span>
                </span>
              </div>
              <div className="eg-brand-sub">{currentTabMeta.subtitle}</div>
            </div>
          </div>

          <div className="eg-topbar-actions">
            {embedded && onToggleCollapse && (
              <button className="eg-icon-btn" title="Collapse" onClick={onToggleCollapse}>
                <Minimize2 size={14} />
              </button>
            )}
            {embedded && onClose && (
              <button className="eg-icon-btn" title="Close" onClick={onClose}>
                <X size={14} />
              </button>
            )}
          </div>
        </header>

        {showPrefs && (
          <div className="eg-popover" onPointerDown={(e) => e.stopPropagation()}>
            <div className="eg-between">
              <span className="eg-pop-label" style={{ marginBottom: 0 }}>Studio Preferences</span>
              <button className="eg-icon-btn" style={{ width: 22, height: 22 }} onClick={() => setShowPrefs(false)}>
                <X size={12} />
              </button>
            </div>
            {embedded && (
              <div>
                <div className="eg-pop-label">Dock Position</div>
                <div className="eg-seg">
                  {['left', 'floating', 'right'].map((pos) => (
                    <button
                      key={pos}
                      className={prefs.assistant_position === pos ? 'active' : ''}
                      onClick={() => updatePref({ assistant_position: pos })}
                    >
                      {pos[0].toUpperCase() + pos.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <div className="eg-pop-label">Text Size</div>
              <div className="eg-seg">
                {[
                  ['small', 'S'],
                  ['medium', 'M'],
                  ['large', 'L'],
                ].map(([sz, lbl]) => (
                  <button
                    key={sz}
                    className={prefs.assistant_font_size === sz ? 'active' : ''}
                    onClick={() => updatePref({ assistant_font_size: sz })}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="eg-pop-label">Appearance</div>
              <div className="eg-seg">
                {['dark', 'light'].map((th) => (
                  <button
                    key={th}
                    className={prefs.theme_mode === th ? 'active' : ''}
                    onClick={() => updatePref({ theme_mode: th })}
                  >
                    {th[0].toUpperCase() + th.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div style={{ padding: '8px 12px 0' }}>
            <div className="eg-banner-info">
              <span>
                <Check size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {toast}
              </span>
            </div>
          </div>
        )}

        <main className="eg-body">
          {activeTab === 'chat' && (
            <ChatTab
              pageBridge={pageBridge}
              pendingAction={pendingAction?.tab === 'chat' ? pendingAction : null}
              onClearPending={onClearPendingAction}
              onRequestConfirmApply={setConfirmApply}
              activeDocContext={activeDocContext}
              onSavedToast={showToast}
            />
          )}
          {activeTab === 'write' && (
            <WriteTab
              pageBridge={pageBridge}
              pendingAction={pendingAction?.tab === 'write' ? pendingAction : null}
              onClearPending={onClearPendingAction}
              onRequestConfirmApply={setConfirmApply}
              onSavedToast={showToast}
            />
          )}
          {activeTab === 'correct' && (
            <CorrectTab
              pageBridge={pageBridge}
              pendingText={pendingAction?.tab === 'correct' ? pendingAction.text : ''}
              onClearPending={onClearPendingAction}
              onRequestConfirmApply={setConfirmApply}
              onSavedToast={showToast}
            />
          )}
          {activeTab === 'summarise' && (
            <SummariseTab
              pageBridge={pageBridge}
              pendingText={pendingAction?.tab === 'summarise' ? pendingAction.text : ''}
              onClearPending={onClearPendingAction}
              onSetActiveDocContext={setActiveDocContext}
              onOpenNotesStudy={(sub) => {
                setNotesStudySub(sub);
                setActiveTab('notes');
              }}
              onSavedToast={showToast}
            />
          )}
          {activeTab === 'notes' && (
            <NotesTab
              pageBridge={pageBridge}
              initialSubTab={notesStudySub}
              pendingAction={pendingAction?.tab === 'notes' ? pendingAction : null}
              onClearPending={onClearPendingAction}
              onSavedToast={showToast}
            />
          )}
        </main>
      </div>

      {confirmApply && (
        <div className="eg-modal-backdrop" onClick={() => setConfirmApply(null)}>
          <div className="eg-modal" onClick={(e) => e.stopPropagation()}>
            <div className="eg-between">
              <strong style={{ fontSize: '1.02em' }}>Confirm Page Text Change</strong>
              <button className="eg-icon-btn" onClick={() => setConfirmApply(null)}>
                <X size={13} />
              </button>
            </div>
            <p style={{ fontSize: '0.88em', color: 'var(--text-muted)' }}>
              Review the text before inserting or replacing into the active field on this page:
            </p>
            <div className="eg-modal-preview">{confirmApply.text}</div>
            {applyError && <div className="eg-alert">{applyError}</div>}
            <div className="eg-row" style={{ justifyContent: 'flex-end' }}>
              <button className="eg-btn eg-btn-sm" onClick={() => setConfirmApply(null)}>
                Cancel
              </button>
              <button className="eg-btn eg-btn-sm" onClick={() => handleConfirmApply('insert')}>
                Insert at Cursor
              </button>
              <button className="eg-btn eg-btn-primary eg-btn-sm" onClick={() => handleConfirmApply('replace')}>
                Replace Selection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
