export const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.7-flash',
];

export const DEFAULT_SETTINGS = {
  gemini_api_key: '',
  theme_mode: 'dark',
  extension_active: true,
  solver_mode: 'stealth', // 'invisible' | 'stealth' | 'explain'
  enable_double_click: true,
  invisible_autofill: true,
  invisible_clipboard: true,
  invisible_double_click: true,
  invisible_spinner: false,
  invisible_answer_dot: false,
  stealth_autofill: true,
  stealth_highlight_only: false,
  stealth_hints_only: false,
  stealth_double_click: true,
  explain_autofill: true,
  explain_side_banner: true,
  explain_detailed: true,
  snip_auto_fill: true,
  used_messages_count: 0,
  ai_daily_quota_limit: 20,
  has_active_license: false,
  // Part 2 Assistant preferences
  assistant_open: false,
  assistant_tab: 'chat', // 'chat' | 'write' | 'correct' | 'summarise' | 'notes'
  assistant_position: 'right', // 'right' | 'left' | 'floating'
  assistant_font_size: 'medium', // 'small' | 'medium' | 'large'
  assistant_width: 420,
  assistant_height: 620,
  assistant_collapsed: false,
  regional_english: 'en-US', // 'en-US' | 'en-GB'
  sync_enabled: true,
};

export const TONE_OPTIONS = [
  { id: 'professional', label: 'Professional' },
  { id: 'friendly', label: 'Friendly' },
  { id: 'formal', label: 'Formal' },
  { id: 'casual', label: 'Casual' },
  { id: 'confident', label: 'Confident' },
  { id: 'apologetic', label: 'Apologetic' },
];

export const LANGUAGES = [
  'English',
  'Sinhala',
  'Tamil',
  'Spanish',
  'French',
  'German',
  'Hindi',
  'Japanese',
  'Chinese (Simplified)',
  'Korean',
  'Arabic',
  'Portuguese',
  'Italian',
];

export const DEFAULT_SAVED_PROMPTS = [
  {
    id: 'prompt-eli5',
    title: 'Explain Simply',
    tab: 'chat',
    text: 'Explain this concept in simple, everyday language with a concrete example.',
  },
  {
    id: 'prompt-study-notes',
    title: 'Structured Study Notes',
    tab: 'summarise',
    text: 'Create clear structured study notes with headings, bullet points, key definitions, and takeaways.',
  },
  {
    id: 'prompt-sinhala-natural',
    title: 'Natural Sinhala Translation',
    tab: 'write',
    text: 'Translate this into natural, conversational Sinhala and explain any difficult idioms or phrases.',
  },
  {
    id: 'prompt-exam-traps',
    title: 'Check Key Traps & Definitions',
    tab: 'chat',
    text: 'List the most important definitions, formulas, and common exam mistakes from this page.',
  },
];
