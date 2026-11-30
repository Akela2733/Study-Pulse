import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Crop,
  Download,
  FileDiff,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  ScanText,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  exportAsMarkdown,
  exportAsPdf,
  extractTextFromFile,
  fetchAndExtractPdfUrl,
} from '../../shared/pdfUtils.js';
import { addLibraryNote, getLibraryState, saveLibrarySlice } from '../../shared/storage.js';
import { callBg, fetchPageContext, triggerSnipForAssistant } from '../bridge.js';

export default function SummariseTab({
  pageBridge,
  pendingText,
  onClearPending,
  onSetActiveDocContext,
  onOpenNotesStudy,
  onSavedToast,
}) {
  const [subMode, setSubMode] = useState('page'); // 'page' | 'pdf' | 'visual'
  const [inputText, setInputText] = useState('');
  const [sourceTitle, setSourceTitle] = useState('');
  const [summaryRes, setSummaryRes] = useState(null);

  // PDF & Document Assistant + Compare Docs
  const [docA, setDocA] = useState(null); // { name, text, pageCount }
  const [docB, setDocB] = useState(null);
  const [docQuestion, setDocQuestion] = useState('');
  const [docAnswer, setDocAnswer] = useState('');
  const [compareRes, setCompareRes] = useState(null);

  // Visual & Screenshot Understanding + Cropper
  const [rawImage, setRawImage] = useState(null);
  const [croppedImage, setCroppedImage] = useState(null);
  const [isCropping, setIsCropping] = useState(false);
  const [cropRect, setCropRect] = useState(null);
  const [visualMode, setVisualMode] = useState('explain'); // 'explain' | 'ocr' | 'notes'
  const [visualQuestion, setVisualQuestion] = useState('');
  const [visualRes, setVisualRes] = useState(null);
  const imgRef = useRef(null);
  const cropStartRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (pendingText) {
      setInputText(pendingText);
      onClearPending?.();
    }
  }, [pendingText]);

  const handleSummarisePage = async (useSelection = false) => {
    setLoading(true);
    setError('');
    try {
      const ctx = await fetchPageContext(pageBridge);
      const target = useSelection ? ctx.selection : inputText.trim() || ctx.selection || ctx.pageText;
      if (!target) throw new Error('No page or selected text found.');
      setSourceTitle(ctx.title || 'Webpage Summary');
      const res = await callBg('AI_SUMMARISE', {
        text: target,
        title: ctx.title || '',
        mode: 'summarise',
      });
      setSummaryRes(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadDoc = async (file, which = 'A') => {
    if (!file) return;
    setLoading(true);
    setError('');
    try {
      const parsed = await extractTextFromFile(file);
      if (which === 'A') {
        setDocA(parsed);
        setSourceTitle(parsed.name);
        onSetActiveDocContext?.(parsed);
      } else {
        setDocB(parsed);
      }
    } catch (err) {
      setError(`Failed to read ${file.name}: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReadOpenPdfTab = async () => {
    setLoading(true);
    setError('');
    try {
      const ctx = await fetchPageContext(pageBridge);
      if (!ctx?.url) throw new Error('No active tab URL detected.');
      if (/\.pdf(\?|$|#)/i.test(ctx.url)) {
        const parsed = await fetchAndExtractPdfUrl(ctx.url);
        setDocA(parsed);
        setSourceTitle(parsed.name);
        onSetActiveDocContext?.(parsed);
      } else {
        // Fallback to page text if not a direct .pdf URL
        const parsed = { name: ctx.title || 'Open Document', type: 'web', pageCount: 1, text: ctx.pageText };
        setDocA(parsed);
        setSourceTitle(parsed.name);
        onSetActiveDocContext?.(parsed);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSummariseDocA = async () => {
    if (!docA?.text) return;
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_SUMMARISE', {
        text: docA.text,
        title: docA.name,
        mode: 'pdf_study_notes',
      });
      setSummaryRes(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAskDocA = async () => {
    if (!docA?.text || !docQuestion.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_CHAT', {
        messages: [{ role: 'user', text: docQuestion.trim() }],
        pageContext: { title: docA.name, documentText: docA.text },
      });
      setDocAnswer(res.reply);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompareDocs = async () => {
    if (!docA?.text || !docB?.text) {
      setError('Upload both Document A and Document B to compare.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_COMPARE_DOCS', {
        docATitle: docA.name,
        docAText: docA.text,
        docBTitle: docB.name,
        docBText: docB.text,
      });
      setCompareRes(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConvertToStudy = async (kind, textSource, titleHint) => {
    if (!textSource) return;
    setLoading(true);
    setError('');
    try {
      if (kind === 'flashcards') {
        const res = await callBg('AI_GENERATE_FLASHCARDS', { sourceText: textSource, topic: titleHint, count: 8 });
        const st = await getLibraryState();
        const cards = (res.cards || []).map((c, i) => ({ ...c, id: c.id || `fc_${Date.now()}_${i}`, deck: res.deckTitle || titleHint }));
        await saveLibrarySlice('flashcards', [...cards, ...(st.flashcards || [])]);
        onSavedToast?.(`Created ${cards.length} flashcards in Notes → Study!`);
        onOpenNotesStudy?.('flashcards');
      } else {
        const res = await callBg('AI_GENERATE_QUIZ', { sourceText: textSource, topic: titleHint, difficulty: 'medium', count: 5 });
        const st = await getLibraryState();
        const quiz = { id: `quiz_${Date.now()}`, ...res, createdAt: Date.now() };
        await saveLibrarySlice('quizzes', [quiz, ...(st.quizzes || [])]);
        onSavedToast?.(`Created practice quiz in Notes → Study!`);
        onOpenNotesStudy?.('quiz');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Visual Upload & Cropper
  const handleImageFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawImage(reader.result);
      setCroppedImage(reader.result);
      setCropRect(null);
      setIsCropping(false);
      setVisualRes(null);
    };
    reader.readAsDataURL(file);
  };

  const applyCrop = () => {
    if (!rawImage || !cropRect || !imgRef.current || cropRect.w < 12 || cropRect.h < 12) {
      setIsCropping(false);
      return;
    }
    const imgEl = imgRef.current;
    const scaleX = imgEl.naturalWidth / imgEl.clientWidth;
    const scaleY = imgEl.naturalHeight / imgEl.clientHeight;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(cropRect.w * scaleX);
    canvas.height = Math.round(cropRect.h * scaleY);
    canvas
      .getContext('2d')
      .drawImage(
        imgEl,
        Math.round(cropRect.x * scaleX),
        Math.round(cropRect.y * scaleY),
        canvas.width,
        canvas.height,
        0,
        0,
        canvas.width,
        canvas.height
      );
    setCroppedImage(canvas.toDataURL('image/png'));
    setIsCropping(false);
    setCropRect(null);
  };

  const handleAnalyseVisual = async () => {
    const img = croppedImage || rawImage;
    if (!img) return;
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_ANALYSE_IMAGE', {
        imageData: img,
        mode: visualMode,
        question: visualQuestion,
      });
      setVisualRes(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="assistant-tab summarise-tab" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="eg-subtabs">
        <button className={`eg-subtab ${subMode === 'page' ? 'active' : ''}`} onClick={() => setSubMode('page')}>
          <Globe size={12} /> Page / Text
        </button>
        <button className={`eg-subtab ${subMode === 'pdf' ? 'active' : ''}`} onClick={() => setSubMode('pdf')}>
          <FileText size={12} /> PDF &amp; Docs
        </button>
        <button className={`eg-subtab ${subMode === 'visual' ? 'active' : ''}`} onClick={() => setSubMode('visual')}>
          <ImageIcon size={12} /> Visual &amp; OCR
        </button>
      </div>

      {subMode === 'page' && (
        <div className="eg-card summarise-form">
          <span className="eg-label">Summarise Webpage or Selected Section</span>
          <p className="assistant-step-hint">Leave the box empty to summarise this page, or paste a section to focus on specific content.</p>
          <textarea
            className="eg-textarea"
            placeholder="Optional: paste a section to summarise, or leave empty to summarise the active webpage..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
          />
          <div className="eg-row">
            <button className="eg-btn eg-btn-primary" style={{ flex: 1 }} onClick={() => handleSummarisePage(false)} disabled={loading}>
              <Sparkles size={13} /> {loading ? 'Analysing...' : 'Summarise & Extract Notes'}
            </button>
            <button className="eg-btn" onClick={() => handleSummarisePage(true)} disabled={loading}>
              Selection Only
            </button>
          </div>
        </div>
      )}

      {subMode === 'pdf' && (
        <>
          <div className="eg-card document-form">
            <div className="eg-between">
              <span className="eg-label">PDF &amp; Document Assistant</span>
              <button className="eg-btn eg-btn-sm" onClick={handleReadOpenPdfTab} disabled={loading}>
                Read Open PDF Tab
              </button>
            </div>
            <p className="assistant-step-hint">Upload a document or read the PDF already open in your browser. Add a second file only to compare.</p>
            <div className="eg-row">
              <label className="eg-btn" style={{ flex: 1, cursor: 'pointer' }}>
                <Upload size={13} />
                <span>{docA ? `Doc A: ${docA.name} (${docA.pageCount}p)` : 'Upload Doc A (PDF/TXT/MD)'}</span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.csv"
                  style={{ display: 'none' }}
                  onChange={(e) => handleUploadDoc(e.target.files?.[0], 'A')}
                />
              </label>
              <label className="eg-btn" style={{ flex: 1, cursor: 'pointer' }}>
                <FileDiff size={13} />
                <span>{docB ? `Doc B: ${docB.name}` : 'Upload Doc B (Compare)'}</span>
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.csv"
                  style={{ display: 'none' }}
                  onChange={(e) => handleUploadDoc(e.target.files?.[0], 'B')}
                />
              </label>
            </div>

            {docA && (
              <>
                <div className="eg-row">
                  <button className="eg-btn eg-btn-primary eg-btn-sm" onClick={handleSummariseDocA} disabled={loading}>
                    Summarise &amp; Extract
                  </button>
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() => handleConvertToStudy('flashcards', docA.text, docA.name)}
                    disabled={loading}
                  >
                    <Layers size={11} /> To Flashcards
                  </button>
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() => handleConvertToStudy('quiz', docA.text, docA.name)}
                    disabled={loading}
                  >
                    To Quiz
                  </button>
                  {docB && (
                    <button className="eg-btn eg-btn-sm" onClick={handleCompareDocs} disabled={loading}>
                      <FileDiff size={11} /> Compare A vs B
                    </button>
                  )}
                </div>

                <div className="eg-row">
                  <input
                    className="eg-input"
                    style={{ flex: 1 }}
                    placeholder={`Ask a question about ${docA.name}...`}
                    value={docQuestion}
                    onChange={(e) => setDocQuestion(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAskDocA()}
                  />
                  <button className="eg-btn eg-btn-primary eg-btn-sm" onClick={handleAskDocA} disabled={loading}>
                    Ask
                  </button>
                </div>
                {docAnswer && <div className="eg-pane">{docAnswer}</div>}
              </>
            )}
          </div>

          {compareRes && (
            <div className="eg-card">
              <div className="eg-between">
                <span className="eg-label">Document Comparison</span>
                <div className="eg-row">
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() => exportAsMarkdown('Document Comparison', compareRes.markdownReport)}
                  >
                    <Download size={11} /> .MD
                  </button>
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={() => exportAsPdf('Document Comparison', compareRes.markdownReport)}
                  >
                    <Download size={11} /> .PDF
                  </button>
                </div>
              </div>
              <div className="eg-pane">{compareRes.overview}</div>
              {compareRes.keyDifferences?.map((d, i) => (
                <div key={i} className="eg-pane">
                  <strong style={{ color: 'var(--accent)' }}>{d.topic}</strong>
                  <div style={{ marginTop: 3 }}>
                    <strong>A:</strong> {d.docA}
                  </div>
                  <div>
                    <strong>B:</strong> {d.docB}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {subMode === 'visual' && (
        <div
          className="eg-card visual-form"
          onPaste={(e) => {
            const file = e.clipboardData?.files?.[0];
            if (file && file.type.startsWith('image/')) handleImageFile(file);
          }}
        >
          <span className="eg-label">Upload, Crop &amp; Understand Visuals (OCR / Charts / Diagrams)</span>
          <p className="assistant-step-hint">Upload an image or snip part of the page, then choose what you want to learn from it.</p>
          <div className="eg-row">
            <label className="eg-btn" style={{ flex: 1, cursor: 'pointer' }}>
              <Upload size={13} /> Upload Image
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleImageFile(e.target.files?.[0])}
              />
            </label>
            <button
              className="eg-btn"
              style={{ flex: 1 }}
              onClick={async () => {
                const snipped = await triggerSnipForAssistant(pageBridge);
                if (snipped) {
                  setRawImage(snipped);
                  setCroppedImage(snipped);
                  setVisualRes(null);
                }
              }}
            >
              <Crop size={13} /> Snip Webpage
            </button>
          </div>

          {rawImage && (
            <>
              <div className="eg-between">
                <button
                  className={`eg-btn eg-btn-sm ${isCropping ? 'eg-btn-primary' : ''}`}
                  onClick={() => {
                    if (isCropping) applyCrop();
                    else {
                      setIsCropping(true);
                      setCropRect(null);
                    }
                  }}
                >
                  <Crop size={11} /> {isCropping ? 'Apply Crop' : 'Crop Image'}
                </button>
                {isCropping && (
                  <button className="eg-btn eg-btn-sm" onClick={() => setIsCropping(false)}>
                    Cancel Crop
                  </button>
                )}
                {!isCropping && croppedImage !== rawImage && (
                  <button className="eg-btn eg-btn-sm" onClick={() => setCroppedImage(rawImage)}>
                    Reset Crop
                  </button>
                )}
              </div>

              <div
                className="eg-crop-canvas-wrap"
                onMouseDown={(e) => {
                  if (!isCropping || !imgRef.current) return;
                  const r = imgRef.current.getBoundingClientRect();
                  cropStartRef.current = { x: e.clientX - r.left, y: e.clientY - r.top };
                }}
                onMouseMove={(e) => {
                  if (!isCropping || !cropStartRef.current || !imgRef.current) return;
                  const r = imgRef.current.getBoundingClientRect();
                  const cx = Math.min(Math.max(0, e.clientX - r.left), r.width);
                  const cy = Math.min(Math.max(0, e.clientY - r.top), r.height);
                  setCropRect({
                    x: Math.min(cropStartRef.current.x, cx),
                    y: Math.min(cropStartRef.current.y, cy),
                    w: Math.abs(cx - cropStartRef.current.x),
                    h: Math.abs(cy - cropStartRef.current.y),
                  });
                }}
                onMouseUp={() => {
                  cropStartRef.current = null;
                }}
              >
                <img
                  ref={imgRef}
                  src={isCropping ? rawImage : croppedImage || rawImage}
                  alt="Visual preview"
                  style={{ width: '100%', maxHeight: 220, objectFit: 'contain', display: 'block' }}
                  draggable={false}
                />
                {isCropping && cropRect && (
                  <div
                    className="eg-crop-rect"
                    style={{ left: cropRect.x, top: cropRect.y, width: cropRect.w, height: cropRect.h }}
                  />
                )}
              </div>

              <div className="eg-chip-row">
                {[
                  ['explain', 'Explain Diagram / Chart'],
                  ['ocr', 'Extract Text (OCR)'],
                  ['notes', 'Create Study Notes'],
                ].map(([id, lbl]) => (
                  <button
                    key={id}
                    className={`eg-chip ${visualMode === id ? 'active' : ''}`}
                    onClick={() => setVisualMode(id)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <input
                className="eg-input"
                placeholder="Optional question about this chart, table, or diagram..."
                value={visualQuestion}
                onChange={(e) => setVisualQuestion(e.target.value)}
              />

              <button className="eg-btn eg-btn-primary" onClick={handleAnalyseVisual} disabled={loading}>
                <ScanText size={13} /> {loading ? 'Analyzing Image...' : 'Analyse Visual Content'}
              </button>
            </>
          )}
        </div>
      )}

      {error && <div className="eg-alert">{error}</div>}

      {visualRes && subMode === 'visual' && (
        <div className="eg-card">
          <div className="eg-between">
            <strong style={{ color: 'var(--accent)' }}>{visualRes.title}</strong>
            <div className="eg-row">
              <button
                className="eg-btn eg-btn-sm"
                onClick={async () => {
                  await addLibraryNote({
                    title: visualRes.title || 'Visual Note',
                    content: visualRes.studyNotesMarkdown || visualRes.plainLanguageExplanation,
                    category: 'visual',
                    folder: 'Reading Notes',
                  });
                  onSavedToast?.('Visual notes saved to Library!');
                }}
              >
                <BookmarkPlus size={11} /> Save
              </button>
              <button
                className="eg-btn eg-btn-sm"
                onClick={() => exportAsMarkdown(visualRes.title, visualRes.studyNotesMarkdown)}
              >
                <Download size={11} /> .MD
              </button>
            </div>
          </div>
          <span className="eg-label">Plain-Language Explanation</span>
          <div className="eg-pane">{visualRes.plainLanguageExplanation}</div>
          {visualRes.extractedText && (
            <>
              <span className="eg-label">Extracted Text (OCR)</span>
              <div className="eg-pane">{visualRes.extractedText}</div>
            </>
          )}
          {visualRes.chartOrDiagramBreakdown?.length > 0 && (
            <>
              <span className="eg-label">Visual Breakdown</span>
              <ul style={{ paddingLeft: 18, fontSize: '0.9em', lineHeight: 1.5 }}>
                {visualRes.chartOrDiagramBreakdown.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {summaryRes && subMode !== 'visual' && (
        <div className="eg-card">
          <div className="eg-between">
            <strong style={{ color: 'var(--accent)' }}>{summaryRes.title || sourceTitle}</strong>
            <div className="eg-row">
              <button
                className="eg-btn eg-btn-sm"
                onClick={async () => {
                  await addLibraryNote({
                    title: summaryRes.title || sourceTitle || 'Study Notes',
                    content: summaryRes.studyNotesMarkdown || summaryRes.summary,
                    category: 'note',
                    folder: 'Reading Notes',
                  });
                  onSavedToast?.('Study notes saved!');
                }}
              >
                <BookmarkPlus size={11} /> Save
              </button>
              <button
                className="eg-btn eg-btn-sm"
                onClick={() => exportAsMarkdown(summaryRes.title, summaryRes.studyNotesMarkdown)}
              >
                <Download size={11} /> .MD
              </button>
              <button
                className="eg-btn eg-btn-sm"
                onClick={() => exportAsPdf(summaryRes.title, summaryRes.studyNotesMarkdown)}
              >
                <Download size={11} /> .PDF
              </button>
            </div>
          </div>

          <span className="eg-label">Summary</span>
          <div className="eg-pane">{summaryRes.summary}</div>

          {summaryRes.headings?.length > 0 && (
            <div>
              <span className="eg-label">Headings &amp; Structure</span>
              <div className="eg-chip-row" style={{ marginTop: 4 }}>
                {summaryRes.headings.map((h, i) => (
                  <span key={i} className="eg-chip">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          )}

          {summaryRes.keyPoints?.length > 0 && (
            <div>
              <span className="eg-label">Key Points</span>
              <ul style={{ paddingLeft: 18, fontSize: '0.9em', lineHeight: 1.5, marginTop: 4 }}>
                {summaryRes.keyPoints.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
            </div>
          )}

          {summaryRes.definitions?.length > 0 && (
            <div>
              <span className="eg-label">Definitions &amp; Important Terms</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                {summaryRes.definitions.map((d, i) => (
                  <div key={i} className="eg-pane">
                    <strong style={{ color: 'var(--accent)' }}>{d.term}:</strong> {d.definition}
                  </div>
                ))}
              </div>
            </div>
          )}

          {summaryRes.actionItems?.length > 0 && (
            <div>
              <span className="eg-label">Action Items</span>
              <ul style={{ paddingLeft: 18, fontSize: '0.9em', lineHeight: 1.5, marginTop: 4 }}>
                {summaryRes.actionItems.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="eg-row">
            <button
              className="eg-btn eg-btn-sm"
              onClick={() => handleConvertToStudy('flashcards', summaryRes.studyNotesMarkdown, summaryRes.title)}
            >
              <Layers size={11} /> Turn into Flashcards
            </button>
            <button
              className="eg-btn eg-btn-sm"
              onClick={() => handleConvertToStudy('quiz', summaryRes.studyNotesMarkdown, summaryRes.title)}
            >
              Turn into Practice Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
