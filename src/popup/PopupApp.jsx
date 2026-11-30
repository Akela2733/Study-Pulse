import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BrainCircuit,
  Camera,
  ChevronLeft,
  ChevronRight,
  Crop,
  EyeOff,
  FileText,
  GraduationCap,
  Info,
  KeyRound,
  Keyboard,
  Moon,
  PanelTop,
  PanelRight,
  Power,
  RefreshCw,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import { DEFAULT_SETTINGS } from '../shared/constants.js';
import { getDailyUsage } from '../shared/storage.js';

const SOLVER_PROFILES = [
  {
    id: 'invisible',
    name: 'Silent',
    shortcut: 'Alt+1',
    desc: 'Zero visible UI traces',
    icon: EyeOff,
  },
  {
    id: 'stealth',
    name: 'Subtle',
    shortcut: 'Alt+2',
    desc: 'Quiet inline marks',
    icon: Shield,
  },
  {
    id: 'explain',
    name: 'Tutor',
    shortcut: 'Alt+3',
    desc: 'Panel & explanations',
    icon: BookOpen,
  },
];

export default function PopupApp() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState(null);
  const [view, setView] = useState('hub'); // 'hub' | 'summary' | 'settings'
  const [showModeOpts, setShowModeOpts] = useState(true);
  const [dailyUsage, setDailyUsage] = useState(0);
  const [checkingQuota, setCheckingQuota] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [editingApiKey, setEditingApiKey] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [summaryResult, setSummaryResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [onboardingStep, setOnboardingStep] = useState(null);
  const quotaLimit = Math.max(1, Number(settings.ai_daily_quota_limit) || 20);
  const quotaPercent = Math.min(100, Math.round((dailyUsage / quotaLimit) * 100));
  const hasSavedApiKey = Boolean(settings.gemini_api_key?.trim());

  const saveSetting = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    chrome?.storage?.local?.set(patch);
  };

  const saveApiKey = () => {
    const apiKey = apiKeyDraft.trim();
    if (!apiKey) return;

    saveSetting({ gemini_api_key: apiKey });
    setApiKeyDraft('');
    setEditingApiKey(false);
  };

  const clearApiKey = () => {
    saveSetting({ gemini_api_key: '' });
    setApiKeyDraft('');
    setEditingApiKey(false);
  };

  const refreshDailyUsage = async () => {
    setCheckingQuota(true);
    try {
      setDailyUsage(await getDailyUsage());
    } finally {
      setCheckingQuota(false);
    }
  };

  useEffect(() => {
    chrome?.storage?.local?.get(Object.keys(DEFAULT_SETTINGS), (res) => {
      if (res) {
        const merged = { ...DEFAULT_SETTINGS, ...res };
        if (merged.solver_mode === 'full_scan') merged.solver_mode = 'explain';
        if (merged.solver_mode === 'dom_interactive') merged.solver_mode = 'stealth';
        setSettings(merged);
      }
    });
    chrome?.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs?.[0]) setActiveTab(tabs[0]);
    });
    const onChanged = (changes, area) => {
      if (area !== 'local') return;
      setSettings((prev) => {
        const next = { ...prev };
        for (const [k, v] of Object.entries(changes)) {
          if (k in DEFAULT_SETTINGS) next[k] = v.newValue;
        }
        return next;
      });
    };
    chrome?.storage?.onChanged?.addListener(onChanged);
    chrome?.storage?.local?.get(['eg_onboarding_completed'], (onboarding) => {
      if (!onboarding?.eg_onboarding_completed) setOnboardingStep(0);
    });
    return () => chrome?.storage?.onChanged?.removeListener(onChanged);
  }, []);

  useEffect(() => {
    if (view === 'settings') refreshDailyUsage();
  }, [view]);

  useEffect(() => {
    const onKey = (e) => {
      if (!settings.extension_active || !e.altKey) return;
      if (e.code === 'Digit1' || e.key === '1') {
        e.preventDefault();
        saveSetting({ solver_mode: 'invisible' });
      } else if (e.code === 'Digit2' || e.key === '2') {
        e.preventDefault();
        saveSetting({ solver_mode: 'stealth' });
      } else if (e.code === 'Digit3' || e.key === '3') {
        e.preventDefault();
        saveSetting({ solver_mode: 'explain' });
      } else if (e.code === 'KeyS' || e.key?.toLowerCase() === 's') {
        e.preventDefault();
        handleLaunchSnip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, settings.extension_active]);

  const handleLaunchSnip = async () => {
    if (!activeTab?.id) {
      setErrorMsg('No active webpage detected. Open a webpage first.');
      return;
    }

    setErrorMsg(null);
    try {
      let response;
      try {
        response = await chrome.tabs.sendMessage(activeTab.id, { action: 'TRIGGER_SNIP_MODE' });
      } catch (err) {
        if (!/Receiving end does not exist/i.test(err.message || '')) throw err;
        await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          files: ['assets/content.js'],
        });
        response = await chrome.tabs.sendMessage(activeTab.id, { action: 'TRIGGER_SNIP_MODE' });
      }

      if (!response?.success) {
        throw new Error(response?.error || 'The snipping tool could not be opened on this page.');
      }
      window.close();
    } catch (err) {
      setErrorMsg(err.message || 'The snipping tool could not be opened on this page.');
    }
  };

  const handleOpenFloatingAssistant = async () => {
    if (!activeTab?.id) {
      setErrorMsg('No active webpage detected. Open a webpage first.');
      return;
    }

    setErrorMsg(null);
    try {
      await chrome.storage.local.set({ assistant_position: 'floating' });
      const response = await chrome.tabs.sendMessage(activeTab.id, {
        action: 'OPEN_FLOATING_ASSISTANT',
      });
      if (!response?.success) {
        throw new Error(response?.error || 'The Floating Hub could not be opened on this page.');
      }
      window.close();
    } catch (err) {
      setErrorMsg(err.message || 'The Floating Hub could not be opened on this page.');
    }
  };

  const handleOpenSidePanel = async () => {
    if (!activeTab?.windowId || !chrome.sidePanel?.open) {
      setErrorMsg('Side Panel is unavailable in this browser.');
      return;
    }

    setErrorMsg(null);
    try {
      await chrome.sidePanel.open({ windowId: activeTab.windowId });
      window.close();
    } catch (err) {
      setErrorMsg(err.message || 'The Side Panel could not be opened.');
    }
  };

  const handleSummarizePage = async () => {
    if (!activeTab?.id) {
      setErrorMsg('No active webpage detected. Open a webpage first.');
      return;
    }
    setSummarizing(true);
    setErrorMsg(null);

    try {
      const context = await new Promise((resolve, reject) => {
        chrome.tabs.sendMessage(activeTab.id, { action: 'GET_PAGE_CONTEXT' }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error('Could not read this page. Refresh it and try again.'));
          } else if (!response?.success) {
            reject(new Error(response?.error || 'Could not read this page.'));
          } else {
            resolve(response.context);
          }
        });
      });

      if (!context?.pageText?.trim()) {
        throw new Error('No readable page text found.');
      }

      const summaryResp = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'AI_SUMMARISE',
          payload: { text: context.pageText, title: context.title || '', mode: 'summarise' },
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (!response?.success || !response.result) {
            reject(new Error(response?.error || 'AI could not summarize this page.'));
          } else {
            resolve(response.result);
          }
        });
      });

      setSummaryResult(summaryResp);
      setView('summary');
    } catch (err) {
      setErrorMsg(err.message || 'Could not summarize this page.');
    } finally {
      setSummarizing(false);
    }
  };

  const completeOnboarding = (openSettings = false) => {
    chrome?.storage?.local?.set({ eg_onboarding_completed: true });
    setOnboardingStep(null);
    if (openSettings) setView('settings');
  };

  return (
    <div className={`sp-popup ${settings.theme_mode === 'light' ? 'light-theme' : ''}`}>
      {onboardingStep !== null && (
        <section className="sp-onboarding" aria-label="StudyPulse introduction">
          <div className="sp-onboarding-top">
            <div className="sp-logo-badge">
              <img src="/icons/icon48.png" alt="" />
            </div>
            <button className="sp-onboarding-skip" onClick={() => completeOnboarding(false)}>
              Skip
            </button>
          </div>

          <div className="sp-onboarding-progress" aria-label={`Step ${onboardingStep + 1} of 4`}>
            {[0, 1, 2, 3].map((step) => (
              <span key={step} className={step <= onboardingStep ? 'active' : ''} />
            ))}
          </div>

          {onboardingStep === 0 && (
            <div className="sp-onboarding-body">
              <div className="sp-onboarding-icon"><BrainCircuit size={26} /></div>
              <span className="sp-onboarding-kicker">Welcome to StudyPulse</span>
              <h2>Your AI study assistant, on every page.</h2>
              <p>Ask questions, understand answers, work with documents, and build a knowledge library.</p>
            </div>
          )}
          {onboardingStep === 1 && (
            <div className="sp-onboarding-body">
              <div className="sp-onboarding-icon"><GraduationCap size={26} /></div>
              <span className="sp-onboarding-kicker">Question Assistant</span>
              <h2>Analyse a question when you need help.</h2>
              <p>Use region snipping or double-click a recognised question. Review the suggested answer and explanation, and reveal details only when you choose.</p>
              <div className="sp-onboarding-modes">
                <span><EyeOff size={13} /> Silent</span>
                <span><Shield size={13} /> Subtle</span>
                <span><BookOpen size={13} /> Tutor</span>
              </div>
            </div>
          )}
          {onboardingStep === 2 && (
            <div className="sp-onboarding-body">
              <div className="sp-onboarding-icon"><PanelRight size={26} /></div>
              <span className="sp-onboarding-kicker">Five connected tools</span>
              <h2>Choose the right kind of help.</h2>
              <div className="sp-onboarding-tools">
                <span>Chat</span><span>Write</span><span>Correct</span><span>Summarise</span><span>Notes</span>
              </div>
              <p>Open the Side Panel or floating hub from this popup and keep your work alongside the page.</p>
            </div>
          )}
          {onboardingStep === 3 && (
            <div className="sp-onboarding-body">
              <div className="sp-onboarding-icon"><KeyRound size={26} /></div>
              <span className="sp-onboarding-kicker">Before you begin</span>
              <h2>Check AI and page permissions.</h2>
              <p>StudyPulse needs page access to read selected content and an AI key for cloud responses. The extension only works on pages where access is allowed.</p>
            </div>
          )}

          <div className="sp-onboarding-actions">
            {onboardingStep > 0 ? (
              <button className="sp-onboarding-back" onClick={() => setOnboardingStep((step) => step - 1)}>
                <ChevronLeft size={15} /> Back
              </button>
            ) : <span />}
            {onboardingStep < 3 ? (
              <button className="sp-onboarding-next" onClick={() => setOnboardingStep((step) => step + 1)}>
                Continue <ChevronRight size={15} />
              </button>
            ) : (
              <button className="sp-onboarding-next" onClick={() => completeOnboarding(true)}>
                Configure AI <ChevronRight size={15} />
              </button>
            )}
          </div>
        </section>
      )}

      {/* Top Command Bar */}
      <header className="sp-topbar">
        <div className="sp-brand-group">
          <div className="sp-brand-meta">
            <span className="sp-popup-wordmark-wrap">
              <img className="sp-popup-wordmark" src="/branding/studypulse-wordmark.png" alt="StudyPulse" />
              <img
                className="sp-popup-wordmark sp-popup-wordmark-study-white"
                src="/branding/studypulse-wordmark.png"
                alt=""
                aria-hidden="true"
              />
            </span>
            <div className="sp-domain-pill">
              <span className={`sp-live-dot ${settings.extension_active ? 'on' : 'off'}`} />
              <span>Your AI study companion</span>
            </div>
          </div>
        </div>

        <div className="sp-top-actions">
          {view === 'settings' || view === 'about' ? (
            <button className="sp-back-btn btn-back-header" onClick={() => setView('hub')}>
              <ChevronLeft size={15} />
              <span>{view === 'about' ? 'Back' : 'Done'}</span>
            </button>
          ) : (
            <>
              <button
                className={`sp-icon-btn ${settings.extension_active ? 'is-active' : 'is-paused'}`}
                onClick={() => saveSetting({ extension_active: !settings.extension_active })}
                title={settings.extension_active ? 'Pause Extension' : 'Resume Extension'}
              >
                <Power size={15} />
              </button>
              <button
                className="sp-icon-btn"
                title={`Switch to ${settings.theme_mode === 'dark' ? 'Light' : 'Dark'} Mode`}
                onClick={() => saveSetting({ theme_mode: settings.theme_mode === 'dark' ? 'light' : 'dark' })}
              >
                {settings.theme_mode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              <button className="sp-icon-btn" title="Settings & API Key" onClick={() => setView('settings')}>
                <Settings size={15} />
              </button>
              <button className="sp-icon-btn" title="About StudyPulse" onClick={() => setView('about')}>
                <Info size={15} />
              </button>
            </>
          )}
        </div>
      </header>

      {view === 'settings' ? (
        <div className="sp-settings-pane">
          <div className="sp-panel-card">
            <div className="sp-card-kicker">
              <KeyRound size={13} />
              <span>GEMINI AI ENGINE</span>
            </div>
            <label className="sp-field-label">API Key</label>
            {hasSavedApiKey && !editingApiKey ? (
              <div className="sp-api-key-saved" role="status" aria-label="API key saved and hidden">
                <span className="sp-api-key-status"><KeyRound size={14} /> Key saved</span>
                <span className="sp-api-key-mask" aria-hidden="true">••••••••••••••••</span>
              </div>
            ) : (
              <div className="sp-key-row">
                <input
                  type="password"
                  autoComplete="new-password"
                  className="sp-input"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder={hasSavedApiKey ? 'Enter replacement Gemini API key...' : 'Paste your Gemini API key...'}
                  aria-label={hasSavedApiKey ? 'Replacement Gemini API key' : 'Gemini API key'}
                />
              </div>
            )}
            <p className="sp-api-key-help">The saved value is hidden here, but a key used directly by the extension is still accessible to its user. Use a backend proxy for a shared key.</p>
            <div className="sp-btn-pair">
              {hasSavedApiKey && !editingApiKey ? (
                <>
                  <button
                    type="button"
                    className="sp-btn-secondary"
                    onClick={() => {
                      setApiKeyDraft('');
                      setEditingApiKey(true);
                    }}
                  >
                    Change Key
                  </button>
                  <button type="button" className="sp-btn-primary" onClick={clearApiKey}>
                    Remove Key
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="sp-btn-secondary"
                    onClick={() => {
                      setApiKeyDraft('');
                      setEditingApiKey(false);
                    }}
                  >
                    {hasSavedApiKey ? 'Cancel' : 'Clear'}
                  </button>
                  <button
                    type="button"
                    className="sp-btn-primary"
                    disabled={!apiKeyDraft.trim()}
                    onClick={saveApiKey}
                  >
                    Save Key
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="sp-panel-card">
            <div className="sp-card-kicker">
              <Sparkles size={13} />
              <span>AI QUOTA ESTIMATE</span>
            </div>
            <div className="sp-quota-heading">
              <div>
                <div className="sp-quota-count">
                  {dailyUsage} / {settings.ai_daily_quota_limit} requests
                </div>
                <div className="sp-quota-caption">Successful requests recorded today</div>
              </div>
              <button
                type="button"
                className="sp-mini-btn"
                onClick={refreshDailyUsage}
                disabled={checkingQuota}
                aria-label="Refresh local AI quota estimate"
              >
                <RefreshCw size={12} className={checkingQuota ? 'sp-quota-refreshing' : ''} />
                <span>{checkingQuota ? 'Refreshing' : 'Refresh'}</span>
              </button>
            </div>
            <div className="sp-quota-percent-row">
              <span>Estimated usage</span>
              <span>{quotaPercent}%</span>
            </div>
            <div
              className="sp-quota-track"
              role="progressbar"
              aria-label="Estimated daily AI request usage"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={quotaPercent}
            >
              <div className="sp-quota-fill" style={{ width: `${quotaPercent}%` }} />
            </div>
            <label className="sp-quota-limit">
              <span>Daily request target</span>
              <input
                type="number"
                min="1"
                step="1"
                value={settings.ai_daily_quota_limit}
                aria-label="Daily AI request target"
                onChange={(e) => {
                  const limit = Number(e.target.value);
                  if (Number.isInteger(limit) && limit > 0) {
                    saveSetting({ ai_daily_quota_limit: limit });
                  }
                }}
              />
            </label>
            <div className="sp-quota-caption">
              Local estimate only. It tracks this extension’s successful requests, not Google’s
              account-wide quota or usage from other apps.
            </div>
          </div>

          <div className="sp-panel-card">
            <div className="sp-card-kicker">
              <Sliders size={13} />
              <span>INTERACTION PREFERENCES</span>
            </div>
            <ToggleRow
              label="Double-Click Question Solver"
              desc="Double-click any question card on a page to solve instantly"
              checked={settings.enable_double_click}
              onChange={(v) =>
                saveSetting({
                  enable_double_click: v,
                  invisible_double_click: v,
                  stealth_double_click: v,
                })
              }
            />
            <ToggleRow
              label="Auto-Fill After Region Snip"
              desc="Automatically select matching options after snipping"
              checked={settings.snip_auto_fill}
              onChange={(v) => saveSetting({ snip_auto_fill: v })}
            />
          </div>

          <div className="sp-panel-card">
            <div className="sp-card-kicker">
              <Keyboard size={13} />
              <span>KEYBOARD SHORTCUTS</span>
            </div>
            <div className="sp-shortcuts-grid">
              <div><kbd>Alt+1</kbd> Silent</div>
              <div><kbd>Alt+2</kbd> Subtle</div>
              <div><kbd>Alt+3</kbd> Tutor</div>
              <div><kbd>Alt+S</kbd> Snip</div>
              <div><kbd>Alt+G</kbd> Floating Hub</div>
            </div>
          </div>
        </div>
      ) : view === 'about' ? (
        <main className="sp-about-page">
          <section className="sp-about-hero">
            <span className="sp-about-kicker"><Sparkles size={13} /> A calmer way to study</span>
            <h2>Meet StudyPulse</h2>
            <p>
              A study companion that brings explanations, writing tools, page summaries, and
              personal study notes together right where you learn.
            </p>
          </section>

          <section className="sp-about-section" aria-labelledby="sp-about-tools">
            <div className="sp-about-section-heading">
              <span className="sp-about-index">01</span>
              <h3 id="sp-about-tools">What you can do</h3>
            </div>
            <div className="sp-about-features">
              <article className="sp-about-feature">
                <span className="sp-about-feature-icon"><BrainCircuit size={16} /></span>
                <div><h4>Understand</h4><p>Ask questions about your study material and get clear, contextual explanations.</p></div>
              </article>
              <article className="sp-about-feature">
                <span className="sp-about-feature-icon"><FileText size={16} /></span>
                <div><h4>Work with content</h4><p>Summarise pages and PDFs, improve writing, and check grammar in one workspace.</p></div>
              </article>
              <article className="sp-about-feature">
                <span className="sp-about-feature-icon"><BookOpen size={16} /></span>
                <div><h4>Keep learning</h4><p>Collect notes and turn what you learn into flashcards and quizzes.</p></div>
              </article>
            </div>
          </section>

          <section className="sp-about-section" aria-labelledby="sp-about-start">
            <div className="sp-about-section-heading">
              <span className="sp-about-index">02</span>
              <h3 id="sp-about-start">Get started</h3>
            </div>
            <ol className="sp-about-steps">
              <li><span>1</span><p>Open any study page, document, or PDF.</p></li>
              <li><span>2</span><p>Choose <strong>Snip a question</strong> or open <strong>Study Studio</strong>.</p></li>
              <li><span>3</span><p>Chat, summarise, write, or save useful ideas as notes.</p></li>
            </ol>
          </section>

          <footer className="sp-about-footer">
            <span className="sp-about-index">STUDYPULSE</span>
            <span>Developed by <strong>Team MORAI</strong></span>
          </footer>
        </main>
      ) : (
        <div className={`sp-main-wrap ${settings.extension_active ? '' : 'is-off'}`}>
          <div className="sp-main-content" aria-hidden={!settings.extension_active}>
            {summaryResult && (
              <div className="sp-view-pills">
                <button
                  className={`sp-view-pill ${view === 'hub' ? 'active' : ''}`}
                  onClick={() => setView('hub')}
                >
                  Command Hub
                </button>
                <button
                  className={`sp-view-pill ${view === 'summary' ? 'active' : ''}`}
                  onClick={() => setView('summary')}
                >
                  Page Summary
                </button>
              </div>
            )}

            {view === 'summary' && summaryResult ? (
              <div className="sp-summary-pane">
                <div className="sp-summary-heading">
                  <FileText size={16} />
                  <div>
                    <div className="sp-results-title">{summaryResult.title || 'Page Summary'}</div>
                    {activeTab?.title && <div className="sp-results-sub">{activeTab.title}</div>}
                  </div>
                </div>
                <section className="sp-summary-section">
                  <h3>Summary</h3>
                  <p>{summaryResult.summary}</p>
                </section>
                {!!summaryResult.keyPoints?.length && (
                  <section className="sp-summary-section">
                    <h3>Key points</h3>
                    <ul>
                      {summaryResult.keyPoints.map((point, index) => (
                        <li key={`${index}-${point}`}>{point}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            ) : (
              <>
                <section className="sp-primary-assistant" aria-labelledby="question-assistant-heading">
                  <div className="sp-primary-copy">
                    <span className="sp-card-kicker"><Sparkles size={12} /> Question Assistant</span>
                    <h2 id="question-assistant-heading">Get a clear answer and why.</h2>
                    <p>Capture a question or open the in-page assistant to review its explanation.</p>
                  </div>
                  <div className="sp-primary-actions">
                    <button className="sp-primary-button" onClick={handleLaunchSnip}>
                      <Camera size={16} />
                      <span>Snip a question</span>
                      <kbd>Alt+S</kbd>
                    </button>
                    <button className="sp-primary-button secondary" onClick={handleOpenFloatingAssistant}>
                      <Sparkles size={16} />
                      <span>Open assistant</span>
                      <kbd>Alt+G</kbd>
                    </button>
                  </div>
                </section>

                <div className="sp-secondary-heading">
                  <span>Study tools</span>
                  <span className="sp-status-label">
                    <span className="sp-status-dot" />
                    {settings.extension_active ? 'Ready' : 'Paused'}
                  </span>
                </div>
                <div className="sp-secondary-grid">
                  <button className="sp-secondary-tool" onClick={handleOpenSidePanel}>
                    <span className="sp-secondary-icon"><PanelRight size={16} /></span>
                    <span><strong>Study Studio</strong><small>Chat, write, PDFs &amp; notes</small></span>
                    <ChevronRight size={14} />
                  </button>
                  <button
                    className="sp-secondary-tool"
                    onClick={handleSummarizePage}
                    disabled={summarizing}
                  >
                    <span className="sp-secondary-icon">
                      {summarizing ? <span className="sp-spinner dark" /> : <FileText size={16} />}
                    </span>
                    <span><strong>{summarizing ? 'Summarising...' : 'Summarise page'}</strong><small>Key points from this tab</small></span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                {errorMsg && (
                  <div className="sp-banner-err">
                    <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Error:</strong> {errorMsg}
                    </div>
                  </div>
                )}

                {/* Solver Profile Cards */}
                <div className="sp-panel-card">
                  <div className="sp-between-row">
                    <span className="sp-card-kicker">SOLVER PROFILE</span>
                    <button
                      type="button"
                      className="sp-link-btn"
                      onClick={() => setShowModeOpts((v) => !v)}
                    >
                      {showModeOpts ? 'Hide options' : 'Tune options'}
                    </button>
                  </div>

                  <div className="sp-profile-grid">
                    {SOLVER_PROFILES.map((p) => {
                      const Icon = p.icon;
                      const active = settings.solver_mode === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`sp-profile-card ${active ? 'active' : ''}`}
                          onClick={() => saveSetting({ solver_mode: p.id })}
                          title={`${p.name} (${p.shortcut})`}
                        >
                          <div className="sp-profile-head">
                            <Icon size={14} />
                            <span>{p.name}</span>
                          </div>
                          <div className="sp-profile-desc">{p.desc}</div>
                        </button>
                      );
                    })}
                  </div>

                  {showModeOpts && (
                    <div className="sp-opts-drawer">
                      {settings.solver_mode === 'invisible' && (
                        <>
                          <ToggleRow
                            label="Silent Auto-Fill"
                            checked={settings.invisible_autofill}
                            onChange={(v) => saveSetting({ invisible_autofill: v })}
                          />
                          <ToggleRow
                            label="Copy to Clipboard"
                            checked={settings.invisible_clipboard}
                            onChange={(v) => saveSetting({ invisible_clipboard: v })}
                          />
                          <ToggleRow
                            label="Cursor Spinner"
                            checked={settings.invisible_spinner}
                            onChange={(v) => saveSetting({ invisible_spinner: v })}
                          />
                          <ToggleRow
                            label="Correct Answer Dot"
                            checked={settings.invisible_answer_dot}
                            onChange={(v) => saveSetting({ invisible_answer_dot: v })}
                          />
                        </>
                      )}

                      {settings.solver_mode === 'stealth' && (
                        <>
                          <ToggleRow
                            label="Auto-Fill Inputs"
                            checked={settings.stealth_autofill}
                            onChange={(v) =>
                              saveSetting({
                                stealth_autofill: v,
                                stealth_highlight_only: !v,
                              })
                            }
                          />
                          <ToggleRow
                            label="Hint Highlight Only"
                            checked={!settings.stealth_autofill && settings.stealth_highlight_only}
                            disabled={settings.stealth_autofill}
                            onChange={(v) => saveSetting({ stealth_highlight_only: v })}
                          />
                        </>
                      )}

                      {settings.solver_mode === 'explain' && (
                        <>
                          <ToggleRow
                            label="Auto-Fill Answers"
                            checked={settings.explain_autofill}
                            onChange={(v) => saveSetting({ explain_autofill: v })}
                          />
                          <ToggleRow
                            label="Floating Answer Banner"
                            checked={settings.explain_side_banner}
                            onChange={(v) => saveSetting({ explain_side_banner: v })}
                          />
                          <ToggleRow
                            label="Detailed Rationales"
                            checked={settings.explain_detailed}
                            onChange={(v) => saveSetting({ explain_detailed: v })}
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {!settings.extension_active && (
            <div className="sp-paused-overlay" role="alertdialog">
              <div className="sp-paused-icon">
                <Power size={22} />
              </div>
              <h3>StudyPulse is Paused</h3>
              <p>AI summaries, shortcuts, and overlays are disabled until resumed.</p>
              <button
                type="button"
                className="sp-btn-primary"
                onClick={() => saveSetting({ extension_active: true })}
              >
                <Power size={14} />
                <span>Resume StudyPulse</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ToggleRow({ label, desc, checked, disabled, onChange }) {
  return (
    <label className={`sp-toggle-row ${disabled ? 'disabled' : ''}`}>
      <div className="sp-toggle-text">
        <span className="sp-toggle-lbl">{label}</span>
        {desc && <span className="sp-toggle-desc">{desc}</span>}
      </div>
      <div className="sp-switch">
        <input
          type="checkbox"
          checked={!!checked}
          disabled={!!disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="sp-slider" />
      </div>
    </label>
  );
}
