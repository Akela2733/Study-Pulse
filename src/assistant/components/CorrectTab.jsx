import React, { useEffect, useState } from 'react';
import { BookmarkPlus, Check, Copy, Replace, ShieldCheck, Sparkles } from 'lucide-react';
import { addLibraryNote, getLocal, setLocal } from '../../shared/storage.js';
import { callBg, fetchPageContext } from '../bridge.js';

function computeWordDiff(orig = '', corr = '') {
  const a = orig.split(/\s+/);
  const b = corr.split(/\s+/);
  const res = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      res.push({ type: 'same', text: a[i] });
      i++;
      j++;
    } else if (i < a.length && (j >= b.length || a[i + 1] === b[j])) {
      res.push({ type: 'del', text: a[i] });
      i++;
    } else if (j < b.length && (i >= a.length || a[i] === b[j + 1])) {
      res.push({ type: 'add', text: b[j] });
      j++;
    } else {
      if (i < a.length) {
        res.push({ type: 'del', text: a[i] });
        i++;
      }
      if (j < b.length) {
        res.push({ type: 'add', text: b[j] });
        j++;
      }
    }
  }
  return res;
}

export default function CorrectTab({ pageBridge, pendingText, onClearPending, onRequestConfirmApply, onSavedToast }) {
  const [text, setText] = useState('');
  const [regionalEnglish, setRegionalEnglish] = useState('en-US');
  const [preserveMeaning, setPreserveMeaning] = useState(true);
  const [fixGrammar, setFixGrammar] = useState(true);
  const [fixSpelling, setFixSpelling] = useState(true);
  const [fixPunctuation, setFixPunctuation] = useState(true);
  const [improveSentences, setImproveSentences] = useState(true);
  const [result, setResult] = useState(null);
  const [viewVersion, setViewVersion] = useState('corrected'); // 'corrected' | 'improved' | 'diff'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getLocal(['regional_english'], { regional_english: 'en-US' }).then((r) =>
      setRegionalEnglish(r.regional_english || 'en-US')
    );
  }, []);

  useEffect(() => {
    if (pendingText) {
      setText(pendingText);
      onClearPending?.();
    }
  }, [pendingText]);

  const grabSelection = async () => {
    const ctx = await fetchPageContext(pageBridge);
    if (ctx?.selection) setText(ctx.selection);
    else setError('Select text on the webpage first or paste below.');
  };

  const handleCorrect = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_CORRECT', {
        text,
        regionalEnglish,
        preserveMeaning,
        fixGrammar,
        fixSpelling,
        fixPunctuation,
        improveSentences,
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const activeText =
    viewVersion === 'improved' ? result?.improvedVersion : result?.correctedText;

  return (
    <div className="assistant-tab correct-tab" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="assistant-step-hint">Paste text or use a page selection. Choose what to check, then review the correction.</div>
      <div className="eg-card correct-form">
        <div className="eg-between">
          <span className="eg-label">Grammar, Spelling &amp; Language Check</span>
          <button className="eg-btn eg-btn-sm" onClick={grabSelection}>
            Use Selection
          </button>
        </div>

        <div className="eg-row">
          <select
            className="eg-select"
            style={{ flex: 1 }}
            value={regionalEnglish}
            onChange={(e) => {
              setRegionalEnglish(e.target.value);
              setLocal({ regional_english: e.target.value });
            }}
          >
            <option value="en-US">American English (en-US)</option>
            <option value="en-GB">British English (en-GB)</option>
          </select>
          <label className="eg-chip" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={preserveMeaning}
              onChange={(e) => setPreserveMeaning(e.target.checked)}
              style={{ accentColor: '#3ddc97' }}
            />
            <span>Preserve my meaning</span>
          </label>
        </div>

        <div className="eg-chip-row">
          {[
            ['Grammar', fixGrammar, setFixGrammar],
            ['Spelling', fixSpelling, setFixSpelling],
            ['Punctuation', fixPunctuation, setFixPunctuation],
            ['Sentence Flow', improveSentences, setImproveSentences],
          ].map(([label, val, setter]) => (
            <label key={label} className={`eg-chip ${val ? 'active' : ''}`} style={{ cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={val}
                onChange={(e) => setter(e.target.checked)}
                style={{ accentColor: '#3ddc97' }}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <textarea
          className="eg-textarea"
          placeholder="Paste text in English or any language (auto-detected)..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />

        <button className="eg-btn eg-btn-primary" onClick={handleCorrect} disabled={loading || !text.trim()}>
          <ShieldCheck size={14} />
          <span>{loading ? 'Checking & Explaining...' : 'Check & Correct'}</span>
        </button>
      </div>

      {error && <div className="eg-alert">{error}</div>}

      {result && (
        <div className="eg-card">
          <div className="eg-between">
            <span className="eg-chip active">Detected: {result.detectedLanguage}</span>
            <div className="eg-row">
              <button
                className="eg-btn eg-btn-sm"
                onClick={() => {
                  navigator.clipboard.writeText(activeText || '');
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? <Check size={11} /> : <Copy size={11} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                className="eg-btn eg-btn-sm"
                onClick={() => onRequestConfirmApply?.({ mode: 'replace', text: activeText || '' })}
              >
                <Replace size={11} /> Replace
              </button>
              <button
                className="eg-btn eg-btn-sm"
                onClick={async () => {
                  await addLibraryNote({
                    title: `Corrected Writing (${result.detectedLanguage})`,
                    content: `Original:\n${text}\n\nCorrected:\n${result.correctedText}\n\nNotes:\n${result.overallFeedback}`,
                    category: 'correction',
                    folder: 'Writing & Grammar',
                  });
                  onSavedToast?.('Correction saved to Library!');
                }}
              >
                <BookmarkPlus size={11} /> Save
              </button>
            </div>
          </div>

          <div className="eg-subtabs">
            <button
              className={`eg-subtab ${viewVersion === 'corrected' ? 'active' : ''}`}
              onClick={() => setViewVersion('corrected')}
            >
              Corrected
            </button>
            <button
              className={`eg-subtab ${viewVersion === 'improved' ? 'active' : ''}`}
              onClick={() => setViewVersion('improved')}
            >
              <Sparkles size={11} /> Improved
            </button>
            <button
              className={`eg-subtab ${viewVersion === 'diff' ? 'active' : ''}`}
              onClick={() => setViewVersion('diff')}
            >
              Diff View
            </button>
          </div>

          {viewVersion === 'diff' ? (
            <div className="eg-pane" style={{ whiteSpace: 'normal', lineHeight: 1.7 }}>
              {computeWordDiff(text, result.correctedText).map((tok, idx) =>
                tok.type === 'same' ? (
                  <span key={idx}>{tok.text} </span>
                ) : tok.type === 'del' ? (
                  <span key={idx} className="eg-diff-del" style={{ marginRight: 4 }}>
                    {tok.text}
                  </span>
                ) : (
                  <span key={idx} className="eg-diff-add" style={{ marginRight: 4 }}>
                    {tok.text}
                  </span>
                )
              )}
            </div>
          ) : (
            <div className="eg-pane">{activeText}</div>
          )}

          {result.overallFeedback && (
            <div style={{ fontSize: '0.88em', color: 'var(--text-muted)' }}>{result.overallFeedback}</div>
          )}

          {result.changes?.length > 0 && (
            <div>
              <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                What Changed &amp; Why ({result.changes.length})
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {result.changes.map((c, idx) => (
                  <div key={idx} className="eg-pane">
                    <div className="eg-between">
                      <span className="eg-chip active">{c.category}</span>
                    </div>
                    <div style={{ marginTop: 4 }}>
                      <span className="eg-diff-del">{c.original}</span> ➔{' '}
                      <span className="eg-diff-add">{c.corrected}</span>
                    </div>
                    <div style={{ fontSize: '0.88em', color: 'var(--text-muted)', marginTop: 3 }}>
                      {c.explanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.vocabularySuggestions?.length > 0 && (
            <div>
              <span className="eg-label" style={{ display: 'block', marginBottom: 4 }}>
                Vocabulary Suggestions
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {result.vocabularySuggestions.map((v, idx) => (
                  <div key={idx} className="eg-pane">
                    <strong>{v.word}</strong> ➔{' '}
                    <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                      {(v.suggestions || []).join(', ')}
                    </span>
                    <div style={{ fontSize: '0.86em', color: 'var(--text-muted)' }}>{v.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
