import { DEFAULT_SAVED_PROMPTS, DEFAULT_SETTINGS } from './constants.js';

export function hasChromeStorage() {
  return typeof chrome !== 'undefined' && !!chrome?.storage?.local;
}

export async function getLocal(keys, fallback = {}) {
  if (!hasChromeStorage()) return { ...fallback };
  try {
    const res = await chrome.storage.local.get(keys);
    return { ...fallback, ...res };
  } catch {
    return { ...fallback };
  }
}

export async function setLocal(values) {
  if (!hasChromeStorage()) return;
  try {
    await chrome.storage.local.set(values);
  } catch (err) {
    console.warn('[Storage] setLocal error:', err);
  }
}

export async function getSettings() {
  return getLocal(Object.keys(DEFAULT_SETTINGS), DEFAULT_SETTINGS);
}

let usageUpdateQueue = Promise.resolve();

export function recordUsage(count = 1) {
  const update = usageUpdateQueue.then(async () => {
    const date = getLocalDateKey();
    const data = await getLocal(
      ['used_messages_count', 'ai_usage_date', 'ai_daily_usage_count'],
      { used_messages_count: 0, ai_usage_date: date, ai_daily_usage_count: 0 }
    );
    const next = (data.used_messages_count || 0) + count;
    const dailyCount = data.ai_usage_date === date ? data.ai_daily_usage_count || 0 : 0;
    await setLocal({
      used_messages_count: next,
      ai_usage_date: date,
      ai_daily_usage_count: dailyCount + count,
    });
    return { used: next };
  });
  usageUpdateQueue = update.catch(() => {});
  return update;
}

export async function getDailyUsage() {
  const date = getLocalDateKey();
  const data = await getLocal(
    ['ai_usage_date', 'ai_daily_usage_count'],
    { ai_usage_date: date, ai_daily_usage_count: 0 }
  );
  return data.ai_usage_date === date ? data.ai_daily_usage_count || 0 : 0;
}

function getLocalDateKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// --- Knowledge Library, Bookmarks, Study Progress, Revision Plans, Chat History ---

const LIBRARY_KEYS = {
  notes: 'eg_library_notes',
  bookmarks: 'eg_library_bookmarks',
  folders: 'eg_library_folders',
  flashcards: 'eg_study_flashcards',
  quizzes: 'eg_study_quizzes',
  scores: 'eg_study_scores',
  difficultTopics: 'eg_difficult_topics',
  revisionPlans: 'eg_revision_plans',
  chatHistory: 'eg_chat_history',
  savedPrompts: 'eg_saved_prompts',
};

export async function getLibraryState() {
  const res = await getLocal(Object.values(LIBRARY_KEYS), {
    [LIBRARY_KEYS.notes]: [],
    [LIBRARY_KEYS.bookmarks]: [],
    [LIBRARY_KEYS.folders]: ['General', 'Exam Prep', 'Reading Notes', 'Writing & Grammar'],
    [LIBRARY_KEYS.flashcards]: [],
    [LIBRARY_KEYS.quizzes]: [],
    [LIBRARY_KEYS.scores]: [],
    [LIBRARY_KEYS.difficultTopics]: [],
    [LIBRARY_KEYS.revisionPlans]: [],
    [LIBRARY_KEYS.chatHistory]: [],
    [LIBRARY_KEYS.savedPrompts]: DEFAULT_SAVED_PROMPTS,
  });

  return {
    notes: res[LIBRARY_KEYS.notes] || [],
    bookmarks: res[LIBRARY_KEYS.bookmarks] || [],
    folders: res[LIBRARY_KEYS.folders] || ['General'],
    flashcards: res[LIBRARY_KEYS.flashcards] || [],
    quizzes: res[LIBRARY_KEYS.quizzes] || [],
    scores: res[LIBRARY_KEYS.scores] || [],
    difficultTopics: res[LIBRARY_KEYS.difficultTopics] || [],
    revisionPlans: res[LIBRARY_KEYS.revisionPlans] || [],
    chatHistory: res[LIBRARY_KEYS.chatHistory] || [],
    savedPrompts:
      Array.isArray(res[LIBRARY_KEYS.savedPrompts]) && res[LIBRARY_KEYS.savedPrompts].length > 0
        ? res[LIBRARY_KEYS.savedPrompts]
        : DEFAULT_SAVED_PROMPTS,
  };
}

export async function saveLibrarySlice(sliceName, value) {
  const key = LIBRARY_KEYS[sliceName];
  if (!key) return;
  await setLocal({ [key]: value });
  const { sync_enabled } = await getLocal(['sync_enabled'], { sync_enabled: true });
  if (sync_enabled) {
    syncLibraryToCloud().catch(() => {});
  }
}

export async function addLibraryNote(note) {
  const state = await getLibraryState();
  const entry = {
    id: note.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: note.title || 'Untitled Note',
    content: note.content || '',
    category: note.category || 'note', // 'note' | 'chat' | 'explanation' | 'correction' | 'translation' | 'visual'
    subject: note.subject || 'General',
    project: note.project || '',
    folder: note.folder || 'General',
    sourceUrl: note.sourceUrl || '',
    sourceTitle: note.sourceTitle || '',
    createdAt: note.createdAt || Date.now(),
    updatedAt: Date.now(),
  };
  const next = [entry, ...state.notes.filter((n) => n.id !== entry.id)];
  const folders = Array.from(new Set([...state.folders, entry.folder].filter(Boolean)));
  await setLocal({
    [LIBRARY_KEYS.notes]: next,
    [LIBRARY_KEYS.folders]: folders,
  });
  const { sync_enabled } = await getLocal(['sync_enabled'], { sync_enabled: true });
  if (sync_enabled) syncLibraryToCloud().catch(() => {});
  return entry;
}

// Chunked chrome.storage.sync synchronization across signed-in devices
const SYNC_CHUNK_PREFIX = 'eg_sync_c_';
const MAX_CHUNK_BYTES = 7000;
const MAX_CHUNKS = 12; // ~84KB safely under 102KB total quota

export async function syncLibraryToCloud() {
  if (typeof chrome === 'undefined' || !chrome?.storage?.sync) {
    return { ok: false, reason: 'chrome.storage.sync unavailable' };
  }
  const state = await getLibraryState();
  // Keep sync payload compact: notes, bookmarks, folders, difficultTopics, revisionPlans, savedPrompts, scores
  const payload = JSON.stringify({
    v: 1,
    updatedAt: Date.now(),
    notes: state.notes.slice(0, 80),
    bookmarks: state.bookmarks.slice(0, 80),
    folders: state.folders,
    difficultTopics: state.difficultTopics.slice(0, 60),
    revisionPlans: state.revisionPlans.slice(0, 30),
    savedPrompts: state.savedPrompts.slice(0, 40),
    scores: state.scores.slice(0, 60),
  });

  const chunks = [];
  for (let i = 0; i < payload.length; i += MAX_CHUNK_BYTES) {
    chunks.push(payload.slice(i, i + MAX_CHUNK_BYTES));
  }
  if (chunks.length > MAX_CHUNKS) {
    return { ok: false, reason: 'Sync payload exceeds cloud quota; export a JSON backup.' };
  }

  const toWrite = { eg_sync_meta: { count: chunks.length, updatedAt: Date.now() } };
  chunks.forEach((c, idx) => {
    toWrite[`${SYNC_CHUNK_PREFIX}${idx}`] = c;
  });
  await chrome.storage.sync.set(toWrite);
  await setLocal({ eg_last_sync_at: Date.now() });
  return { ok: true, updatedAt: Date.now(), chunks: chunks.length };
}

function mergeById(localArr = [], cloudArr = []) {
  const map = new Map();
  for (const item of [...cloudArr, ...localArr]) {
    if (!item || !item.id) continue;
    const prev = map.get(item.id);
    if (!prev || (item.updatedAt || item.createdAt || 0) >= (prev.updatedAt || prev.createdAt || 0)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0)
  );
}

export async function pullLibraryFromCloud() {
  if (typeof chrome === 'undefined' || !chrome?.storage?.sync) {
    return { ok: false, reason: 'chrome.storage.sync unavailable' };
  }
  const metaRes = await chrome.storage.sync.get(['eg_sync_meta']);
  const meta = metaRes?.eg_sync_meta;
  if (!meta || !meta.count) return { ok: true, merged: false };

  const chunkKeys = Array.from({ length: meta.count }, (_, i) => `${SYNC_CHUNK_PREFIX}${i}`);
  const chunkRes = await chrome.storage.sync.get(chunkKeys);
  const raw = chunkKeys.map((k) => chunkRes[k] || '').join('');
  if (!raw) return { ok: true, merged: false };

  const cloud = JSON.parse(raw);
  const local = await getLibraryState();

  const merged = {
    [LIBRARY_KEYS.notes]: mergeById(local.notes, cloud.notes),
    [LIBRARY_KEYS.bookmarks]: mergeById(local.bookmarks, cloud.bookmarks),
    [LIBRARY_KEYS.folders]: Array.from(new Set([...(local.folders || []), ...(cloud.folders || [])])),
    [LIBRARY_KEYS.difficultTopics]: mergeById(local.difficultTopics, cloud.difficultTopics),
    [LIBRARY_KEYS.revisionPlans]: mergeById(local.revisionPlans, cloud.revisionPlans),
    [LIBRARY_KEYS.savedPrompts]: mergeById(local.savedPrompts, cloud.savedPrompts),
    [LIBRARY_KEYS.scores]: mergeById(local.scores, cloud.scores),
    eg_last_sync_at: Date.now(),
  };

  await setLocal(merged);
  return { ok: true, merged: true, updatedAt: meta.updatedAt };
}
