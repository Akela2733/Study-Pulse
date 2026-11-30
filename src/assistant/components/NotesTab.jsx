import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  Brain,
  CheckCircle2,
  Cloud,
  Download,
  Flag,
  FolderPlus,
  Layers,
  Plus,
  RotateCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  addLibraryNote,
  getLibraryState,
  getLocal,
  pullLibraryFromCloud,
  saveLibrarySlice,
  setLocal,
  syncLibraryToCloud,
} from '../../shared/storage.js';
import { exportAsMarkdown, exportAsPdf } from '../../shared/pdfUtils.js';
import { callBg, fetchPageContext } from '../bridge.js';

export default function NotesTab({ pageBridge, initialSubTab, pendingAction, onClearPending, onSavedToast }) {
  const [subMode, setSubMode] = useState('library'); // 'library' | 'study'
  const [studySection, setStudySection] = useState('quiz'); // 'quiz' | 'flashcards' | 'revision'
  const [lib, setLib] = useState({
    notes: [],
    bookmarks: [],
    folders: ['General', 'Exam Prep', 'Reading Notes', 'Writing & Grammar'],
    flashcards: [],
    quizzes: [],
    scores: [],
    difficultTopics: [],
    revisionPlans: [],
  });
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('ALL');
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewNote, setShowNewNote] = useState(false);
  const [draftNote, setDraftNote] = useState({ title: '', content: '', subject: 'General', project: '', folder: 'General' });
  const [syncStatus, setSyncStatus] = useState('');
  const [syncEnabled, setSyncEnabled] = useState(true);

  // Study Quiz state
  const [quizSource, setQuizSource] = useState('');
  const [quizTopic, setQuizTopic] = useState('');
  const [quizDiff, setQuizDiff] = useState('medium');
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [deepWhyMap, setDeepWhyMap] = useState({});

  // Flashcards state
  const [fcIndex, setFcIndex] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  const [fcSource, setFcSource] = useState('');

  // Revision & Difficult Topics
  const [difficultInput, setDifficultInput] = useState('');
  const [examDate, setExamDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reloadLib = async () => {
    const state = await getLibraryState();
    setLib(state);
    if (state.quizzes?.length && !activeQuiz) setActiveQuiz(state.quizzes[0]);
  };

  useEffect(() => {
    reloadLib();
    getLocal(['sync_enabled'], { sync_enabled: true }).then((r) => setSyncEnabled(r.sync_enabled !== false));
  }, []);

  useEffect(() => {
    if (initialSubTab) {
      setSubMode('study');
      setStudySection(initialSubTab);
      reloadLib();
    }
  }, [initialSubTab]);

  useEffect(() => {
    if (pendingAction?.preset === 'flashcards') {
      setSubMode('study');
      setStudySection('flashcards');
      if (pendingAction.text) setFcSource(pendingAction.text);
      onClearPending?.();
    }
  }, [pendingAction]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (lib.notes || []).filter((n) => {
      if (selectedFolder !== 'ALL' && n.folder !== selectedFolder) return false;
      if (!q) return true;
      return `${n.title} ${n.content} ${n.subject} ${n.project} ${n.folder}`.toLowerCase().includes(q);
    });
  }, [lib.notes, search, selectedFolder]);

  const handleCreateNote = async () => {
    if (!draftNote.title.trim() && !draftNote.content.trim()) return;
    await addLibraryNote(draftNote);
    setDraftNote({ title: '', content: '', subject: 'General', project: '', folder: 'General' });
    setShowNewNote(false);
    await reloadLib();
    onSavedToast?.('Note added!');
  };

  const handleBookmarkPage = async () => {
    const ctx = await fetchPageContext(pageBridge);
    if (!ctx?.url) return setError('No webpage URL detected.');
    const entry = {
      id: `bm_${Date.now()}`,
      title: ctx.title || ctx.url,
      url: ctx.url,
      snippet: (ctx.selection || ctx.pageText || '').slice(0, 180),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const next = [entry, ...(lib.bookmarks || []).filter((b) => b.url !== entry.url)];
    await saveLibrarySlice('bookmarks', next);
    await reloadLib();
    onSavedToast?.('Page bookmarked!');
  };

  const handleSyncNow = async () => {
    setSyncStatus('Syncing...');
    try {
      const push = await syncLibraryToCloud();
      const pull = await pullLibraryFromCloud();
      await reloadLib();
      setSyncStatus(push.ok && pull.ok ? 'Synced across Chrome devices' : push.reason || 'Sync issue');
    } catch (err) {
      setSyncStatus(err.message);
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(lib, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `examghost-knowledge-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (file) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (Array.isArray(data.notes)) await saveLibrarySlice('notes', data.notes);
      if (Array.isArray(data.bookmarks)) await saveLibrarySlice('bookmarks', data.bookmarks);
      if (Array.isArray(data.folders)) await saveLibrarySlice('folders', data.folders);
      if (Array.isArray(data.flashcards)) await saveLibrarySlice('flashcards', data.flashcards);
      if (Array.isArray(data.difficultTopics)) await saveLibrarySlice('difficultTopics', data.difficultTopics);
      await reloadLib();
      onSavedToast?.('Backup restored!');
    } catch (err) {
      setError(`Invalid backup file: ${err.message}`);
    }
  };

  const handleGenerateQuiz = async () => {
    const source =
      quizSource.trim() ||
      (lib.notes || [])
        .slice(0, 5)
        .map((n) => `${n.title}\n${n.content}`)
        .join('\n\n');
    if (!source) return setError('Provide learning material, a topic, or save notes first.');
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_GENERATE_QUIZ', {
        sourceText: source,
        topic: quizTopic,
        difficulty: quizDiff,
        count: 5,
      });
      const quiz = { id: `quiz_${Date.now()}`, ...res, createdAt: Date.now() };
      const next = [quiz, ...(lib.quizzes || [])].slice(0, 15);
      await saveLibrarySlice('quizzes', next);
      setActiveQuiz(quiz);
      setQuizAnswers({});
      setQuizSubmitted(false);
      setDeepWhyMap({});
      await reloadLib();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz?.questions?.length) return;
    setQuizSubmitted(true);
    let correct = 0;
    activeQuiz.questions.forEach((q, idx) => {
      const userAns = quizAnswers[q.id || idx];
      if (userAns && userAns === q.correctOption) correct++;
    });
    const scoreEntry = {
      id: `score_${Date.now()}`,
      topic: activeQuiz.topic || 'Practice Quiz',
      difficulty: activeQuiz.difficulty || 'medium',
      correct,
      total: activeQuiz.questions.length,
      pct: Math.round((correct / activeQuiz.questions.length) * 100),
      createdAt: Date.now(),
    };
    const nextScores = [scoreEntry, ...(lib.scores || [])].slice(0, 40);
    await saveLibrarySlice('scores', nextScores);
    await reloadLib();
  };

  const handleAskWhy = async (q, idx) => {
    const key = q.id || idx;
    setLoading(true);
    try {
      const res = await callBg('AI_EXPLAIN_QUIZ_ANSWER', {
        question: q.question,
        options: q.options || [],
        correctAnswer: `${q.correctOption}) ${q.answerText}`,
        userAnswer: quizAnswers[key] || '(none)',
      });
      setDeepWhyMap((m) => ({ ...m, [key]: res.explanation }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    const source =
      fcSource.trim() ||
      (lib.notes || [])
        .slice(0, 5)
        .map((n) => `${n.title}\n${n.content}`)
        .join('\n\n');
    if (!source) return setError('Enter text or save notes first.');
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_GENERATE_FLASHCARDS', { sourceText: source, topic: quizTopic, count: 8 });
      const cards = (res.cards || []).map((c, i) => ({
        ...c,
        id: c.id || `fc_${Date.now()}_${i}`,
        deck: res.deckTitle || 'Study Deck',
      }));
      const next = [...cards, ...(lib.flashcards || [])];
      await saveLibrarySlice('flashcards', next);
      setFcIndex(0);
      setFcFlipped(false);
      await reloadLib();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDifficultTopic = async (topicName) => {
    const t = (topicName || difficultInput).trim();
    if (!t) return;
    const item = { id: `dt_${Date.now()}`, topic: t, createdAt: Date.now(), updatedAt: Date.now() };
    const next = [item, ...(lib.difficultTopics || [])];
    setDifficultInput('');
    await saveLibrarySlice('difficultTopics', next);
    await reloadLib();
  };

  const handleCreateRevisionPlan = async () => {
    const topics = (lib.difficultTopics || []).map((d) => d.topic);
    setLoading(true);
    setError('');
    try {
      const res = await callBg('AI_REVISION_PLAN', {
        topics: topics.length ? topics : ['Saved Study Notes'],
        examDate,
        notes: (lib.notes || [])
          .slice(0, 4)
          .map((n) => n.title)
          .join(', '),
      });
      const plan = { id: `rp_${Date.now()}`, ...res, createdAt: Date.now() };
      const next = [plan, ...(lib.revisionPlans || [])].slice(0, 10);
      await saveLibrarySlice('revisionPlans', next);
      await reloadLib();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const scheduleSpacedReminder = async (session) => {
    await callBg('SCHEDULE_REVISION_ALARM', {
      topic: session.topic,
      dayOffset: Math.max(1, session.dayOffset || 1),
    });
    onSavedToast?.(`Reminder scheduled for ${session.topic} (${session.intervalLabel})!`);
  };

  const currentCard = lib.flashcards?.[fcIndex];

  return (
    <div className="assistant-tab notes-tab" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="eg-subtabs">
        <button className={`eg-subtab ${subMode === 'library' ? 'active' : ''}`} onClick={() => setSubMode('library')}>
          <Bookmark size={12} /> Knowledge Library
        </button>
        <button className={`eg-subtab ${subMode === 'study' ? 'active' : ''}`} onClick={() => setSubMode('study')}>
          <Brain size={12} /> Study &amp; Revision
        </button>
      </div>

      {subMode === 'library' ? (
        <>
          <div className="eg-card library-controls">
            <div className="library-header">
              <div className="library-heading">
                <span className="eg-label">Your Knowledge Library</span>
                <span className="library-description">Keep useful notes and pages together. Search or choose a folder to find something.</span>
              </div>
              <button className="eg-btn eg-btn-primary library-add-note" onClick={() => setShowNewNote((v) => !v)}>
                <Plus size={13} /> {showNewNote ? 'Close note form' : 'Add a note'}
              </button>
            </div>

            <div className="library-main-actions">
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={13} style={{ position: 'absolute', left: 9, top: 10, color: 'var(--text-muted)' }} />
                <input
                  className="eg-input"
                  style={{ paddingLeft: 30 }}
                  placeholder="Search your notes..."
                  aria-label="Search saved notes"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <button className="eg-btn library-bookmark" onClick={handleBookmarkPage} title="Save the current webpage to Bookmarks">
                <Bookmark size={13} /> Save this page
              </button>
            </div>

            <div className="library-folders-section">
              <div className="library-section-title">
                <span>Browse by folder</span>
                <span>{selectedFolder === 'ALL' ? 'All notes' : selectedFolder}</span>
              </div>
              <div className="eg-chip-row library-folders">
                <button
                  className={`eg-chip ${selectedFolder === 'ALL' ? 'active' : ''}`}
                  onClick={() => setSelectedFolder('ALL')}
                >
                  All notes <span className="library-count">{lib.notes.length}</span>
                </button>
                {(lib.folders || []).map((f) => (
                  <button
                    key={f}
                    className={`eg-chip ${selectedFolder === f ? 'active' : ''}`}
                    onClick={() => setSelectedFolder(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <details className="library-secondary-tools">
              <summary><Cloud size={13} /> Sync and backup <span>Optional</span></summary>
              <div className="library-secondary-content">
                <p>Keep your library in sync or export a backup file.</p>
                <div className="eg-row library-utility-actions">
                  <label className="eg-chip library-sync-toggle" title="Auto-sync across signed-in Chrome devices">
                    <input
                      type="checkbox"
                      checked={syncEnabled}
                      onChange={(e) => {
                        setSyncEnabled(e.target.checked);
                        setLocal({ sync_enabled: e.target.checked });
                      }}
                      style={{ accentColor: '#3ddc97' }}
                    />
                    <span>Auto-sync</span>
                  </label>
                  <button className="eg-btn eg-btn-sm" onClick={handleSyncNow} title="Sync across Chrome devices">
                    <Cloud size={11} /> Sync now
                  </button>
                  <button className="eg-btn eg-btn-sm" onClick={handleExportBackup} title="Download a JSON backup">
                    <Download size={11} /> Export
                  </button>
                  <label className="eg-btn eg-btn-sm library-restore" title="Restore from a JSON backup">
                    <Upload size={11} /> Restore
                    <input
                      type="file"
                      accept=".json"
                      style={{ display: 'none' }}
                      onChange={(e) => handleImportBackup(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            </details>

            <details className="library-secondary-tools">
              <summary><FolderPlus size={13} /> Create a folder <span>Optional</span></summary>
              <div className="library-secondary-content">
                <p>Use folders to group notes by course, subject, or project.</p>
                <div className="eg-row library-folder-create">
                  <input
                    className="eg-input"
                    placeholder="Folder name"
                    aria-label="New folder name"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                  />
                  <button
                    className="eg-btn eg-btn-sm"
                    onClick={async () => {
                      if (!newFolderName.trim()) return;
                      const next = Array.from(new Set([...(lib.folders || []), newFolderName.trim()]));
                      setNewFolderName('');
                      await saveLibrarySlice('folders', next);
                      await reloadLib();
                    }}
                  >
                    <FolderPlus size={12} /> Add folder
                  </button>
                </div>
              </div>
            </details>
            {syncStatus && <div className="library-sync-status">{syncStatus}</div>}
          </div>

          {showNewNote && (
            <div className="eg-card library-note-form">
              <div className="library-form-heading">
                <span className="eg-label">New note</span>
                <span>Give it a title, then add the details you want to remember.</span>
              </div>
              <input
                className="eg-input"
                placeholder="Note title"
                aria-label="Note title"
                value={draftNote.title}
                onChange={(e) => setDraftNote((d) => ({ ...d, title: e.target.value }))}
              />
              <div className="eg-row">
                <input
                  className="eg-input"
                  style={{ flex: 1 }}
                  placeholder="Subject (optional)"
                  aria-label="Note subject"
                  value={draftNote.subject}
                  onChange={(e) => setDraftNote((d) => ({ ...d, subject: e.target.value }))}
                />
                <select
                  className="eg-select"
                  style={{ flex: 1 }}
                  value={draftNote.folder}
                  onChange={(e) => setDraftNote((d) => ({ ...d, folder: e.target.value }))}
                >
                  {(lib.folders || []).map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                className="eg-textarea"
                placeholder="Write your note..."
                aria-label="Note content"
                value={draftNote.content}
                onChange={(e) => setDraftNote((d) => ({ ...d, content: e.target.value }))}
              />
              <button className="eg-btn eg-btn-primary" onClick={handleCreateNote}>
                <CheckCircle2 size={13} /> Save note
              </button>
            </div>
          )}

          {lib.bookmarks?.length > 0 && (
            <div className="eg-card">
              <span className="eg-label">Bookmarked Webpages ({lib.bookmarks.length})</span>
              {lib.bookmarks.slice(0, 6).map((b) => (
                <div key={b.id} className="eg-between" style={{ padding: '4px 6px', background: 'var(--bg-inset)', borderRadius: 7 }}>
                  <a
                    href={b.url}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--accent)', fontSize: '0.88em', textDecoration: 'none', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                  >
                    {b.title}
                  </a>
                  <button
                    className="eg-icon-btn"
                    style={{ width: 22, height: 22 }}
                    onClick={async () => {
                      await saveLibrarySlice(
                        'bookmarks',
                        lib.bookmarks.filter((x) => x.id !== b.id)
                      );
                      reloadLib();
                    }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {filteredNotes.length === 0 ? (
            <div className="eg-card library-empty-state">
              <strong>{search || selectedFolder !== 'ALL' ? 'No matching notes' : 'Your library is ready'}</strong>
              <span>{search || selectedFolder !== 'ALL' ? 'Try another search or folder.' : 'Save a useful response or create a note to keep it here.'}</span>
              {!search && selectedFolder === 'ALL' && (
                <button className="eg-btn eg-btn-primary eg-btn-sm" onClick={() => setShowNewNote(true)}>
                  <Plus size={12} /> Create your first note
                </button>
              )}
            </div>
          ) : (
            filteredNotes.map((n) => (
              <div key={n.id} className="eg-card">
                <div className="eg-between">
                  <strong style={{ color: 'var(--text)' }}>{n.title}</strong>
                  <div className="eg-row">
                    <span className="eg-chip active">{n.folder}</span>
                    <button
                      className="eg-btn eg-btn-sm"
                      onClick={() => exportAsMarkdown(n.title, n.content)}
                      title="Export Markdown"
                    >
                      .MD
                    </button>
                    <button
                      className="eg-btn eg-btn-sm"
                      onClick={() => exportAsPdf(n.title, n.content)}
                      title="Export PDF"
                    >
                      .PDF
                    </button>
                    <button
                      className="eg-icon-btn"
                      style={{ width: 24, height: 24 }}
                      onClick={async () => {
                        await saveLibrarySlice(
                          'notes',
                          lib.notes.filter((x) => x.id !== n.id)
                        );
                        reloadLib();
                      }}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
                <div className="eg-pane" style={{ maxHeight: 140, overflowY: 'auto' }}>
                  {n.content}
                </div>
              </div>
            ))
          )}
        </>
      ) : (
        <>
          <div className="eg-chip-row">
            <button className={`eg-chip ${studySection === 'quiz' ? 'active' : ''}`} onClick={() => setStudySection('quiz')}>
              Practice Quiz
            </button>
            <button
              className={`eg-chip ${studySection === 'flashcards' ? 'active' : ''}`}
              onClick={() => setStudySection('flashcards')}
            >
              <Layers size={11} /> Flashcards ({lib.flashcards?.length || 0})
            </button>
            <button
              className={`eg-chip ${studySection === 'revision' ? 'active' : ''}`}
              onClick={() => setStudySection('revision')}
            >
              <Bell size={11} /> Progress &amp; Revision
            </button>
          </div>

          {error && <div className="eg-alert">{error}</div>}

          {studySection === 'quiz' && (
            <>
              <div className="eg-card">
                <span className="eg-label">Generate Practice Quiz</span>
                <div className="eg-row">
                  <input
                    className="eg-input"
                    style={{ flex: 2 }}
                    placeholder="Topic (optional)..."
                    value={quizTopic}
                    onChange={(e) => setQuizTopic(e.target.value)}
                  />
                  <select
                    className="eg-select"
                    style={{ flex: 1 }}
                    value={quizDiff}
                    onChange={(e) => setQuizDiff(e.target.value)}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                <textarea
                  className="eg-textarea"
                  style={{ minHeight: 58 }}
                  placeholder="Paste notes/learning material (or leave empty to use saved Knowledge Library notes)..."
                  value={quizSource}
                  onChange={(e) => setQuizSource(e.target.value)}
                />
                <button className="eg-btn eg-btn-primary" onClick={handleGenerateQuiz} disabled={loading}>
                  <Sparkles size={13} /> {loading ? 'Generating Quiz...' : `Generate ${quizDiff.toUpperCase()} Quiz`}
                </button>
              </div>

              {activeQuiz && (
                <div className="eg-card">
                  <div className="eg-between">
                    <strong style={{ color: 'var(--accent)' }}>
                      {activeQuiz.topic} ({activeQuiz.difficulty?.toUpperCase()})
                    </strong>
                    <button
                      className="eg-btn eg-btn-sm"
                      onClick={() => handleAddDifficultTopic(activeQuiz.topic)}
                      title="Save topic to Difficult Topics"
                    >
                      <Flag size={11} /> Save Topic
                    </button>
                  </div>

                  {activeQuiz.questions?.map((q, idx) => {
                    const key = q.id || idx;
                    const userAns = quizAnswers[key];
                    const isRight = quizSubmitted && userAns === q.correctOption;
                    return (
                      <div key={key} className="eg-pane" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <strong>
                          Q{idx + 1}. {q.question}
                        </strong>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {q.options?.map((o) => {
                            const selected = userAns === o.label;
                            const showCorrect = quizSubmitted && o.label === q.correctOption;
                            return (
                              <button
                                key={o.label}
                                className="eg-btn"
                                style={{
                                  justifyContent: 'flex-start',
                                  textAlign: 'left',
                                  borderColor: showCorrect
                                    ? 'var(--accent)'
                                    : selected
                                    ? quizSubmitted && !isRight
                                      ? 'var(--danger)'
                                      : 'var(--accent)'
                                    : 'var(--border)',
                                  background: showCorrect ? 'var(--accent-bg)' : undefined,
                                }}
                                onClick={() => !quizSubmitted && setQuizAnswers((p) => ({ ...p, [key]: o.label }))}
                              >
                                <strong>{o.label})</strong> {o.text}
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <div style={{ fontSize: '0.88em', marginTop: 4 }}>
                            <span style={{ color: isRight ? 'var(--accent)' : 'var(--danger)', fontWeight: 700 }}>
                              {isRight ? '✓ Correct!' : `✗ Incorrect — Correct answer is ${q.correctOption}) ${q.answerText}`}
                            </span>
                            <div style={{ color: 'var(--text-muted)', marginTop: 3 }}>{q.explanation}</div>
                            <button
                              className="eg-btn eg-btn-sm"
                              style={{ marginTop: 4 }}
                              onClick={() => handleAskWhy(q, idx)}
                            >
                              Explain Why Right/Wrong Deeper
                            </button>
                            {deepWhyMap[key] && (
                              <div className="eg-card" style={{ marginTop: 5 }}>
                                {deepWhyMap[key]}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {!quizSubmitted ? (
                    <button className="eg-btn eg-btn-primary" onClick={handleSubmitQuiz}>
                      <CheckCircle2 size={13} /> Submit &amp; Grade Quiz
                    </button>
                  ) : (
                    <button
                      className="eg-btn"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                    >
                      Retake Quiz
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {studySection === 'flashcards' && (
            <>
              <div className="eg-card">
                <span className="eg-label">Create Flashcards from Notes or Selected Text</span>
                <textarea
                  className="eg-textarea"
                  style={{ minHeight: 56 }}
                  placeholder="Paste text (or leave empty to use saved Knowledge Library notes)..."
                  value={fcSource}
                  onChange={(e) => setFcSource(e.target.value)}
                />
                <button className="eg-btn eg-btn-primary" onClick={handleGenerateFlashcards} disabled={loading}>
                  <Layers size={13} /> {loading ? 'Creating Deck...' : 'Generate Flashcards'}
                </button>
              </div>

              {currentCard ? (
                <div className="eg-card">
                  <div className="eg-between">
                    <span className="eg-chip active">{currentCard.topic || currentCard.deck}</span>
                    <span style={{ fontSize: '0.85em', color: 'var(--text-muted)' }}>
                      Card {fcIndex + 1} / {lib.flashcards.length}
                    </span>
                  </div>
                  <div className="eg-flashcard" onClick={() => setFcFlipped((f) => !f)}>
                    <span className="eg-label">{fcFlipped ? 'Answer' : 'Prompt (Click to flip)'}</span>
                    <div style={{ fontSize: '1.05em', fontWeight: 600 }}>
                      {fcFlipped ? currentCard.back : currentCard.front}
                    </div>
                    {!fcFlipped && currentCard.hint && (
                      <div style={{ fontSize: '0.85em', color: 'var(--text-muted)' }}>Hint: {currentCard.hint}</div>
                    )}
                  </div>
                  <div className="eg-between">
                    <button
                      className="eg-btn eg-btn-sm"
                      onClick={() => {
                        setFcFlipped(false);
                        setFcIndex((i) => (i - 1 + lib.flashcards.length) % lib.flashcards.length);
                      }}
                    >
                      Prev
                    </button>
                    <button className="eg-btn eg-btn-sm" onClick={() => setFcFlipped((f) => !f)}>
                      <RotateCw size={11} /> Flip
                    </button>
                    <button
                      className="eg-btn eg-btn-sm"
                      onClick={() => handleAddDifficultTopic(currentCard.topic || currentCard.front.slice(0, 40))}
                    >
                      <Flag size={11} /> Mark Difficult
                    </button>
                    <button
                      className="eg-btn eg-btn-sm"
                      onClick={() => {
                        setFcFlipped(false);
                        setFcIndex((i) => (i + 1) % lib.flashcards.length);
                      }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              ) : (
                <div className="eg-card" style={{ color: 'var(--text-muted)' }}>
                  No flashcards yet. Generate flashcards above or from Summarise → PDF/Page!
                </div>
              )}
            </>
          )}

          {studySection === 'revision' && (
            <>
              <div className="eg-card">
                <span className="eg-label">Practice Scores &amp; Topic Progress</span>
                {lib.scores?.length ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    {lib.scores.slice(0, 8).map((s) => (
                      <div key={s.id} className="eg-between" style={{ padding: '5px 8px', background: 'var(--bg-inset)', borderRadius: 7 }}>
                        <span>
                          <strong>{s.topic}</strong> ({s.difficulty})
                        </span>
                        <span style={{ color: s.pct >= 70 ? 'var(--accent)' : 'var(--amber)', fontWeight: 700 }}>
                          {s.correct}/{s.total} ({s.pct}%)
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>Complete a practice quiz to track topic progress.</span>
                )}
              </div>

              <div className="eg-card">
                <span className="eg-label">Difficult Topics Saved for Revision</span>
                <div className="eg-row">
                  <input
                    className="eg-input"
                    style={{ flex: 1 }}
                    placeholder="Add difficult topic..."
                    value={difficultInput}
                    onChange={(e) => setDifficultInput(e.target.value)}
                  />
                  <button className="eg-btn eg-btn-sm" onClick={() => handleAddDifficultTopic()}>
                    Add
                  </button>
                </div>
                <div className="eg-chip-row">
                  {(lib.difficultTopics || []).map((d) => (
                    <span key={d.id} className="eg-chip active" style={{ gap: 6 }}>
                      <span>{d.topic}</span>
                      <Trash2
                        size={11}
                        style={{ cursor: 'pointer' }}
                        onClick={async () => {
                          await saveLibrarySlice(
                            'difficultTopics',
                            lib.difficultTopics.filter((x) => x.id !== d.id)
                          );
                          reloadLib();
                        }}
                      />
                    </span>
                  ))}
                </div>
              </div>

              <div className="eg-card">
                <span className="eg-label">Revision Plan &amp; Spaced-Repetition Reminders</span>
                <div className="eg-row">
                  <input
                    type="date"
                    className="eg-input"
                    style={{ flex: 1 }}
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                  />
                  <button className="eg-btn eg-btn-primary" onClick={handleCreateRevisionPlan} disabled={loading}>
                    {loading ? 'Planning...' : 'Generate Revision Plan'}
                  </button>
                </div>

                {lib.revisionPlans?.[0] && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                    <strong style={{ color: 'var(--accent)' }}>{lib.revisionPlans[0].planTitle}</strong>
                    <div style={{ fontSize: '0.88em', color: 'var(--text-muted)' }}>{lib.revisionPlans[0].summary}</div>
                    {lib.revisionPlans[0].sessions?.map((sess, i) => (
                      <div key={i} className="eg-pane">
                        <div className="eg-between">
                          <strong>
                            {sess.intervalLabel}: {sess.topic}
                          </strong>
                          <button className="eg-btn eg-btn-sm" onClick={() => scheduleSpacedReminder(sess)}>
                            <Bell size={11} /> Remind
                          </button>
                        </div>
                        <div style={{ fontSize: '0.88em', color: 'var(--text-muted)', marginTop: 2 }}>
                          {sess.activity} ({sess.durationMinutes} min)
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
