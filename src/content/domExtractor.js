// Clean DOM text, MathJax/KaTeX/MathML extraction, question discovery, auto-fill & text replacement

const SKIP_TAGS = new Set(['STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'CANVAS', 'IFRAME', 'INPUT', 'TEXTAREA']);
const BLOCK_TAGS = new Set(
  'P.DIV.LI.UL.OL.H1.H2.H3.H4.H5.H6.TR.TABLE.SECTION.ARTICLE.FIELDSET.LEGEND.LABEL.BLOCKQUOTE.PRE.DT.DD.FIGURE.FIGCAPTION.HEADER.FOOTER'.split('.')
);
const MATHJAX_CLASSES = [
  'MathJax',
  'MathJax_Display',
  'MathJax_Preview',
  'MathJax_SVG',
  'MathJax_SVG_Display',
  'MathJax_CHTML',
  'MJX_Assistive_MathML',
];

function isExtensionNode(el) {
  if (!el) return false;
  if (el.id?.startsWith('agy-') || el.id?.startsWith('eg-')) return true;
  if (el.hasAttribute?.('data-agy-btn-host') || el.hasAttribute?.('data-eg-assistant-host')) return true;
  return typeof el.className === 'string' && /(^|\s)(agy-|eg-)/.test(el.className);
}

export function isVisibleElement(el) {
  if (!el || !(el instanceof Element)) return false;
  if (typeof el.checkVisibility === 'function') {
    return el.checkVisibility({ visibilityProperty: true });
  }
  const style = getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden';
}

function wrapAtom(s) {
  return /^[\w.\u0370-\u03ff]+$/.test(s) || (s.startsWith('(') && s.endsWith(')')) ? s : `(${s})`;
}

function mathmlToText(node) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return '';
  const children = Array.from(node.children);
  const child = (i) => mathmlToText(children[i]);
  const join = (sep) => children.map(mathmlToText).join(sep);

  switch (node.localName.toLowerCase()) {
    case 'mi':
    case 'mn':
    case 'mtext':
    case 'ms':
      return node.textContent.trim();
    case 'mo': {
      const op = node.textContent.trim();
      return op === '\u2061' || op === '\u2062' ? '' : op;
    }
    case 'mspace':
      return ' ';
    case 'annotation':
    case 'annotation-xml':
    case 'mphantom':
      return '';
    case 'semantics':
      return child(0);
    case 'mfrac':
      return `${wrapAtom(child(0))}/${wrapAtom(child(1))}`;
    case 'msup':
      return `${wrapAtom(child(0))}^${wrapAtom(child(1))}`;
    case 'msub':
      return `${wrapAtom(child(0))}_${wrapAtom(child(1))}`;
    case 'msubsup':
      return `${wrapAtom(child(0))}_${wrapAtom(child(1))}^${wrapAtom(child(2))}`;
    case 'munder':
      return `${child(0)}_${wrapAtom(child(1))}`;
    case 'mover': {
      const over = child(1);
      return /^[¯‾→^~˙]$/.test(over) ? `${child(0)}${over}` : `${child(0)}^${wrapAtom(over)}`;
    }
    case 'munderover':
      return `${child(0)}_${wrapAtom(child(1))}^${wrapAtom(child(2))}`;
    case 'msqrt':
      return `sqrt(${join(' ')})`;
    case 'mroot':
      return `root(${child(1)})(${child(0)})`;
    case 'mfenced':
      return `${node.getAttribute('open') ?? '('}${join(node.getAttribute('separators') || ', ')}${node.getAttribute('close') ?? ')'}`;
    case 'mtable':
      return `[${join('; ')}]`;
    case 'mtr':
    case 'mlabeledtr':
      return join(', ');
    default:
      return join(' ');
  }
}

function mathNodeToText(el) {
  const ann = el.querySelector('annotation[encoding="application/x-tex"]');
  return ann ? `$${ann.textContent.trim()}$` : mathmlToText(el).replace(/\s+/g, ' ').trim();
}

function imgToText(img) {
  const alt = (img.getAttribute('alt') || img.getAttribute('title') || '').trim();
  if (/^latex:/i.test(alt)) return ` $${alt.replace(/^latex:\s*/i, '')}$ `;
  if (alt.length > 1 && !/\.(png|jpe?g|gif|svg|webp)$/i.test(alt) && !/^(image|img|picture)$/i.test(alt)) {
    return ` [image: ${alt}] `;
  }
  const rect = img.getBoundingClientRect();
  return rect.width > 24 && rect.height > 24 ? ' [image] ' : '';
}

function walkDom(node, out, opts) {
  if (node.nodeType === Node.TEXT_NODE) {
    out.push(node.nodeValue);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node;
  const tag = el.tagName.toUpperCase();
  if (isExtensionNode(el) || (opts.skip && opts.skip(el))) return;

  if (tag === 'SCRIPT') {
    const type = el.getAttribute('type') || '';
    if (type.startsWith('math/tex')) {
      const tex = el.textContent.trim();
      out.push(type.includes('mode=display') ? ` $$${tex}$$ ` : ` $${tex}$ `);
    }
    return;
  }
  if (SKIP_TAGS.has(tag)) return;

  if (MATHJAX_CLASSES.some((c) => el.classList.contains(c))) {
    const frameId = (el.id || '').replace(/-Frame$/, '');
    if (
      (frameId ? document.getElementById(frameId) : null)?.tagName === 'SCRIPT' ||
      el.classList.contains('MathJax_Preview') ||
      el.classList.contains('MJX_Assistive_MathML')
    ) {
      return;
    }
    const math = el.querySelector('math');
    if (math) {
      out.push(` ${mathNodeToText(math)} `);
      return;
    }
  }

  if (tag === 'MJX-CONTAINER') {
    const math = el.querySelector('mjx-assistive-mml math, math');
    out.push(` ${math ? mathNodeToText(math) : el.getAttribute('aria-label') || el.textContent} `);
    return;
  }

  if (el.classList.contains('katex') || el.classList.contains('katex-display')) {
    const ann = el.querySelector('annotation[encoding="application/x-tex"]');
    if (ann) {
      out.push(` $${ann.textContent.trim()}$ `);
      return;
    }
    const math = el.querySelector('math');
    if (math) {
      out.push(` ${mathNodeToText(math)} `);
      return;
    }
  }

  if (tag === 'MATH') {
    out.push(` ${mathNodeToText(el)} `);
    return;
  }

  const latexAttr =
    el.getAttribute('data-latex') || el.getAttribute('data-tex') || el.getAttribute('data-equation-content');
  if (latexAttr) {
    out.push(` $${latexAttr.trim()}$ `);
    return;
  }

  if (tag === 'IMG') {
    out.push(imgToText(el));
    return;
  }

  if (tag === 'SELECT') {
    if (opts.onSelect) out.push(opts.onSelect(el));
    return;
  }

  if (tag === 'BR') {
    out.push('\n');
    return;
  }

  if (!isVisibleElement(el)) return;

  if (tag === 'SUP' || tag === 'SUB') {
    const subOut = [];
    for (const c of el.childNodes) walkDom(c, subOut, opts);
    const val = subOut.join('').replace(/\s+/g, ' ').trim();
    if (val && !(tag === 'SUP' && el.querySelector('a') && /^\[?\d+\]?$/.test(val))) {
      out.push(`${tag === 'SUP' ? '^' : '_'}${val.length > 1 ? `(${val})` : val}`);
    }
    return;
  }

  const isBlock = BLOCK_TAGS.has(tag);
  if (isBlock) out.push('\n');
  if (tag === 'TD' || tag === 'TH') out.push(' | ');
  for (const c of el.childNodes) walkDom(c, out, opts);
  if (isBlock) out.push('\n');
}

export function extractCleanText(root, opts = {}) {
  if (!root) return '';
  const out = [];
  walkDom(root, out, opts);
  return out
    .join('')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function setNativeValue(el, value) {
  const ownSet = Object.getOwnPropertyDescriptor(el, 'value')?.set;
  const proto = Object.getPrototypeOf(el);
  const protoSet = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (protoSet && ownSet !== protoSet) protoSet.call(el, value);
  else if (ownSet) ownSet.call(el, value);
  else el.value = value;
}

export function cleanOptionText(el) {
  if (!el) return '';
  return extractCleanText(el.querySelector('.option-text') || el)
    .replace(/\s*\n\s*/g, ' ')
    .replace(/^\(?[A-Za-z][.)]\s*/, '')
    .trim();
}

export function findLabelForInput(card, input) {
  return (
    (input.id ? card.querySelector(`label[for="${CSS.escape(input.id)}"]`) : null) ||
    input.closest('.option-label, label') ||
    input.parentElement
  );
}

export function findOptionContainers(card) {
  let els = Array.from(card.querySelectorAll('.option-label, label, button[class*="option"]'));
  if (els.length === 0) {
    els = Array.from(card.querySelectorAll('div.option, li[class*="option"], div[class*="choice"]'));
  }
  return els.filter((el) => !els.some((other) => other !== el && other.contains(el)));
}

export function buildOptionMeta(el, idx, fallbackText = '') {
  const indexLetter = String.fromCharCode(65 + idx);
  const rawLetter = el?.querySelector('.option-letter, [class*="letter"]')?.innerText || '';
  return {
    letter: rawLetter.replace(/[^A-Za-z0-9]/g, '').toUpperCase() || indexLetter,
    indexLetter,
    text: cleanOptionText(el) || fallbackText,
  };
}

export function matchOptionIndices(optionsMeta, letters, answerText, isMulti) {
  const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanLetters = (letters || [])
    .map((l) => (l || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase())
    .filter(Boolean);
  const matched = new Set();

  if (cleanLetters.length) {
    optionsMeta.forEach((opt, i) => {
      if (cleanLetters.includes(opt.letter)) matched.add(i);
    });
    if (matched.size === 0) {
      optionsMeta.forEach((opt, i) => {
        if (cleanLetters.includes(opt.indexLetter)) matched.add(i);
      });
    }
    if (matched.size > 0) return matched;
  }

  const targets = (isMulti ? (answerText || '').split(';') : [answerText || '']).map(norm).filter(Boolean);
  targets.forEach((t) => {
    const exactIdx = optionsMeta.findIndex((o) => norm(o.text) === t);
    if (exactIdx !== -1) {
      matched.add(exactIdx);
      return;
    }
    let bestIdx = -1;
    let bestLen = 0;
    optionsMeta.forEach((o, i) => {
      const ot = norm(o.text);
      if (ot.length >= 3 && (t.includes(ot) || ot.includes(t)) && ot.length > bestLen) {
        bestIdx = i;
        bestLen = ot.length;
      }
    });
    if (bestIdx !== -1) matched.add(bestIdx);
  });

  return matched;
}

export function matchDropdownOption(selectEl, targetText) {
  const clean = (targetText || '').trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (!clean) return null;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const opts = Array.from(selectEl.options).filter((o) => (o.text || '').trim());

  return (
    opts.find((o) => o.text.trim().toLowerCase() === clean) ||
    opts.find((o) => (o.value || '').trim().toLowerCase() === clean) ||
    opts.find((o) => norm(o.text) && norm(o.text) === norm(clean)) ||
    opts
      .filter((o) => norm(o.text).length >= 2 && (norm(clean).includes(norm(o.text)) || norm(o.text).includes(norm(clean))))
      .sort((a, b) => b.text.length - a.text.length)[0] ||
    null
  );
}

export function findSharedPassage(card, questionText) {
  try {
    const candidates = Array.from(
      document.querySelectorAll(
        '[class*="passage"], [id*="passage"], [class*="stimulus"], [class*="reading-text"], [class*="case-study"], [class*="shared-stem"], .text_only_question'
      )
    ).filter(
      (el) =>
        !el.contains(card) &&
        !card.contains(el) &&
        el.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING &&
        !el.querySelector('input[type="radio"], input[type="checkbox"], select')
    );

    for (let i = candidates.length - 1; i >= 0; i--) {
      const txt = extractCleanText(candidates[i]);
      if (txt.length < 150) continue;
      const mentionsPassage =
        /\b(passage|text|author|paragraph|line \d+|according to|story|poem|extract|excerpt|article|writer|narrator|speaker)\b/i.test(
          questionText
        );
      const interveningCards = Array.from(
        document.querySelectorAll('.question-card, article[id^="card_"], div.display_question, div[id^="question_"]')
      ).filter(
        (other) =>
          other !== card &&
          !other.contains(card) &&
          !card.contains(other) &&
          candidates[i].compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING &&
          other.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING
      );
      if (mentionsPassage || interveningCards.length === 0) return txt.slice(0, 12000);
    }
  } catch (err) {
    console.warn('[Passage Finder] failed:', err);
  }
  return '';
}

function hasInteractiveControls(el) {
  if (!el || !(el instanceof Element)) return false;
  return !!el.querySelector(
    'input[type="radio"], input[type="checkbox"], select, textarea, input[type="text"], .option, .option-label, label, [class*="answer"], [class*="choice"]'
  );
}

export function findQuestionCard(target) {
  if (!target || !(target instanceof Element)) return null;
  let card = target.closest(
    'div.display_question, div[id^="question_"].question, div[id^="question_"], .question-card, article[id^="card_"], div[class*="question-card"], fieldset[class*="question"], div.quiz_sortable'
  );
  if (!card) {
    card = target.closest(
      'div[class*="question"]:not([class*="text"]):not([class*="title"]):not([class*="body"]):not([class*="prompt"]):not([class*="content"]):not([class*="holder"]):not([class*="name"])'
    );
  }
  if (!card || !hasInteractiveControls(card)) {
    let cur = card && card.parentElement ? card.parentElement : target.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (
        hasInteractiveControls(cur) &&
        (cur.id?.toLowerCase().includes('question') ||
          cur.className?.toString().toLowerCase().includes('question') ||
          cur.tagName === 'ARTICLE' ||
          cur.tagName === 'FIELDSET')
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
  }
  return card || target.closest('.question-card, article[id^="card_"], div[class*="question-card"], div[class*="question"]');
}

export function findAllQuestionCards() {
  const cards = Array.from(
    document.querySelectorAll(
      'div.display_question, div[id^="question_"], .question-card, article[id^="card_"], div[class*="question-card"], fieldset[class*="question"], div.quiz_sortable'
    )
  ).filter((el) => !el.closest('[data-agy-btn-host]') && hasInteractiveControls(el) && isVisibleElement(el));
  return cards.filter((card) => !cards.some((other) => other !== card && card.contains(other)));
}

export function extractQuestionFromCard(card, index = 0) {
  const selects = Array.from(card.querySelectorAll('select'));
  const qTextEl = card.querySelector('.question-text, .question_text');
  const numEl = card.querySelector('.question-number-badge, [class*="number"]');
  const number = (numEl?.innerText || '').replace(/[^0-9]/g, '') || String(index + 1);

  if (selects.length > 0) {
    const dropdowns = selects.map((sel, idx) => {
      const opts = Array.from(sel.options)
        .filter((o) => !(o.value === '' || /^\s*(--|\[?\s*(select|choose) )/i.test(o.text)))
        .map((o) => (o.text || '').trim())
        .filter(Boolean);
      return { index: idx, name: sel.name || `dropdown_${idx}`, options: opts };
    });
    const q = extractCleanText(qTextEl && qTextEl.contains(selects[0]) ? qTextEl : card, {
      onSelect: (sel) => ` [Blank ${selects.indexOf(sel) + 1}] `,
    });
    return {
      id: card.id || `q_${index + 1}`,
      number,
      question: q,
      passage: findSharedPassage(card, q),
      type: 'dropdown',
      dropdowns,
      options: dropdowns.map((d, i) => ({ label: `Blank ${i + 1}`, text: d.options.join(' | ') })),
    };
  }

  const inputs = Array.from(card.querySelectorAll('input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]'));
  let optionEls = [];
  let options = [];

  if (inputs.length > 0) {
    optionEls = inputs.map((inp) => findLabelForInput(card, inp));
    options = inputs.map((inp, idx) => {
      const lbl = optionEls[idx];
      const letter = (lbl?.querySelector('.option-letter, [class*="letter"]')?.innerText || '').replace(/[^A-Za-z]/g, '');
      return {
        label: letter || String.fromCharCode(65 + idx),
        text: cleanOptionText(lbl) || inp.value || '',
      };
    });
  } else {
    optionEls = findOptionContainers(card);
    options = optionEls.map((el, idx) => {
      const letter = (el.querySelector('.option-letter, [class*="letter"]')?.innerText || '').replace(/[^A-Za-z]/g, '');
      return {
        label: letter || String.fromCharCode(65 + idx),
        text: cleanOptionText(el),
      };
    });
  }
  options = options.filter((o) => o.text);

  const optionSet = new Set(optionEls.filter(Boolean));
  const question = qTextEl ? extractCleanText(qTextEl) : extractCleanText(card, { skip: (el) => optionSet.has(el) });
  const hasTextField = !!card.querySelector('.text-input-field, input[type="text"], input[type="number"], input:not([type]), textarea');
  const lower = (card.innerText || '').toLowerCase();
  const isMultiHint =
    !!card.querySelector('.multi-option-input, input[type="checkbox"], [role="checkbox"]') ||
    lower.includes('select all') ||
    lower.includes('multiple choices') ||
    lower.includes('more than one');

  return {
    id: card.id || `q_${index + 1}`,
    number,
    question,
    passage: findSharedPassage(card, question),
    options,
    type: hasTextField && options.length === 0 ? 'short' : isMultiHint ? 'multi' : 'mcq',
    isMultiHint,
  };
}

function updateExternalProgressBars(totalFallback = 14) {
  try {
    const answeredEl = document.getElementById('answeredCount');
    const totalEl = document.getElementById('totalQuestionsCount');
    const barEl = document.getElementById('progressBar');
    const pctEl = document.getElementById('progressPercentage');
    if (answeredEl && totalEl) {
      const count = document.querySelectorAll('.question-card.answered').length;
      answeredEl.textContent = count;
      const total = parseInt(totalEl.textContent) || totalFallback;
      const pct = Math.round((count / total) * 100);
      if (barEl) barEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${pct}%`;
    }
  } catch {}
}

export function applyAnswerToCard(card, result) {
  const applied = [];
  const selects = Array.from(card.querySelectorAll('select'));
  const dropdownAnswers =
    Array.isArray(result.dropdownAnswers) && result.dropdownAnswers.length > 0
      ? result.dropdownAnswers
      : typeof result.answerText === 'string' && result.answerText.includes('➔')
      ? result.answerText.split('➔').map((s) => s.trim())
      : null;

  if (selects.length > 0 && Array.isArray(dropdownAnswers) && dropdownAnswers.length > 0) {
    dropdownAnswers.forEach((ans, idx) => {
      const sel = selects[idx];
      if (!sel || !ans) return;
      const match = matchDropdownOption(sel, ans);
      if (match) {
        setNativeValue(sel, match.value);
        sel.selectedIndex = match.index;
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        applied.push({ type: 'select', el: sel, index: match.index, text: (match.text || '').trim() });
      }
    });
    card.classList.add('answered');
    updateExternalProgressBars();
    return applied;
  }

  const letters =
    Array.isArray(result.correctOptions) && result.correctOptions.length > 0
      ? result.correctOptions
      : result.correctOption
      ? [result.correctOption]
      : [];
  const isMulti = result.isMultiSelect || letters.length > 1 || !!card.querySelector('.multi-option-input');
  const inputs = Array.from(
    card.querySelectorAll('input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]')
  );

  if (inputs.length > 0 && letters.length > 0) {
    const labels = inputs.map((inp) => findLabelForInput(card, inp));
    const matched = matchOptionIndices(
      inputs.map((inp, idx) => buildOptionMeta(labels[idx], idx, inp.value)),
      letters,
      result.answerText,
      isMulti
    );

    inputs.forEach((inp, idx) => {
      const lbl = labels[idx];
      const hit = matched.has(idx);
      if (hit) applied.push({ type: 'input', el: inp, label: lbl });

      if (inp.type === 'checkbox') {
        if (hit) {
          if (!inp.checked) try { inp.click(); } catch {}
          inp.checked = true;
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          inp.dispatchEvent(new Event('change', { bubbles: true }));
          lbl?.classList.add('is-selected');
        } else {
          if (!isMulti && inp.checked) {
            try { inp.click(); } catch {}
            inp.checked = false;
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            inp.dispatchEvent(new Event('change', { bubbles: true }));
          }
          lbl?.classList.remove('is-selected');
        }
      } else if (hit) {
        if (!inp.checked) try { inp.click(); } catch {}
        inp.checked = true;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        lbl?.classList.add('is-selected');
      } else {
        inp.checked = false;
        lbl?.classList.remove('is-selected');
      }
    });
  } else if (letters.length > 0) {
    const containers = findOptionContainers(card);
    const matched = matchOptionIndices(
      containers.map((c, idx) => buildOptionMeta(c, idx)),
      letters,
      result.answerText,
      isMulti
    );
    containers.forEach((c, idx) => {
      if (matched.has(idx)) {
        c.classList.add('is-selected');
        try { c.click(); } catch {}
      } else {
        c.classList.remove('is-selected');
      }
    });
  } else if (result.answerText) {
    const textInput = card.querySelector('.text-input-field, input[type="text"], input:not([type]), textarea');
    if (textInput) {
      setNativeValue(textInput, result.answerText);
      textInput.dispatchEvent(new Event('input', { bubbles: true }));
      textInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  card.classList.add('answered');
  updateExternalProgressBars();
  return applied;
}

export function autoFillAllQuestions(questions) {
  if (!Array.isArray(questions)) return 0;
  let filled = 0;
  const cards = Array.from(
    document.querySelectorAll('.question-card, article[id^="card_"], div[class*="question-card"], div[class*="question"]')
  );
  const filteredCards = cards.filter((c) => !cards.some((other) => other !== c && c.contains(other)));

  questions.forEach((q, idx) => {
    const normQ = (q.question || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const numOnly = String(q.number || `Q#${idx + 1}`).replace(/[^0-9]/g, '');

    let card = filteredCards.find((c) => {
      const t = extractCleanText(c.querySelector('.question-text, .question_text, h3, h4, p') || c)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      return t && normQ && (normQ.includes(t) || t.includes(normQ));
    });

    if (!card && numOnly) {
      card = filteredCards.find((c) => {
        const badge = c.querySelector('.question-number-badge, [class*="number"]');
        return badge ? badge.innerText.replace(/[^0-9]/g, '') === numOnly : c.id && c.id.endsWith(numOnly);
      });
    }
    if (!card && filteredCards[idx]) card = filteredCards[idx];
    if (!card) return;

    const applied = applyAnswerToCard(card, q);
    if (applied.length > 0 || card.classList.contains('answered')) filled++;
  });

  updateExternalProgressBars(filteredCards.length || questions.length);
  return filled;
}

export function applyAnswerByBoundingRect(rect, result) {
  try {
    const controls = Array.from(
      document.querySelectorAll('input, textarea, select, [role="radio"], [role="checkbox"]')
    ).filter((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.width > 0 &&
        r.height > 0 &&
        r.left >= rect.x - 20 &&
        r.right <= rect.x + rect.width + 20 &&
        r.top >= rect.y - 20 &&
        r.bottom <= rect.y + rect.height + 20
      );
    });
    if (controls.length === 0) return false;

    const selects = controls.filter((c) => c.tagName === 'SELECT');
    const dropdownAnswers =
      Array.isArray(result.dropdownAnswers) && result.dropdownAnswers.length > 0
        ? result.dropdownAnswers
        : typeof result.answerText === 'string' && result.answerText.includes('➔')
        ? result.answerText.split('➔').map((s) => s.trim())
        : null;

    if (selects.length > 0 && Array.isArray(dropdownAnswers) && dropdownAnswers.length > 0) {
      selects.forEach((sel, idx) => {
        const ans = dropdownAnswers[idx];
        if (!ans) return;
        const m = matchDropdownOption(sel, ans);
        if (m) {
          setNativeValue(sel, m.value);
          sel.selectedIndex = m.index;
          sel.dispatchEvent(new Event('input', { bubbles: true }));
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
      return true;
    }

    const letters =
      Array.isArray(result.correctOptions) && result.correctOptions.length > 0
        ? result.correctOptions
        : result.correctOption
        ? [result.correctOption]
        : [];
    const choiceEls = controls.filter(
      (c) => c.type === 'radio' || c.type === 'checkbox' || c.getAttribute('role') === 'radio' || c.getAttribute('role') === 'checkbox'
    );
    const textEls = controls.filter(
      (c) => (c.type === 'text' || !c.type || c.tagName === 'TEXTAREA') && c.type !== 'radio' && c.type !== 'checkbox'
    );

    let ok = false;
    if (choiceEls.length > 0) {
      const matched = matchOptionIndices(
        choiceEls.map((el, idx) => buildOptionMeta(el.closest('label') || el.parentElement, idx, el.value)),
        letters,
        result.answerText,
        result.isMultiSelect || letters.length > 1
      );
      choiceEls.forEach((el, idx) => {
        if (matched.has(idx)) {
          el.click();
          if (el.type === 'checkbox' || el.type === 'radio') {
            el.checked = true;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
          ok = true;
        }
      });
    } else if (textEls.length > 0 && result.answerText) {
      textEls.forEach((el) => {
        setNativeValue(el, result.answerText);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        ok = true;
      });
    }
    return ok;
  } catch (err) {
    console.warn('[Snip Bounding AutoFill Error]:', err);
    return false;
  }
}

export async function scrollAndCollectPage() {
  const prevY = window.scrollY;
  await new Promise((resolve) => {
    const total = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      document.body.offsetHeight
    );
    const step = Math.min((window.innerHeight || 800) * 0.75, 500);
    let y = 0;
    const iv = setInterval(() => {
      y += step;
      window.scrollTo({ top: y, behavior: 'smooth' });
      if (y >= total) {
        clearInterval(iv);
        resolve();
      }
    }, 100);
    setTimeout(() => {
      clearInterval(iv);
      resolve();
    }, 4500);
  });
  await new Promise((r) => setTimeout(r, 300));
  const cards = findAllQuestionCards();
  const extractedQuestions = cards.map((card, i) => extractQuestionFromCard(card, i)).filter((q) => q.question);
  const fullText = extractCleanText(document.body, {
    onSelect: (sel) =>
      ` [Blank: ${Array.from(sel.options)
        .filter((o) => !(o.value === '' || /^\s*(--|\[?\s*(select|choose) )/i.test(o.text)))
        .map((o) => o.text.trim())
        .filter(Boolean)
        .join(' | ')}] `,
  });
  window.scrollTo({ top: prevY, behavior: 'smooth' });
  return {
    success: true,
    title: document.title || 'Untitled Document',
    url: window.location.href,
    fullText,
    extractedQuestions,
  };
}

// Track active selection / editable element for Insert / Replace with confirmation
let lastEditableEl = null;
let lastEditableSelection = { start: 0, end: 0 };
let lastDomRange = null;

export function startSelectionTracker() {
  document.addEventListener(
    'selectionchange',
    () => {
      const active = document.activeElement;
      if (
        active &&
        !isExtensionNode(active) &&
        (active.tagName === 'TEXTAREA' ||
          (active.tagName === 'INPUT' && /^(text|search|email|url|tel|)$/i.test(active.type)) ||
          active.isContentEditable)
      ) {
        lastEditableEl = active;
        if (typeof active.selectionStart === 'number') {
          lastEditableSelection = { start: active.selectionStart, end: active.selectionEnd };
        }
      }
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && sel.toString().trim()) {
        const anchor = sel.anchorNode?.parentElement;
        if (anchor && !isExtensionNode(anchor)) {
          lastDomRange = sel.getRangeAt(0).cloneRange();
        }
      }
    },
    true
  );
}

export function getPageSelectionContext() {
  const sel = window.getSelection()?.toString()?.trim() || '';
  let inputSel = '';
  const active = document.activeElement;
  if (
    active &&
    !isExtensionNode(active) &&
    (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT') &&
    typeof active.selectionStart === 'number'
  ) {
    inputSel = active.value.slice(active.selectionStart, active.selectionEnd).trim();
  }
  return {
    title: document.title || 'Untitled Page',
    url: window.location.href,
    selection: inputSel || sel,
    pageText: extractCleanText(document.body).slice(0, 22000),
    hasEditableTarget: !!lastEditableEl && lastEditableEl.isConnected,
    hasDomSelection: !!lastDomRange,
  };
}

export function applyTextToPage({ mode = 'insert', text = '' }) {
  if (!text) return { success: false, error: 'Nothing to insert.' };

  if (lastEditableEl && lastEditableEl.isConnected) {
    lastEditableEl.focus();
    if (lastEditableEl.tagName === 'TEXTAREA' || lastEditableEl.tagName === 'INPUT') {
      const val = lastEditableEl.value || '';
      const start = mode === 'replace' ? lastEditableSelection.start : lastEditableSelection.end;
      const end = lastEditableSelection.end;
      const nextVal = val.slice(0, start) + text + val.slice(end);
      setNativeValue(lastEditableEl, nextVal);
      lastEditableEl.selectionStart = lastEditableEl.selectionEnd = start + text.length;
      lastEditableEl.dispatchEvent(new Event('input', { bubbles: true }));
      lastEditableEl.dispatchEvent(new Event('change', { bubbles: true }));
      return { success: true, target: 'input' };
    }
    if (lastEditableEl.isContentEditable) {
      if (lastDomRange) {
        const sel = window.getSelection();
        sel.removeAllRanges();
        if (mode === 'insert') {
          const collapsed = lastDomRange.cloneRange();
          collapsed.collapse(false);
          sel.addRange(collapsed);
        } else {
          sel.addRange(lastDomRange);
        }
      }
      document.execCommand('insertText', false, text);
      return { success: true, target: 'contentEditable' };
    }
  }

  // Try replacing selected DOM range if parent is editable
  if (lastDomRange) {
    const container =
      lastDomRange.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? lastDomRange.commonAncestorContainer
        : lastDomRange.commonAncestorContainer.parentElement;
    if (container && container.isContentEditable) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(lastDomRange);
      document.execCommand('insertText', false, text);
      return { success: true, target: 'contentEditable' };
    }
  }

  return {
    success: false,
    error: 'No editable field or cursor target focused on this page. Text copied to clipboard instead.',
  };
}
