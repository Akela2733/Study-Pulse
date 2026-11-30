import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  BookOpen,
  Check,
  Copy,
  History,
  Lightbulb,
  Plus,
  Replace,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { callBg, fetchPageContext } from '../bridge.js';
import { addLibraryNote, getLibraryState, saveLibrarySlice } from '../../shared/storage.js';

export default function ChatTab({ pageBridge, pendingAction, onClearPending, onRequestConfirmApply, activeDocContext, onSavedToast }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pageCtx, setPageCtx] = useState(null);
  const [usePageContext, setUsePageContext] = useState(true);
  const [showHistory, setShowHistory] = useState(false);
  const [showPrompts, setShowPrompts] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [savedPrompts, setSavedPrompts] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(() => `chat_${Date.now()}`);
  const [newPromptTitle, setNewPromptTitle] = useState('');
  const [newPromptText, setNewPromptText] = useState('');
  const [copiedIdx, setCopiedIdx] = useState(null);
  const listEndRef = useRef(null);

  useEffect(() => {
    getLibraryState().then((st) => {
      setSessions(st.chatHistory || []);
      setSavedPrompts(st.savedPrompts || []);
    });
    refreshContext();
  }, []);

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.preset === 'explain_simple' && pendingAction.text) {
      setInput(`Explain this in simple language:\n\n${pendingAction.text}`);
    } else if (pendingAction.text) {
      setInput(pendingAction.text);
    }
    onClearPending?.();
  }, [pendingAction]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const refreshContext = async () => {
    const ctx = await fetchPageContext(pageBridge);
    setPageCtx(ctx);
    return ctx;
  };

  const persistSession = async (nextMsgs) => {
    if (!nextMsgs.length) return;
    const title = nextMsgs[0]?.text?.slice(0, 48) || 'Chat Session';
    const session = {
      id: currentSessionId,
      title,
      pageTitle: pageCtx?.title || '',
      messages: nextMsgs,
      updatedAt: Date.now(),
    };
    const nextList = [session, ...sessions.filter((s) => s.id !== currentSessionId)].slice(0, 30);
    setSessions(nextList);
    await saveLibrarySlice('chatHistory', nextList);
  };

  const handleSend = async (overrideText = null, customInstruction = '') => {
    const text = (overrideText ?? input).trim();
    if (!text || loading) return;
    setError('');
    const userMsg = { role: 'user', text };
    const nextMsgs = [...messages, userMsg];
    setMessages(nextMsgs);
    if (!overrideText) setInput('');
    setLoading(true);

    try {
      let ctx = pageCtx;
      if (usePageContext) {
        ctx = await refreshContext();
      }
      const mergedCtx = usePageContext
        ? {
            ...(ctx || {}),
            documentText: activeDocContext?.text || undefined,
            title: activeDocContext?.name || ctx?.title,
          }
        : null;

      const res = await callBg('AI_CHAT', {
        messages: nextMsgs,
        pageContext: mergedCtx,
        customInstruction,
      });
      const updated = [...nextMsgs, { role: 'assistant', text: res.reply }];
      setMessages(updated);
      await persistSession(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const runQuickPreset = async (mode) => {
    const ctx = await refreshContext();
    const target = input.trim() || ctx?.selection || ctx?.pageText?.slice(0, 5000) || '';
    if (!target) {
      setError('Select text on the page, type a prompt, or open a webpage first.');
      return;
    }
    const prompts = {
      simple: `Explain this in very simple, everyday language:\n\n${target}`,
      examples: `Explain these concepts clearly with real-world examples:\n\n${target}`,
      keypoints: `Extract the key points, definitions, and important terms from this:\n\n${target}`,
      summary: `Summarise the main ideas of this page/section clearly:\n\n${target}`,
      notes: `Turn this into structured study notes with headings, bullet points, and key takeaways:\n\n${target}`,
    };
    await handleSend(prompts[mode]);
  };

  const handleAddSavedPrompt = async () => {
    if (!newPromptTitle.trim() || !newPromptText.trim()) return;
    const item = {
      id: `p_${Date.now()}`,
      title: newPromptTitle.trim(),
      tab: 'chat',
      text: newPromptText.trim(),
    };
    const next = [item, ...savedPrompts];
    setSavedPrompts(next);
    setNewPromptTitle('');
    setNewPromptText('');
    await saveLibrarySlice('savedPrompts', next);
  };

  const handleDeletePrompt = async (id) => {
    const next = savedPrompts.filter((p) => p.id !== id);
    setSavedPrompts(next);
    await saveLibrarySlice('savedPrompts', next);
  };

  const handleSaveToLibrary = async (text, idx) => {
    await addLibraryNote({
      title: pageCtx?.title ? `Chat: ${pageCtx.title.slice(0, 40)}` : `AI Chat Note #${idx + 1}`,
      content: text,
      category: 'chat',
      sourceUrl: pageCtx?.url || '',
      sourceTitle: pageCtx?.title || '',
      folder: 'Reading Notes',
    });
    onSavedToast?.('Saved to Knowledge Library!');
  };

  return (
    <div className="assistant-tab chat-tab" style={{ display: 'flex', flexDirection: 'column', gap: 9, height: '100%' }}>
      <div className="eg-between chat-toolbar">
        <div className="eg-row">
          <label className="eg-chip chat-context-control" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={usePageContext}
              onChange={(e) => setUsePageContext(e.target.checked)}
              style={{ accentColor: '#3ddc97' }}
            />
            <span>{activeDocContext ? `Doc: ${activeDocContext.name}` : 'Page Context'}</span>
          </label>
          {pageCtx?.selection && (
            <span className="eg-chip active" title={pageCtx.selection}>
              Selection captured ({pageCtx.selection.length} chars)
            </span>
          )}
        </div>
        <div className="eg-row">
          <button
            className="eg-btn eg-btn-sm"
            onClick={() => {
              setShowPrompts((v) => !v);
              setShowHistory(false);
            }}
            title="Saved Prompts"
          >
            <Sparkles size={12} />
            <span>Prompts</span>
          </button>
          <button
            className="eg-btn eg-btn-sm"
            onClick={() => {
              setShowHistory((v) => !v);
              setShowPrompts(false);
            }}
            title="Conversation History"
          >
            <History size={12} />
            <span>History</span>
          </button>
          <button
            className="eg-btn eg-btn-sm"
            onClick={() => {
              setMessages([]);
              setCurrentSessionId(`chat_${Date.now()}`);
            }}
            title="New Chat"
          >
            <Plus size={12} />
          </button>
        </div>
      </div>

      <div className="assistant-step-hint">Ask about this page, or choose a quick action to get started.</div>

      {showHistory && (
        <div className="eg-card">
          <div className="eg-between">
            <span className="eg-label">Conversation History ({sessions.length})</span>
            <button className="eg-btn eg-btn-sm" onClick={() => setShowHistory(false)}>
              Close
            </button>
          </div>
          {sessions.length === 0 ? (
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9em' }}>No saved conversations yet.</span>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 150, overflowY: 'auto' }}>
              {sessions.map((s) => (
                <div key={s.id} className="eg-between" style={{ padding: '4px 6px', background: 'var(--bg-inset)', borderRadius: 7 }}>
                  <button
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text)',
                      textAlign: 'left',
                      flex: 1,
                      cursor: 'pointer',
                      fontSize: '0.9em',
                    }}
                    onClick={() => {
                      setMessages(s.messages || []);
                      setCurrentSessionId(s.id);
                      setShowHistory(false);
                    }}
                  >
                    {s.title}
                  </button>
                  <button
                    className="eg-icon-btn"
                    style={{ width: 22, height: 22 }}
                    onClick={async () => {
                      const next = sessions.filter((x) => x.id !== s.id);
                      setSessions(next);
                      await saveLibrarySlice('chatHistory', next);
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showPrompts && (
        <div className="eg-card">
          <div className="eg-between">
            <span className="eg-label">Saved Prompts</span>
            <button className="eg-btn eg-btn-sm" onClick={() => setShowPrompts(false)}>
              Close
            </button>
          </div>
          <div className="eg-chip-row chat-saved-prompt-list">
            {savedPrompts.map((p) => (
              <span key={p.id} className="eg-chip" style={{ gap: 6 }}>
                <span
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setInput(p.text);
                    setShowPrompts(false);
                  }}
                >
                  {p.title}
                </span>
                <Trash2
                  size={11}
                  style={{ cursor: 'pointer', opacity: 0.7 }}
                  onClick={() => handleDeletePrompt(p.id)}
                />
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 5, marginTop: 4 }}>
            <input
              className="eg-input"
              placeholder="Title..."
              value={newPromptTitle}
              onChange={(e) => setNewPromptTitle(e.target.value)}
              style={{ flex: 1 }}
            />
            <input
              className="eg-input"
              placeholder="Prompt text..."
              value={newPromptText}
              onChange={(e) => setNewPromptText(e.target.value)}
              style={{ flex: 2 }}
            />
            <button className="eg-btn eg-btn-primary eg-btn-sm" onClick={handleAddSavedPrompt}>
              Save
            </button>
          </div>
        </div>
      )}

      <div className="chat-quick-section">
        <div className="chat-quick-heading">Quick actions</div>
        <div className="eg-chip-row chat-quick-actions" aria-label="Quick study actions">
        <button className="eg-chip" onClick={() => runQuickPreset('simple')}>
          <Lightbulb size={11} /> Explain Simply
        </button>
        <button className="eg-chip" onClick={() => runQuickPreset('examples')}>
          <Sparkles size={11} /> With Examples
        </button>
        <button className="eg-chip" onClick={() => runQuickPreset('keypoints')}>
          <BookOpen size={11} /> Key Terms
        </button>
        <button className="eg-chip" onClick={() => runQuickPreset('summary')}>
          Summarise Page
        </button>
        <button className="eg-chip" onClick={() => runQuickPreset('notes')}>
          Study Notes
        </button>
        </div>
      </div>

      <div className="eg-chat-list" style={{ overflowY: 'auto', flex: 1 }}>
        {messages.length === 0 && (
          <div className="eg-card chat-empty-state">
            <span className="eg-label">Your study assistant</span>
            <strong>What would you like to understand?</strong>
            <p>Use a quick action above, or type a question below. Page context is included when enabled.</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`eg-msg ${m.role}`}>
            <div>{m.text}</div>
            {m.role === 'assistant' && (
              <div className="eg-msg-actions">
                <button
                  className="eg-btn eg-btn-sm"
                  onClick={() => {
                    navigator.clipboard.writeText(m.text);
                    setCopiedIdx(i);
                    setTimeout(() => setCopiedIdx(null), 1500);
                  }}
                >
                  {copiedIdx === i ? <Check size={11} /> : <Copy size={11} />}
                  <span>{copiedIdx === i ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  className="eg-btn eg-btn-sm"
                  onClick={() => onRequestConfirmApply?.({ mode: 'insert', text: m.text })}
                >
                  <Replace size={11} /> Insert / Replace
                </button>
                <button className="eg-btn eg-btn-sm" onClick={() => handleSaveToLibrary(m.text, i)}>
                  <BookmarkPlus size={11} /> Save to Notes
                </button>
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="eg-msg assistant" style={{ color: 'var(--accent)' }}>
            Thinking with Gemini AI...
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {error && <div className="eg-alert">{error}</div>}

      <div className="chat-composer" style={{ display: 'flex', gap: 6, alignItems: 'flex-end' }}>
        <textarea
          className="eg-textarea"
          style={{ minHeight: 52, flex: 1 }}
          placeholder="Ask a follow-up question about this page or selection..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <button
          className="eg-btn eg-btn-primary"
          style={{ height: 52, padding: '0 14px' }}
          disabled={loading || !input.trim()}
          onClick={() => handleSend()}
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}
