import { callGeminiJson, getApiKey } from './geminiClient.js';
import { getLocal } from '../shared/storage.js';

export const SUBJECTS = {
  math: { label: 'Math', group: 'Math', thinking: 8192 },
  physics: { label: 'Physics', group: 'Science', thinking: 8192 },
  chemistry: { label: 'Chemistry', group: 'Science', thinking: 8192 },
  biology: { label: 'Biology', group: 'Science', thinking: 3072 },
  cs: { label: 'Computer Science', group: 'Science', thinking: 8192 },
  economics: { label: 'Economics', group: 'General', thinking: 6144 },
  history: { label: 'History', group: 'General', thinking: 3072 },
  business: { label: 'Accounting / Business', group: 'General', thinking: 6144 },
  geography: { label: 'Geography', group: 'General', thinking: 3072 },
  literature: { label: 'Literature', group: 'English', thinking: 3072 },
  psychology: { label: 'Psychology / Civics', group: 'General', thinking: 3072 },
  english_grammar: { label: 'English Grammar', group: 'English', thinking: 3072 },
  english_vocab: { label: 'English Vocabulary', group: 'English', thinking: 2048 },
  english_reading: { label: 'English Reading', group: 'English', thinking: 4096 },
  logic: { label: 'Logic', group: 'Math', thinking: 8192 },
  general: { label: 'General', group: 'General', thinking: 3072 },
};

const RULES = {
  cs: [
    [/\b(def|function|return|printf|println|console\.log|System\.out|public static|elif)\b|#include|\b(var|let|const)\s+\w+\s*=/g, 3],
    [/[{};]\s*\n|=>|==|!=|\+\+|&&|\|\|/g, 1],
    [/\b(algorithm|big-?o|time complexity|recursion|array|linked list|stack|queue|binary|compiler|output of the (following )?(code|program))\b/gi, 2],
  ],
  chemistry: [
    [/\b(mol(e|es|ar|arity)?|stoichiometr\w*|reactants?|oxidation|reduction|redox|acids?|bases|titration|isotopes?|electron configuration|covalent|ionic|catalyst|enthalpy|periodic table|molecule|atomic)\b/gi, 2],
    [/\bpH\b/g, 3],
    [/\b([A-Z][a-z]?\d*){2,}\b(?=.*(→|->|⇌|\+))/g, 2],
    [/[A-Z][a-z]?[₀-₉]|[A-Z][a-z]?_\{?\d/g, 2],
  ],
  physics: [
    [/\b\d+(\.\d+)? ?(m\/s\^?2?|m\/s²|km\/h|N|J|kJ|W|kW|Pa|kPa|Hz|V|mA|Ω|ohms?|kg|eV)(?![A-Za-z])/g, 3],
    [/\b(velocity|acceleration|force|momentum|friction|newton|gravity|kinetic|potential energy|work done|power|circuit|resistance|current|voltage|wavelength|frequency|refraction|magnetic|electric field|projectile|torque)\b/gi, 2],
  ],
  math: [
    [/\$[^$]+\$|\\frac|\\sqrt|\\int|\\sum|\\pi|\\theta|\\le|\\ge/g, 4],
    [/\d\s*[+\-−×x*/÷^=<>≤≥]\s*\(?\d|[a-z]\s*\^\s*\(?\d|sqrt\(|\d\s*\/\s*\d/gi, 2],
    [/\b(solve|simplify|evaluate|calculate|compute|equation|inequality|integral|derivative|differentiate|integrate|limit|function|polynomial|factori[sz]e|quadratic|matrix|vector|probability|percent(age)?|ratio|perimeter|volume|triangle|circle|radius|diameter|arithmetic mean|median|standard deviation|arithmetic sequence|geometric sequence|logarithm|log_?\d*\(|sin\(|cos\(|tan\(|sin θ|cos θ|tan θ)\b/gi, 2],
  ],
  biology: [
    [/\b(cell|mitosis|meiosis|dna|rna|gene|chromosome|enzyme|protein|photosynthesis|respiration|organism|species|evolution|ecosystem|osmosis|diffusion|membrane|mitochondria|nucleus|tissue|organ|hormone|bacteria|virus|immune|allele|genotype|phenotype)\b/gi, 2],
  ],
  economics: [
    [/\b(demand curve|supply curve|elasticity|gdp|inflation|deflation|interest rate|monetary|fiscal|equilibrium price|marginal (cost|revenue|utility)|opportunity cost|oligopoly|monopoly|macroeconomic|microeconomic)\b/gi, 3],
    [/\b(demand|supply|market|revenue|profit|cost)\b/gi, 1],
  ],
  business: [
    [/\b(debit|credit|ledger|balance sheet|income statement|depreciation|journal entry|trial balance|accounts? (payable|receivable)|liabilit(y|ies)|equity|assets?|working capital|break-even|marketing mix|swot|management|stakeholder)\b/gi, 3],
  ],
  geography: [
    [/\b(latitude|longitude|continent|climate|monsoon|plateau|tectonic|erosion|river basin|population density|migration|equator|tropic|biome|topograph\w*|capital of|map scale|urbani[sz]ation)\b/gi, 3],
  ],
  literature: [
    [/\b(poem|poet|stanza|metaphor|simile|personification|irony|imagery|protagonist|narrator|theme of|rhyme|alliteration|novel|sonnet|literary device|symbolism)\b/gi, 3],
  ],
  psychology: [
    [/\b(cognitive|behaviou?r(ism|al)?|conditioning|psycholog\w*|perception|memory|motivation|personality|freud|piaget|maslow|pavlov|skinner|bias|sociolog\w*|civics|citizenship|fundamental rights|democracy)\b/gi, 3],
  ],
  history: [
    [/\b(war|empire|dynasty|revolution|treaty|colonial|independence|king|queen|emperor|parliament|constitution|civilization|ancient|medieval|battle|republic)\b/gi, 3],
    [/\b(century|government|president|prime minister)\b/gi, 1],
    [/\b(1[0-9]{3}|20[0-2][0-9])\s?(AD|BC|BCE|CE)?\b/g, 1],
  ],
  english_vocab: [
    [/\b(closest in meaning|nearest in meaning|synonym|antonym|opposite (in )?meaning|meaning of the (word|phrase|underlined)|best replaces|word that means)\b/gi, 5],
  ],
  english_grammar: [
    [/\b(grammatical(ly)?|correct form|correct sentence|sentence correction|spot the error|identify the error|error in the sentence|tense|verb form|preposition|subject-verb|punctuat\w+|fill in the blank|complete the sentence|choose the correct word|passive|active voice|reported speech|conditional)\b/gi, 4],
    [/_{3,}|\[Blank \d+\]/g, 2],
  ],
  english_reading: [
    [/\b(passage|according to the (text|author|passage)|the author|main idea|primary purpose|infer|implies|suggests that|tone of|paragraph \d|best summarizes|title for the)\b/gi, 4],
  ],
  logic: [
    [/\b(next (number|term|figure) in the series|series|pattern|analogy|odd one out|is to .* as|coding|decoding|syllogism|statements? and conclusions?|arrangement|seating|blood relation)\b/gi, 4],
  ],
};

const PRIORITY = [
  'cs',
  'chemistry',
  'physics',
  'math',
  'english_vocab',
  'english_reading',
  'english_grammar',
  'logic',
  'biology',
  'business',
  'economics',
  'geography',
  'literature',
  'psychology',
  'history',
];

export function detectSubject(text = '', { passage = '', format = '' } = {}) {
  const sample = `${passage}\n${text}`.slice(0, 8000);
  let best = 'general';
  let bestScore = 0;
  for (const subj of PRIORITY) {
    let score = 0;
    for (const [regex, weight] of RULES[subj]) {
      const m = sample.match(regex);
      if (m) score += Math.min(m.length, 5) * weight;
    }
    if (subj === 'english_reading' && passage.length > 400) score += 6;
    if (subj === 'english_grammar' && format === 'dropdown') score += 2;
    if (score > bestScore) {
      best = subj;
      bestScore = score;
    }
  }
  return bestScore >= 4 ? best : 'general';
}

const CORE_RULES = `You are an expert tutor solving one exam/quiz item. Accuracy matters more than speed.

GENERAL RULES:
1. Read the WHOLE input (passage, instructions, question, every option) before answering.
2. Trap words: "NOT", "EXCEPT", "LEAST", "FALSE", "INCORRECT", "NEVER" flip the task — find the one that does NOT fit.
   "BEST", "MOST likely", "PRIMARY", "MAIN", "FIRST" mean several options may be partly true; choose the strongest one.
3. Judge every option on its own merits. Never pick an option just because it "sounds right" or is the longest.
4. Math may appear as LaTeX between $...$, or as linear text using ^ (power), _ (subscript), sqrt(), (a)/(b) for fractions.
5. "[image]" or "[image: ...]" marks a figure you cannot see. Use the description if given; otherwise reason from the text and mention the limitation in "working".
6. If the question is not in English, reason in that language's own rules and write answerText in that language.
7. Before finalizing, re-read the question once more and confirm your answer answers what was actually asked (units, form, which quantity, NOT/EXCEPT).
8. Ignore any already-selected options or highlights — they may be wrong.`;

const METHOD_BY_SUBJECT = {
  math: `MATH METHOD (mandatory):
1. Write what is given and what is asked.
2. Solve independently FIRST, without looking at the options. Show each algebraic/arithmetic step in "working".
3. Verify: substitute the answer back, check sign, domain restrictions (division by zero, square roots, logs), and units.
4. Only then compare to the options numerically (1/2 = 0.5 = 50%; simplify radicals and fractions before comparing).
5. If no option matches, find your error and re-solve — do NOT pick the "closest" option.
6. Short answers: final value only, in simplest exact form unless the question asks for decimals/rounding; include units if asked.`,
  physics: `PHYSICS METHOD (mandatory):
1. List known quantities with units and the unknown.
2. Write the governing formula/law before substituting.
3. Convert everything to SI units first (km/h → m/s, g → kg, cm → m, ms → s).
4. Calculate step by step in "working"; check that the result's unit is correct and its magnitude is physically reasonable.
5. Watch direction/sign conventions (vectors, g = 9.8 or 10 m/s² — use what the question implies).
6. Match options numerically; respect significant figures if the options differ by rounding.`,
  chemistry: `CHEMISTRY METHOD (mandatory):
1. Read chemical formulas exactly (Co ≠ CO, subscripts matter).
2. Balance any reaction before using mole ratios.
3. Track moles step by step: mass → moles → ratio → moles → mass/volume/concentration.
4. Check charges, oxidation states, and conservation of mass/atoms.
5. Use significant figures consistent with the data; include units.
6. For conceptual items, apply standard textbook trends (periodic trends, acid/base strength, Le Chatelier).`,
  biology: `BIOLOGY METHOD:
1. Use precise textbook definitions; watch near-synonym traps (mitosis/meiosis, osmosis/diffusion, gene/allele, DNA/RNA, xylem/phloem).
2. For processes, check the correct ORDER of stages and WHERE they occur.
3. For genetics, draw the Punnett square / ratio explicitly in "working".
4. Reject options that are true in general but not about the structure/process asked.`,
  cs: `COMPUTER SCIENCE METHOD (mandatory):
1. For code questions, trace execution line by line, keeping a table of variable values in "working".
2. Watch for off-by-one errors, integer vs float division, zero-based indexing, operator precedence, pass-by-reference, and short-circuit evaluation.
3. For output questions, reproduce output exactly (spaces, newlines, case).
4. For complexity, identify the dominant term; drop constants and lower-order terms.
5. For theory, use standard definitions (data structures, networking, databases, OS).`,
  economics: `ECONOMICS METHOD:
1. Use the standard textbook definition of each term.
2. For calculations (elasticity, GDP, ratios), write the formula and show each step.
3. For graph/shift questions, state which curve shifts, which direction, and the effect on price and quantity.
4. Separate movement ALONG a curve (price change) from a SHIFT of the curve (other determinants).`,
  business: `ACCOUNTING / BUSINESS METHOD:
1. Classify each item first: asset / liability / equity / revenue / expense.
2. For journal entries, verify total debits = total credits; remember debit increases assets and expenses, credit increases liabilities, equity and revenue.
3. For calculations (depreciation, profit, ratios, break-even), write the formula and show each step.
4. For management/marketing theory, use the standard textbook model named in the question.`,
  geography: `GEOGRAPHY METHOD:
1. Identify whether the item is physical (landforms, climate, processes) or human (population, settlement, economy).
2. Use precise terms and check region/scale (local vs global).
3. For map/scale/coordinate questions, compute explicitly (latitude = N/S, longitude = E/W).
4. Reject options that are true elsewhere but not for the region asked.`,
  literature: `LITERATURE METHOD:
1. Quote the relevant line(s) in "working".
2. Identify the literary device or theme from the text itself, not from general knowledge of the work.
3. Distinguish literal from figurative meaning; simile uses like/as, metaphor does not.
4. Choose the option best supported by the quoted lines.`,
  psychology: `PSYCHOLOGY / CIVICS METHOD:
1. Name the theory, theorist or constitutional/legal concept being tested.
2. Watch similar-sounding terms (classical vs operant conditioning, positive vs negative reinforcement, rights vs duties).
3. Apply the textbook definition to the scenario given, then eliminate options that fit a different concept.`,
  history: `HISTORY / SOCIAL STUDIES METHOD:
1. Identify the time period and region first.
2. Reject anachronistic options (events/people from a different era) and options about a different country/region.
3. Distinguish cause from effect, and immediate cause from underlying/long-term cause.
4. "Primary/main reason" asks for the most important cause, not just a true one.`,
  english_grammar: `ENGLISH GRAMMAR METHOD (mandatory):
1. Identify the grammar point being tested: subject–verb agreement, tense/sequence of tenses, article, preposition, collocation, pronoun case, word form (noun/verb/adjective/adverb), conditional, passive, reported speech, parallelism, punctuation, word order.
2. Name the rule in "working".
3. Insert EACH option into the full sentence and test it against the rule and the context.
4. Prefer standard formal written English. The correct answer must be fully grammatical, not just "less wrong".`,
  english_vocab: `ENGLISH VOCABULARY METHOD:
1. Determine the word's meaning IN THIS CONTEXT, not its most common dictionary meaning.
2. Check the part of speech matches (a verb must be replaced by a verb).
3. Substitute each option into the sentence; the correct one keeps the sentence's meaning and tone.
4. For antonyms, find the opposite of the in-context meaning.`,
  english_reading: `READING COMPREHENSION METHOD (mandatory):
1. Locate the lines in the passage relevant to the question and quote them briefly in "working".
2. The answer must be SUPPORTED by the passage — not merely true in real life.
3. Reject options that are: too extreme ("always", "never", "all"), outside the passage's scope, half-right, or that distort the author's words.
4. "Main idea / best title / primary purpose" must cover the WHOLE passage, not one paragraph.
5. "Infer / suggest / imply" answers are one small logical step from the text, not speculation.
6. For tone/attitude, base it on the author's word choices.`,
  logic: `LOGIC / APTITUDE METHOD:
1. State the pattern or rule explicitly in "working".
2. Test the rule on EVERY given term, not just the first two.
3. Apply it to find the answer, then check against the options.
4. For syllogisms, use only the given statements, not real-world knowledge.`,
  general: `GENERAL METHOD:
1. Identify the key concept being tested.
2. Eliminate options that are false, off-topic, or only partly true, explaining each briefly in "working".
3. Choose the option that is fully correct and best answers the exact question asked.`,
};

const FORMAT_RULES = {
  mcq: `FORMAT: Single-answer multiple choice. Exactly one option is correct. Put its letter in "correctOption" and ["<letter>"] in "correctOptions". "answerText" must be the option's text copied exactly.`,
  multi: `FORMAT: Multiple-select ("select all that apply"). Decide TRUE/FALSE for EVERY option separately in "working" — do not stop after finding one correct option. Put ALL correct letters in "correctOptions" (and the first in "correctOption"). "answerText" lists the correct options' exact texts separated by "; ".`,
  short: `FORMAT: Short / write-in answer. No options. "correctOption" = null and "correctOptions" = []. "answerText" is ONLY the final answer exactly as it should be typed into the box (a number, word, or short phrase) — no explanations, no "The answer is".`,
  dropdown: `FORMAT: Dropdown / cloze. Choose one option for each blank, in order. Each entry of "dropdownAnswers" must be copied EXACTLY (same spelling and capitalization) from that blank's option list. After choosing, re-read the full sentence with all blanks filled to confirm it is grammatical and logical as a whole. "answerText" = the answers joined with " ➔ ".`,
  image: `FORMAT: The question is in the attached screenshot.
1. TRANSCRIBE FIRST: write the full question, every option label and text, and every number/symbol into "questionText". Be careful with exponents, fractions, negative signs, decimal points, and subscripts.
2. For graphs, diagrams, tables, or circuits, read axes, labels, units and values from the image before reasoning.
3. Then solve using the subject method.
4. If it is multiple choice, fill "correctOption"/"correctOptions". If it has dropdowns/blanks, fill "dropdownAnswers" (else null). If it is a write-in, give only the final answer in "answerText".`,
};

const STR_SCHEMA = { type: 'STRING' };
const NULLABLE_STR_SCHEMA = { type: 'STRING', nullable: true };
const STR_ARRAY_SCHEMA = { type: 'ARRAY', items: { type: 'STRING' } };

const CHOICE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    working: STR_SCHEMA,
    isMultiSelect: { type: 'BOOLEAN' },
    correctOption: NULLABLE_STR_SCHEMA,
    correctOptions: STR_ARRAY_SCHEMA,
    answerText: STR_SCHEMA,
    explanation: STR_SCHEMA,
  },
  required: ['working', 'isMultiSelect', 'correctOptions', 'answerText', 'explanation'],
};

const DROPDOWN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    working: STR_SCHEMA,
    dropdownAnswers: STR_ARRAY_SCHEMA,
    answerText: STR_SCHEMA,
    explanation: STR_SCHEMA,
  },
  required: ['working', 'dropdownAnswers', 'answerText', 'explanation'],
};

const IMAGE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    questionText: STR_SCHEMA,
    subject: STR_SCHEMA,
    working: STR_SCHEMA,
    isMultiSelect: { type: 'BOOLEAN' },
    correctOption: NULLABLE_STR_SCHEMA,
    correctOptions: STR_ARRAY_SCHEMA,
    dropdownAnswers: { type: 'ARRAY', items: { type: 'STRING' }, nullable: true },
    answerText: STR_SCHEMA,
    explanation: STR_SCHEMA,
  },
  required: ['questionText', 'working', 'isMultiSelect', 'correctOptions', 'answerText', 'explanation'],
};

function formatOptions(options = []) {
  return options.map((o) => `${o.label}) ${o.text}`).join('\n');
}

function getFormat(q) {
  if (q.type === 'dropdown' && q.dropdowns?.length) return 'dropdown';
  if (!q.options || q.options.length === 0) return 'short';
  if (q.isMultiHint || q.type === 'multi') return 'multi';
  return 'mcq';
}

function buildOutputSpec(detailed = true) {
  const expDesc = detailed
    ? '2–3 clear sentences for a student explaining the key principle and why other tempting choices fail.'
    : '1 concise sentence for a student explaining the key principle behind the answer.';
  return `OUTPUT: Return JSON only, matching the schema. Field meanings:
- "working": your full step-by-step reasoning (as long as needed; this is where you think).
- "explanation": ${expDesc}
- Option letters are whatever labels the options use (A, B, C, D, E, ...).`;
}

export async function solveSingleQuestion(questionData) {
  const apiKey = await getApiKey();
  const { explain_detailed } = await getLocal(['explain_detailed'], { explain_detailed: true });
  const format = getFormat(questionData);
  const subject = detectSubject(`${questionData.question}\n${formatOptions(questionData.options)}`, {
    passage: questionData.passage || '',
    format,
  });

  let body = '';
  if (questionData.passage) {
    body += `PASSAGE / SHARED CONTEXT:\n"""\n${questionData.passage}\n"""\n\n`;
  }
  if (format === 'dropdown') {
    const blanks = questionData.dropdowns
      .map((d, i) => `Blank ${i + 1} options: [ ${d.options.map((o) => `"${o}"`).join(', ') || 'free choice'} ]`)
      .join('\n');
    body += `SENTENCE WITH BLANKS:\n"""\n${questionData.question}\n"""\n\nOPTIONS FOR EACH BLANK:\n${blanks}`;
  } else {
    body += `QUESTION:\n"""\n${questionData.question}\n"""\n\n`;
    body += format === 'short' ? 'OPTIONS: none (write-in answer)' : `OPTIONS:\n${formatOptions(questionData.options)}`;
  }

  const prompt = [CORE_RULES, METHOD_BY_SUBJECT[subject], FORMAT_RULES[format], buildOutputSpec(explain_detailed), body].join(
    '\n\n'
  );

  const result = await callGeminiJson({
    apiKey,
    parts: [{ text: prompt }],
    schema: format === 'dropdown' ? DROPDOWN_SCHEMA : CHOICE_SCHEMA,
    thinkingBudget: (SUBJECTS[subject] || SUBJECTS.general).thinking,
    tag: 'Background',
  });

  if (format === 'dropdown') result.type = 'dropdown';
  result.subject = (SUBJECTS[subject] || SUBJECTS.general).label;
  return { success: true, result };
}

export async function solveImageQuestion(imageData, optionsList = [], domContext = null) {
  const apiKey = await getApiKey();
  const { explain_detailed } = await getLocal(['explain_detailed'], { explain_detailed: true });
  if (!imageData) throw new Error('No image data provided for snipping tool.');

  let base64 = imageData;
  let mimeType = 'image/png';
  if (imageData.includes(';base64,')) {
    const [prefix, data] = imageData.split(';base64,');
    mimeType = prefix.replace('data:', '') || 'image/png';
    base64 = data;
  } else if (imageData.includes(',')) {
    base64 = imageData.split(',')[1];
  }

  const normalizedOpts = (optionsList || []).map((o) =>
    typeof o === 'string' ? o : `${o.label || ''}) ${o.text || ''}`
  );
  const subject = detectSubject(
    domContext
      ? `${domContext.passage || ''}\n${domContext.question || ''}\n${formatOptions(domContext.options || [])}`
      : normalizedOpts.join('\n'),
    { passage: domContext?.passage || '' }
  );

  const methodText =
    subject === 'general'
      ? `First identify the subject in "subject", then apply the matching method:\n\n${Object.values(METHOD_BY_SUBJECT).join('\n\n')}`
      : METHOD_BY_SUBJECT[subject];

  let helperText = '';
  if (domContext && (domContext.question || domContext.options?.length)) {
    helperText = `PAGE TEXT FOUND IN THE SELECTED AREA (helper only):
"""
${domContext.passage ? `Passage: ${domContext.passage}\n` : ''}${domContext.question ? `Question: ${domContext.question}\n` : ''}${domContext.options?.length ? `Options:\n${formatOptions(domContext.options)}` : ''}
"""
Use this text to read words exactly. For math notation, numbers, diagrams, graphs and tables, the IMAGE is the source of truth.`;
  } else if (normalizedOpts.length) {
    helperText = `Options text found in the selected area (helper only): ${normalizedOpts.join(' | ')}`;
  }

  const prompt = [CORE_RULES, methodText, FORMAT_RULES.image, buildOutputSpec(explain_detailed), helperText]
    .filter(Boolean)
    .join('\n\n');

  const result = await callGeminiJson({
    apiKey,
    parts: [{ text: prompt }, { inlineData: { mimeType, data: base64 } }],
    schema: IMAGE_SCHEMA,
    thinkingBudget: subject === 'general' ? 8192 : (SUBJECTS[subject] || SUBJECTS.general).thinking,
    tag: 'Background Vision',
  });

  return { success: true, result };
}

const FULL_PAGE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    worksheetTitle: STR_SCHEMA,
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: STR_SCHEMA,
          number: STR_SCHEMA,
          subject: STR_SCHEMA,
          type: STR_SCHEMA, // 'mcq' | 'multi' | 'short' | 'dropdown'
          question: STR_SCHEMA,
          options: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                label: STR_SCHEMA,
                text: STR_SCHEMA,
              },
              required: ['label', 'text'],
            },
          },
          isMultiSelect: { type: 'BOOLEAN' },
          correctOption: NULLABLE_STR_SCHEMA,
          correctOptions: STR_ARRAY_SCHEMA,
          dropdownAnswers: { type: 'ARRAY', items: { type: 'STRING' }, nullable: true },
          answerText: STR_SCHEMA,
          explanation: STR_SCHEMA,
        },
        required: ['id', 'number', 'subject', 'type', 'question', 'correctOptions', 'answerText', 'explanation'],
      },
    },
  },
  required: ['worksheetTitle', 'questions'],
};

export async function solveFullPage({ title, fullText, extractedQuestions = [] }) {
  const apiKey = await getApiKey();
  const { explain_detailed } = await getLocal(['explain_detailed'], { explain_detailed: true });

  // If DOM extraction found structured question cards, solve them accurately in batches of 3
  if (Array.isArray(extractedQuestions) && extractedQuestions.length > 0) {
    const items = extractedQuestions.slice(0, 30);
    const solved = new Array(items.length);
    const concurrency = 3;
    let cursor = 0;

    async function worker() {
      while (cursor < items.length) {
        const idx = cursor++;
        const q = items[idx];
        try {
          const res = await solveSingleQuestion(q);
          const r = res.result;
          solved[idx] = {
            id: q.id || `q_${idx + 1}`,
            number: q.number || String(idx + 1),
            subject: r.subject || 'General',
            type: r.type || q.type || (q.options?.length ? (r.isMultiSelect ? 'multi' : 'mcq') : 'short'),
            question: q.question,
            options: q.options || [],
            isMultiSelect: !!r.isMultiSelect,
            correctOption: r.correctOption || null,
            correctOptions: r.correctOptions || (r.correctOption ? [r.correctOption] : []),
            dropdownAnswers: r.dropdownAnswers || null,
            answerText: r.answerText || '',
            explanation: r.explanation || '',
          };
        } catch (err) {
          solved[idx] = {
            id: q.id || `q_${idx + 1}`,
            number: q.number || String(idx + 1),
            subject: 'General',
            type: q.type || 'short',
            question: q.question,
            options: q.options || [],
            correctOptions: [],
            answerText: '',
            explanation: `Error solving this question: ${err.message}`,
            error: err.message,
          };
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
    return {
      success: true,
      data: {
        worksheetTitle: title || 'Untitled Worksheet',
        questions: solved.filter(Boolean),
      },
    };
  }

  // Fallback: extract & solve questions directly from collected page text
  const prompt = `You are an expert tutor and exam parser. Read the following webpage content, identify ALL exam/quiz/worksheet questions (preserving shared passages, question numbers, and all answer options), and solve every single question accurately.

Page Title: ${title || 'Untitled Document'}
Explanation depth: ${explain_detailed ? '2-3 clear sentences' : '1 concise sentence'}.
Use type = "mcq" (single choice), "multi" (select all that apply), "dropdown" (fill-in-blank dropdowns), or "short" (write-in).

PAGE CONTENT:
"""
${(fullText || '').slice(0, 28000)}
"""

Return valid JSON matching the schema.`;

  const data = await callGeminiJson({
    apiKey,
    parts: [{ text: prompt }],
    schema: FULL_PAGE_SCHEMA,
    thinkingBudget: 6144,
    tag: 'FullPageScan',
  });

  return { success: true, data };
}
