import { callGeminiJson, callGeminiText } from './geminiClient.js';

const STR = { type: 'STRING' };
const STR_ARR = { type: 'ARRAY', items: { type: 'STRING' } };

const TRANSLATE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    detectedSourceLanguage: STR,
    targetLanguage: STR,
    originalText: STR,
    naturalTranslation: STR,
    literalTranslation: STR,
    difficultPhrases: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          phrase: STR,
          meaning: STR,
          example: STR,
        },
        required: ['phrase', 'meaning'],
      },
    },
    usageTip: STR,
  },
  required: ['detectedSourceLanguage', 'targetLanguage', 'originalText', 'naturalTranslation', 'difficultPhrases'],
};

export async function runTranslate({
  text,
  sourceLanguage = 'Auto-detect',
  targetLanguage = 'Sinhala',
  naturalRewrite = true,
}) {
  const prompt = `You are an expert bilingual translator and language coach (especially skilled in Sinhala and English, as well as global languages).

Task:
1. Detect the source language if "${sourceLanguage}" is "Auto-detect".
2. Translate the input text into ${targetLanguage}.
3. ${
    naturalRewrite
      ? `Provide a NATURAL, fluent ${targetLanguage} translation in "naturalTranslation" that sounds natural to a native speaker rather than stiff word-for-word translation, AND put a closer literal translation in "literalTranslation".`
      : `Provide an accurate translation in "naturalTranslation" and also include a natural conversational phrasing in "literalTranslation" if helpful.`
  }
4. Identify difficult words, idioms, phrasal verbs, or cultural phrases from the original text and explain them clearly in "difficultPhrases".
5. Add a brief helpful usage note in "usageTip".

INPUT TEXT:
"""
${text}
"""`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: TRANSLATE_SCHEMA,
    tag: 'Translate',
  });
}

const SUMMARISE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: STR,
    summary: STR,
    headings: STR_ARR,
    keyPoints: STR_ARR,
    definitions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          term: STR,
          definition: STR,
        },
        required: ['term', 'definition'],
      },
    },
    actionItems: STR_ARR,
    studyNotesMarkdown: STR,
  },
  required: ['title', 'summary', 'headings', 'keyPoints', 'definitions', 'actionItems', 'studyNotesMarkdown'],
};

export async function runSummarise({ text, title = '', mode = 'summarise' }) {
  const prompt = `You are an expert academic reading and document assistant.
Mode: ${mode} (summarise / extract key points / structured study notes).
Document Title: ${title || 'Untitled Content'}

Analyse the content below and return structured JSON with:
- "title": concise clear title
- "summary": clear overview summary (2-4 paragraphs)
- "headings": main section headings / topics covered
- "keyPoints": concise bulleted key takeaways
- "definitions": important terms and their plain-language definitions
- "actionItems": any action items, next steps, or tasks mentioned (empty array if none)
- "studyNotesMarkdown": well-structured study notes in Markdown (headings, bullets, formulas/examples, takeaways)

CONTENT:
"""
${(text || '').slice(0, 32000)}
"""`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: SUMMARISE_SCHEMA,
    tag: 'Summarise',
  });
}

const COMPARE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    overview: STR,
    similarities: STR_ARR,
    keyDifferences: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          topic: STR,
          docA: STR,
          docB: STR,
          impact: STR,
        },
        required: ['topic', 'docA', 'docB'],
      },
    },
    additionsInB: STR_ARR,
    omissionsFromA: STR_ARR,
    markdownReport: STR,
  },
  required: ['overview', 'similarities', 'keyDifferences', 'additionsInB', 'omissionsFromA', 'markdownReport'],
};

export async function runCompareDocuments({ docATitle, docAText, docBTitle, docBText }) {
  const prompt = `Compare two documents carefully and highlight key differences, similarities, additions, and omissions.

DOCUMENT A (${docATitle || 'Document A'}):
"""
${(docAText || '').slice(0, 16000)}
"""

DOCUMENT B (${docBTitle || 'Document B'}):
"""
${(docBText || '').slice(0, 16000)}
"""`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: COMPARE_SCHEMA,
    tag: 'CompareDocs',
  });
}

export async function runChat({ messages = [], pageContext = null, customInstruction = '' }) {
  const ctxParts = [];
  if (pageContext?.title) ctxParts.push(`Active Page/Document Title: ${pageContext.title}`);
  if (pageContext?.url) ctxParts.push(`URL: ${pageContext.url}`);
  if (pageContext?.selection) ctxParts.push(`Selected Text:\n"""\n${pageContext.selection.slice(0, 6000)}\n"""`);
  if (pageContext?.documentText) {
    ctxParts.push(`Uploaded/Open Document Content:\n"""\n${pageContext.documentText.slice(0, 20000)}\n"""`);
  } else if (pageContext?.pageText) {
    ctxParts.push(`Webpage Content:\n"""\n${pageContext.pageText.slice(0, 18000)}\n"""`);
  }

  const systemInstruction = `You are StudyPulse AI, an intelligent reading, study, and productivity assistant.
Be accurate, clear, and helpful. When explaining difficult concepts, use simple language and concrete examples.
Format responses cleanly with Markdown headings and bullet points where helpful.
${customInstruction ? `\nExtra user preference: ${customInstruction}` : ''}
${ctxParts.length ? `\n--- CONTEXT ---\n${ctxParts.join('\n\n')}` : ''}`;

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.text }],
  }));

  const reply = await callGeminiText({
    contents,
    systemInstruction,
    temperature: 0.45,
    tag: 'Chat',
  });

  return { reply };
}

const QUIZ_SCHEMA = {
  type: 'OBJECT',
  properties: {
    topic: STR,
    difficulty: STR,
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: STR,
          question: STR,
          type: STR, // 'mcq' | 'short'
          options: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                label: STR,
                text: STR,
              },
              required: ['label', 'text'],
            },
          },
          correctOption: STR,
          answerText: STR,
          explanation: STR,
        },
        required: ['id', 'question', 'type', 'options', 'correctOption', 'answerText', 'explanation'],
      },
    },
  },
  required: ['topic', 'difficulty', 'questions'],
};

export async function runGenerateQuiz({ sourceText, topic = '', difficulty = 'medium', count = 5 }) {
  const prompt = `Create a practice quiz from the provided learning material.
Topic hint: ${topic || 'Infer from material'}
Difficulty level: ${difficulty.toUpperCase()} (easy = recall & definitions; medium = application & understanding; hard = multi-step analysis & edge-case traps).
Number of questions: ${count}.
Include 4 options (A, B, C, D) for each MCQ question, the exact correctOption letter, answerText, and a clear explanation of why the correct answer is right and why common distractors are wrong.

MATERIAL:
"""
${(sourceText || '').slice(0, 24000)}
"""`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: QUIZ_SCHEMA,
    tag: 'GenerateQuiz',
  });
}

export async function runExplainQuizAnswer({ question, options = [], correctAnswer, userAnswer }) {
  const prompt = `A student answered a practice question. Explain clearly why their answer is right or wrong, the underlying concept, and how to remember it.

Question: ${question}
${options.length ? `Options:\n${options.map((o) => `${o.label}) ${o.text}`).join('\n')}` : ''}
Correct Answer: ${correctAnswer}
Student's Answer: ${userAnswer || '(blank)'}`;

  const explanation = await callGeminiText({
    parts: [{ text: prompt }],
    temperature: 0.35,
    tag: 'ExplainQuizAnswer',
  });
  return { explanation };
}

const FLASHCARDS_SCHEMA = {
  type: 'OBJECT',
  properties: {
    deckTitle: STR,
    cards: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: STR,
          front: STR,
          back: STR,
          hint: STR,
          topic: STR,
        },
        required: ['id', 'front', 'back', 'topic'],
      },
    },
  },
  required: ['deckTitle', 'cards'],
};

export async function runGenerateFlashcards({ sourceText, topic = '', count = 8 }) {
  const prompt = `Create ${count} high-yield study flashcards from the material below.
Topic: ${topic || 'Infer from content'}
Each card must have a clear prompt/question on "front", a concise accurate answer on "back", an optional short "hint", and a "topic" tag.

MATERIAL:
"""
${(sourceText || '').slice(0, 24000)}
"""`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: FLASHCARDS_SCHEMA,
    tag: 'Flashcards',
  });
}

const REVISION_PLAN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    planTitle: STR,
    summary: STR,
    sessions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          dayOffset: { type: 'INTEGER' },
          intervalLabel: STR,
          topic: STR,
          activity: STR,
          durationMinutes: { type: 'INTEGER' },
        },
        required: ['dayOffset', 'intervalLabel', 'topic', 'activity', 'durationMinutes'],
      },
    },
  },
  required: ['planTitle', 'summary', 'sessions'],
};

export async function runRevisionPlan({ topics = [], examDate = '', notes = '' }) {
  const prompt = `Create a practical spaced-repetition revision plan using evidence-based intervals (Day 1, Day 3, Day 7, Day 14).
Difficult/Target Topics: ${topics.join(', ') || 'General study review'}
Target Exam / Goal Date: ${examDate || 'Next 2 weeks'}
Additional Context: ${notes.slice(0, 4000)}

Return concrete sessions with dayOffset (0, 1, 3, 7, 14...), intervalLabel, topic, activity, and durationMinutes.`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: REVISION_PLAN_SCHEMA,
    tag: 'RevisionPlan',
  });
}

const VISUAL_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: STR,
    extractedText: STR,
    plainLanguageExplanation: STR,
    chartOrDiagramBreakdown: STR_ARR,
    studyNotesMarkdown: STR,
  },
  required: ['title', 'extractedText', 'plainLanguageExplanation', 'chartOrDiagramBreakdown', 'studyNotesMarkdown'],
};

export async function runAnalyseVisual({ imageData, mode = 'explain', question = '' }) {
  let base64 = imageData;
  let mimeType = 'image/png';
  if (imageData.includes(';base64,')) {
    const [prefix, data] = imageData.split(';base64,');
    mimeType = prefix.replace('data:', '') || 'image/png';
    base64 = data;
  } else if (imageData.includes(',')) {
    base64 = imageData.split(',')[1];
  }

  const prompt = `You are an expert visual learning & OCR assistant.
Task focus: ${mode} (explain = plain-language explanation of diagrams/charts/tables; ocr = accurate text/formula/table extraction; notes = structured study notes).
${question ? `Specific user question: ${question}` : ''}

Inspect the attached image carefully:
1. Extract all visible text, labels, numbers, axes, and formulas verbatim into "extractedText".
2. Explain what the diagram, chart, table, or visual material shows in plain, easy-to-understand language in "plainLanguageExplanation".
3. List key visual observations / data trends / step-by-step flow in "chartOrDiagramBreakdown".
4. Generate clean Markdown study notes in "studyNotesMarkdown".`;

  return callGeminiJson({
    parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }],
    schema: VISUAL_SCHEMA,
    thinkingBudget: 4096,
    tag: 'VisualAnalysis',
  });
}

const WRITE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    primaryOutput: STR,
    subjectLines: STR_ARR,
    alternatives: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          style: STR,
          text: STR,
        },
        required: ['style', 'text'],
      },
    },
    actionItems: STR_ARR,
  },
  required: ['primaryOutput', 'subjectLines', 'alternatives'],
};

export async function runWriteAssistant({
  mode = 'email',
  inputText = '',
  tone = 'professional',
  docType = 'application',
  contextEmail = '',
  lengthMode = 'balanced',
}) {
  const instructionsByMode = {
    email: `Create a complete, well-structured email from the user's bullet points/notes in a ${tone} tone. Also suggest 4 clear, professional email subject lines in "subjectLines".`,
    email_reply: `Draft a polite, clear reply in a ${tone} tone based on the received email and the user's reply notes. Include 3 alternative reply styles in "alternatives" (e.g., Warm & Detailed, Short & Direct, Polite Decline / Defer) and subject lines in "subjectLines".`,
    subject_lines: `Generate 5 clear, professional, high-clarity email subject lines in "subjectLines" for the message below, and put the recommended best subject + short rationale in "primaryOutput".`,
    tone_change: `Rewrite the text below so it sounds clearly ${tone} while keeping the core message intact. Put the rewritten text in "primaryOutput", plus 2 subtle variations in "alternatives".`,
    shorten: `Make the message significantly more concise without losing essential facts or politeness. Put the concise version in "primaryOutput".`,
    expand: `Expand the message with helpful, natural supporting detail and clear transitions while matching a ${tone} tone. Put the expanded version in "primaryOutput".`,
    clarity: `Rewrite the sentences for maximum clarity and readability without changing the author's intended meaning. Put the clarified version in "primaryOutput".`,
    professional: `Draft a polished ${docType.replace('_', ' ')} (e.g., application, cover letter, CV summary, report, proposal, or business message) in a ${tone} tone based on the user's details. Include relevant subject lines or titles in "subjectLines".`,
    meeting_followup: `Turn these rough meeting notes into a clear, structured follow-up email with a brief summary, decisions made, and explicit action items / next steps. Extract the bulleted action items into "actionItems" as well as including them cleanly in "primaryOutput", plus subject lines in "subjectLines".`,
    reply_suggestions: `Offer 4 distinct response options in "alternatives" (styles: Professional & Positive, Friendly & Casual, Concise & Direct, Polite Decline / Alternative) for the received message below, and put the top recommended reply in "primaryOutput".`,
  };

  const prompt = `You are an expert writing assistant.
${instructionsByMode[mode] || instructionsByMode.clarity}
Length preference: ${lengthMode}.

${contextEmail ? `RECEIVED EMAIL / CONTEXT:\n"""\n${contextEmail}\n"""\n\n` : ''}USER INPUT / POINTS:
"""
${inputText}
"""`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: WRITE_SCHEMA,
    tag: 'WriteAssistant',
  });
}

const CORRECT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    detectedLanguage: STR,
    correctedText: STR,
    improvedVersion: STR,
    changes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          original: STR,
          corrected: STR,
          category: STR, // 'Grammar' | 'Spelling' | 'Punctuation' | 'Clarity' | 'Vocabulary'
          explanation: STR,
        },
        required: ['original', 'corrected', 'category', 'explanation'],
      },
    },
    vocabularySuggestions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          word: STR,
          suggestions: STR_ARR,
          reason: STR,
        },
        required: ['word', 'suggestions', 'reason'],
      },
    },
    overallFeedback: STR,
  },
  required: ['detectedLanguage', 'correctedText', 'improvedVersion', 'changes', 'vocabularySuggestions', 'overallFeedback'],
};

export async function runCorrectWriting({
  text,
  regionalEnglish = 'en-US',
  preserveMeaning = true,
  fixGrammar = true,
  fixSpelling = true,
  fixPunctuation = true,
  improveSentences = true,
}) {
  const regionLabel = regionalEnglish === 'en-GB' ? 'British English (en-GB)' : 'American English (en-US)';
  const prompt = `You are an expert proofreader, grammar teacher, and language coach.

1. Automatically detect the language of the input text ("detectedLanguage"). If it is NOT English, perform grammar, spelling, punctuation, and clarity corrections in THAT detected language! If it IS English, follow ${regionLabel} spelling and punctuation conventions.
2. Tasks enabled:
   - Grammar correction: ${fixGrammar}
   - Spelling correction: ${fixSpelling}
   - Punctuation correction: ${fixPunctuation}
   - Sentence structure improvement: ${improveSentences}
3. ${
    preserveMeaning
      ? 'STRICT RULE: Preserve the user\'s original intended meaning, voice, and facts — do NOT rewrite into a different message.'
      : 'You may polish phrasing more freely for flow and impact.'
  }
4. Provide:
   - "correctedText": clean corrected version fixing grammar, spelling, and punctuation while preserving meaning.
   - "improvedVersion": smoother sentence-improved version (still faithful to meaning).
   - "changes": itemized list of what changed and WHY so the user can learn (category: Grammar, Spelling, Punctuation, Clarity, or Vocabulary).
   - "vocabularySuggestions": better word/expression alternatives for weak or repetitive words.
   - "overallFeedback": brief encouraging summary of writing quality.

TEXT TO CHECK:
"""
${text}
"""`;

  return callGeminiJson({
    parts: [{ text: prompt }],
    schema: CORRECT_SCHEMA,
    tag: 'CorrectWriting',
  });
}
