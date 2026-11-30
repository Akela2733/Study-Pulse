import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  Check,
  Copy,
  Languages,
  Mail,
  PenTool,
  Replace,
  Sparkles,
} from 'lucide-react';
import { LANGUAGES, TONE_OPTIONS } from '../../shared/constants.js';
import { addLibraryNote } from '../../shared/storage.js';
import { callBg, fetchPageContext } from '../bridge.js';

const WRITE_MODES = [
  { id: 'email', label: 'Email Writer' },
  { id: 'email_reply', label: 'Email Reply' },
  { id: 'subject_lines', label: 'Subject Lines' },
  { id: 'tone_change', label: 'Tone Changer' },
  { id: 'shorten', label: 'Shorten' },
  { id: 'expand', label: 'Expand' },
  { id: 'clarity', label: 'Clarity' },
  { id: 'professional', label: 'Professional Doc' },
  { id: 'meeting_followup', label: 'Meeting Follow-up' },
  { id: 'reply_suggestions', label: 'Reply Styles' },
];

const PROF_DOCS = [
  { id: 'application', label: 'Application' },
  { id: 'cover_letter', label: 'Cover Letter' },
  { id: 'cv_summary', label: 'CV Summary' },
  { id: 'report', label: 'Report' },
  { id: 'proposal', label: 'Proposal' },
  { id: 'business_message', label: 'Business Message' },
];

export default function WriteTab({ pageBridge, pendingAction, onClearPending, onRequestConfirmApply, onSavedToast }) {
  const [subMode, setSubMode] = useState('write'); // 'write' | 'translate'
  // Write Studio state
  const [writeMode, setWriteMode] = useState('email');
  const [tone, setTone] = useState('professional');
  const [docType, setDocType] = useState('application');
  const [contextEmail, setContextEmail] = useState('');
  const [writeInput, setWriteInput] = useState('');
  const [writeResult, setWriteResult] = useState(null);
  // Translate state
  const [sourceLang, setSourceLang] = useState('Auto-detect');
  const [targetLang, setTargetLang] = useState('Sinhala');
  const [naturalRewrite, setNaturalRewrite] = useState(true);
  const [translateInput, setTranslateInput] = useState('');
  const [translateResult, setTranslateResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.preset === 'translate') {
      setSubMode('translate');
      if (pendingAction.text) setTranslateInput(pendingAction.text);
    } else if (pendingAction.preset === 'tone') {
      setSubMode('write');
      setWriteMode('tone_change');
      if (pendingAction.text) setWriteInput(pendingAction.text);
    } else if (pendingAction.text) {
      setWriteInput(pendingAction.text);
    }
    onClearPending?.();
  }, [pendingAction]);

  const grabSelection = async () => {
    const ctx = await fetchPageContext(pageBridge);
    if (ctx?.selection) {
      if (subMode === 'translate') setTranslateInput(ctx.selection);
      else setWriteInput(ctx.selection);
    } else {
      setError('No text currently selected on the page.');
    }
  };

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text || '');
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1500);
  };

  const handleGenerateWrite = async () => {
    if (!writeInput.trim() && !contextEmail.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_WRITE', {
        mode: writeMode,
        inputText: writeInput,
        tone,
        docType,
        contextEmail,
      });
      setWriteResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTranslate = async () => {
    if (!translateInput.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_TRANSLATE', {
        text: translateInput,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
        naturalRewrite,
      });
      setTranslateResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="assistant-tab write-tab" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="eg-subtabs">
        <button className={`eg-subtab ${subMode === 'write' ? 'active' : ''}`} onClick={() => setSubMode('write')}>
          <PenTool size={13} />
          <span>Writing Studio</span>
        </button>
        <button className={`eg-subtab ${subMode === 'translate' ? 'active' : ''}`} onClick={() => setSubMode('translate')}>
          <Languages size={13} />
          <span>Translate &amp; Bilingual</span>
        </button>
      </div>

      {subMode === 'write' ? (
        <>
          <div className="assistant-step-hint">Choose a task, add your notes or draft, then generate a polished version.</div>
          <div className="eg-chip-row write-mode-list" aria-label="Writing task">
            {WRITE_MODES.map((m) => (
              <button
                key={m.id}
                className={`eg-chip ${writeMode === m.id ? 'active' : ''}`}
                onClick={() => setWriteMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="eg-card">
            <div className="eg-between">
              <span className="eg-label">Tone</span>
              <button className="eg-btn eg-btn-sm" onClick={grabSelection}>
                Use Page Selection
              </button>
            </div>
            <div className="eg-chip-row">
              {TONE_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  className={`eg-chip ${tone === t.id ? 'active' : ''}`}
                  onClick={() => setTone(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {writeMode === 'professional' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <span className="eg-label">Document Type</span>
                <select className="eg-select" value={docType} onChange={(e) => setDocType(e.target.value)}>
                  {PROF_DOCS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(writeMode === 'email_reply' || writeMode === 'reply_suggestions') && (
              <div>
                <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                  Received Email / Message
                </span>
                <textarea
                  className="eg-textarea"
                  placeholder="Paste the email or message you received..."
                  value={contextEmail}
                  onChange={(e) => setContextEmail(e.target.value)}
                />
              </div>
            )}

            <div>
              <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                {writeMode === 'meeting_followup'
                  ? 'Rough Meeting Notes'
                  : writeMode === 'email'
                  ? 'Key Points for Email'
                  : 'Your Draft or Instructions'}
              </span>
              <textarea
                className="eg-textarea"
                placeholder={
                  writeMode === 'meeting_followup'
                    ? 'Paste rough meeting bullets, decisions, and owners...'
                    : 'Enter bullet points, draft text, or reply instructions...'
                }
                value={writeInput}
                onChange={(e) => setWriteInput(e.target.value)}
              />
            </div>

            <button className="eg-btn eg-btn-primary" onClick={handleGenerateWrite} disabled={loading}>
              <Sparkles size={14} />
              <span>{loading ? 'Writing with Gemini...' : 'Generate Writing'}</span>
            </button>
          </div>

          {error && <div className="eg-alert">{error}</div>}

          {writeResult && (
            <div className="eg-card">
              <div className="eg-between">
                <span className="eg-label">Generated Output</span>
                <div className="eg-row">
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() => copyText(writeResult.primaryOutput, 'write-main')}
                  >
                    {copiedKey === 'write-main' ? <Check size={11} /> : <Copy size={11} />}
                    <span>{copiedKey === 'write-main' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() => onRequestConfirmApply?.({ mode: 'replace', text: writeResult.primaryOutput })}
                  >
                    <Replace size={11} /> Insert / Replace
                  </button>
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={async () => {
                      await addLibraryNote({
                        title: `Writing (${writeMode})`,
                        content: writeResult.primaryOutput,
                        category: 'note',
                        folder: 'Writing & Grammar',
                      });
                      onSavedToast?.('Draft saved to Library!');
                    }}
                  >
                    <BookmarkPlus size={11} /> Save
                  </button>
                </div>
              </div>

              <div className="eg-pane">{writeResult.primaryOutput}</div>

              {writeResult.subjectLines?.length > 0 && (
                <div>
                  <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                    Suggested Subject Lines
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {writeResult.subjectLines.map((sub, i) => (
                      <div
                        key={i}
                        className="eg-between"
                        style={{ padding: '5px 8px', background: 'var(--bg-inset)', borderRadius: 7 }}
                      >
                        <span style={{ fontSize: '0.9em' }}>
                          <Mail size={11} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                          {sub}
                        </span>
                        <button className="eg-btn eg-btn-sm" onClick={() => copyText(sub, `sub-${i}`)}>
                          {copiedKey === `sub-${i}` ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {writeResult.actionItems?.length > 0 && (
                <div>
                  <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                    Action Items &amp; Next Steps
                  </span>
                  <ul style={{ paddingLeft: 18, fontSize: '0.9em', lineHeight: 1.5 }}>
                    {writeResult.actionItems.map((it, i) => (
                      <li key={i}>{it}</li>
                    ))}
                  </ul>
                </div>
              )}

              {writeResult.alternatives?.length > 0 && (
                <div>
                  <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                    Alternative Styles
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {writeResult.alternatives.map((alt, i) => (
                      <div key={i} className="eg-pane">
                        <div className="eg-between" style={{ marginBottom: 4 }}>
                          <strong style={{ color: 'var(--accent)', fontSize: '0.88em' }}>{alt.style}</strong>
                          <button className="eg-btn eg-btn-sm" onClick={() => copyText(alt.text, `alt-${i}`)}>
                            {copiedKey === `alt-${i}` ? 'Copied' : 'Use / Copy'}
                          </button>
                        </div>
                        <div>{alt.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="assistant-step-hint">Choose the languages, enter text, and translate. Use Auto-detect if you are unsure.</div>
          <div className="eg-card">
            <div className="eg-between">
              <span className="eg-label">Sinhala &amp; Multilingual Workflow</span>
              <div className="eg-row">
                <button
                  className="eg-chip"
                  onClick={() => {
                    setSourceLang('English');
                    setTargetLang('Sinhala');
                  }}
                >
                  EN ➔ සිංහල
                </button>
                <button
                  className="eg-chip"
                  onClick={() => {
                    setSourceLang('Sinhala');
                    setTargetLang('English');
                  }}
                >
                  සිංහල ➔ EN
                </button>
                <button className="eg-btn eg-btn-sm" onClick={grabSelection}>
                  Use Selection
                </button>
              </div>
            </div>

            <div className="eg-row">
              <select
                className="eg-select"
                style={{ flex: 1 }}
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value)}
              >
                <option value="Auto-detect">Auto-detect</option>
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
              <button
                className="eg-icon-btn"
                title="Swap languages"
                onClick={() => {
                  if (sourceLang !== 'Auto-detect') {
                    const prev = sourceLang;
                    setSourceLang(targetLang);
                    setTargetLang(prev);
                  }
                }}
              >
                <ArrowLeftRight size={14} />
              </button>
              <select
                className="eg-select"
                style={{ flex: 1 }}
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value)}
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <label className="eg-row" style={{ cursor: 'pointer', fontSize: '0.9em' }}>
              <input
                type="checkbox"
                checked={naturalRewrite}
                onChange={(e) => setNaturalRewrite(e.target.checked)}
                style={{ accentColor: '#3ddc97' }}
              />
              <span>Natural-sounding rewrite (rather than literal word-for-word)</span>
            </label>

            <textarea
              className="eg-textarea"
              placeholder="Paste text or a complete draft to translate..."
              value={translateInput}
              onChange={(e) => setTranslateInput(e.target.value)}
            />

            <button className="eg-btn eg-btn-primary" onClick={handleTranslate} disabled={loading}>
              <Languages size={14} />
              <span>{loading ? 'Translating...' : `Translate to ${targetLang}`}</span>
            </button>
          </div>

          {error && <div className="eg-alert">{error}</div>}

          {translateResult && (
            <div className="eg-card">
              <div className="eg-between">
                <span className="eg-label">
                  Side-by-Side ({translateResult.detectedSourceLanguage} ➔ {translateResult.targetLanguage})
                </span>
                <div className="eg-row">
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() => copyText(translateResult.naturalTranslation, 'tr-main')}
                  >
                    {copiedKey === 'tr-main' ? <Check size={11} /> : <Copy size={11} />}
                    <span>{copiedKey === 'tr-main' ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() =>
                      onRequestConfirmApply?.({ mode: 'replace', text: translateResult.naturalTranslation })
                    }
                  >
                    <Replace size={11} /> Replace
                  </button>
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={async () => {
                      await addLibraryNote({
                        title: `Translation (${translateResult.detectedSourceLanguage} ➔ ${translateResult.targetLanguage})`,
                        content: `Original:\n${translateResult.originalText}\n\nTranslation:\n${translateResult.naturalTranslation}`,
                        category: 'translation',
                        folder: 'Reading Notes',
                      });
                      onSavedToast?.('Translation saved to Library!');
                    }}
                  >
                    <BookmarkPlus size={11} /> Save
                  </button>
                </div>
              </div>

              <div className="eg-side-by-side">
                <div>
                  <span className="eg-label" style={{ display: 'block', marginBottom: 3 }}>
                    Original
                  </span>
                  <div className="eg-pane">{translateResult.originalText}</div>
                </div>
                <div>
                  <span className="eg-label" style={{ display: 'block', marginBottom: 3, color: 'var(--accent)' }}>
                    Natural Translation
                  </span>
                  <div className="eg-pane" style={{ borderColor: 'var(--accent-border)' }}>
                    {translateResult.naturalTranslation}
                  </div>
                </div>
              </div>

              {translateResult.literalTranslation && (
                <div style={{ fontSize: '0.88em', color: 'var(--text-muted)' }}>
                  <strong>Word-for-word comparison:</strong> {translateResult.literalTranslation}
                </div>
              )}

              {translateResult.difficultPhrases?.length > 0 && (
                <div>
                  <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                    Difficult Words, Idioms &amp; Phrases Explained
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {translateResult.difficultPhrases.map((dp, idx) => (
                      <div key={idx} className="eg-pane">
                        <strong style={{ color: 'var(--accent)' }}>{dp.phrase}</strong> — {dp.meaning}
                        {dp.example && (
                          <div style={{ fontSize: '0.88em', color: 'var(--text-muted)', marginTop: 2 }}>
                            Example: {dp.example}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
