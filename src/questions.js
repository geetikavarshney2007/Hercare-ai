export const QUESTION_IDS = {
  SINCE_WHEN: 'sinceWhen',
  DIZZY: 'dizzy',
  PAIN: 'pain',
  PREGNANT: 'pregnant',
  BLEEDING: 'bleeding',
  PAD_EVERY_HOUR: 'padEveryHour',
  LARGE_CLOTS: 'largeClots',
  BLOATING_PATTERN: 'bloatingPattern',
};

const KEYWORD_GROUPS = {
  bleeding: {
    label: 'Bleeding',
    terms: [
      'bleeding',
      'bleed',
      'bleeds',
      'blood',
      'khoon',
      'khun',
      'rakt',
      'rakta',
      'खून',
      'रक्त',
      'रक्तस्राव',
      'ब्लीडिंग',
    ],
  },
  periods: {
    label: 'Periods',
    terms: [
      'periods',
      'period',
      'menstruation',
      'menstrual',
      'menses',
      'mahawari',
      'mahavari',
      'mahina',
      'maasik',
      'mc',
      'माहवारी',
      'महावारी',
      'पीरियड्स',
      'पीरियड',
      'मासिक',
      'महीना',
    ],
  },
  bloating: {
    label: 'Bloating',
    terms: [
      'pet phoolna',
      'pet phulna',
      'pet fulna',
      'pet phool',
      'pet phul',
      'pet ful',
      'pet bhari',
      'bloating',
      'bloated',
      'bloat',
      'afara',
      'पेट फूलना',
      'पेट फूल',
      'पेट में सूजन',
      'पेट भारी',
      'अफारा',
      'ब्लोटिंग',
    ],
  },
  pain: {
    label: 'Pain',
    terms: [
      'pain',
      'painful',
      'cramp',
      'cramps',
      'ache',
      'hurts',
      'dard',
      'dukhan',
      'दर्द',
      'ऐंठन',
      'दुखना',
    ],
  },
  dizzy: {
    label: 'Dizziness / Fainting',
    terms: [
      'dizziness',
      'dizzy',
      'fainting',
      'fainted',
      'faint',
      'lightheaded',
      'vertigo',
      'chakkar',
      'chakar',
      'behoshi',
      'behosh',
      'चक्कर',
      'बेहोशी',
      'बेहोश',
      'मूर्छा',
    ],
  },
  pregnant: {
    label: 'Pregnancy',
    terms: [
      'pregnant',
      'pregnancy',
      'garbhwati',
      'garbhvati',
      'garbh',
      'hamal',
      'pet se',
      'गर्भवती',
      'गर्भावस्था',
      'प्रेग्नेंट',
      'प्रेग्नेंसी',
      'गर्भ',
    ],
  },
};

const ASCII_TERM_REGEX = /^[a-z0-9\s]+$/i;
const PRE_CLAUSE_SPLIT_REGEX =
  /[,.;!?।\n]|(?:\b(?:but|and|with|however|whereas|although|lekin|magar|par|aur)\b)|(?:लेकिन|मगर|पर|और)/i;
const POST_CLAUSE_SPLIT_REGEX =
  /[,.;!?।\n]|(?:\b(?:but|and|with|however|whereas|although|lekin|magar|par|aur)\b)|(?:लेकिन|मगर|पर|और)/i;

const PRE_NEGATION_REGEX =
  /(?:^|[\s(])(?:no|not|without|never|none|nil|zero|nor|nahi|nahin|na|bina|नहीं|नहि|बिना|न)(?=$|[\s)])/i;
const POST_NEGATION_REGEX =
  /^\s*(?:is\s+not|are\s+not|isn't|aren't|nahi|nahin|na|nhi|नहीं|नहि|न)(?=$|[\s),.!?;।])/i;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTermPattern(term) {
  const escaped = escapeRegex(term).replace(/\s+/g, '\\s+');
  if (ASCII_TERM_REGEX.test(term)) {
    return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'gi');
  }
  return new RegExp(`(?<=^|[\\s,.;!?।()"'/-])${escaped}(?=$|[\\s,.;!?।()"'/-])`, 'gu');
}

function isMatchNegated(text, startIndex, endIndex) {
  const rawBefore = text.slice(Math.max(0, startIndex - 40), startIndex);
  const beforeParts = rawBefore.split(PRE_CLAUSE_SPLIT_REGEX);
  const localBefore = beforeParts[beforeParts.length - 1] || '';

  if (PRE_NEGATION_REGEX.test(localBefore)) {
    return true;
  }

  const rawAfter = text.slice(endIndex, Math.min(text.length, endIndex + 30));
  const afterParts = rawAfter.split(POST_CLAUSE_SPLIT_REGEX);
  const localAfter = afterParts[0] || '';

  if (POST_NEGATION_REGEX.test(localAfter)) {
    return true;
  }

  return false;
}

/**
 * Detects English, Hindi, and Hinglish symptom keywords while ignoring
 * simple negated mentions such as "no bleeding" or "bleeding nahi".
 */
export function detectKeywords(inputText = '') {
  const normalized = String(inputText).trim().toLowerCase();
  const result = {
    bleeding: false,
    periods: false,
    bloating: false,
    pain: false,
    dizzy: false,
    pregnant: false,
    matchedTerms: [],
  };

  if (!normalized) {
    return result;
  }

  const seenTerms = new Set();

  for (const [key, config] of Object.entries(KEYWORD_GROUPS)) {
    for (const term of config.terms) {
      const pattern = buildTermPattern(term);
      let match;

      while ((match = pattern.exec(normalized)) !== null) {
        const start = match.index;
        const end = start + match[0].length;
        if (!isMatchNegated(normalized, start, end)) {
          result[key] = true;
          if (!seenTerms.has(match[0])) {
            seenTerms.add(match[0]);
            result.matchedTerms.push(match[0]);
          }
          break;
        }
      }

      if (result[key]) {
        break;
      }
    }
  }

  return result;
}

export const QUESTIONS = [
  {
    id: QUESTION_IDS.SINCE_WHEN,
    prompt: 'Since when?',
    type: 'text',
    placeholder: 'e.g., 2 days ago, since this morning, 3 weeks',
    required: true,
    validationMessage: 'Please enter when this started.',
    summaryLabel: 'Started',
    alwaysAsk: true,
  },
  {
    id: QUESTION_IDS.DIZZY,
    prompt: 'Do you feel dizzy or have you fainted?',
    type: 'choice',
    options: ['Yes', 'No'],
    summaryLabel: 'Dizzy or fainted',
    alwaysAsk: true,
  },
  {
    id: QUESTION_IDS.PAIN,
    prompt: 'Do you have pain?',
    type: 'choice',
    options: ['No', 'Mild', 'Severe'],
    summaryLabel: 'Pain',
    alwaysAsk: true,
  },
  {
    id: QUESTION_IDS.PREGNANT,
    prompt: 'Are you or could you be pregnant?',
    type: 'choice',
    options: ['Yes', 'No'],
    summaryLabel: 'Pregnant or possibly pregnant',
    alwaysAsk: true,
  },
  {
    id: QUESTION_IDS.BLEEDING,
    prompt: 'Any bleeding?',
    type: 'choice',
    options: ['No', 'Normal period', 'Heavy or unusual'],
    summaryLabel: 'Bleeding',
    alwaysAsk: true,
  },
  {
    id: QUESTION_IDS.PAD_EVERY_HOUR,
    prompt: 'Are you soaking a pad every hour for several hours?',
    type: 'choice',
    options: ['Yes', 'No'],
    summaryLabel: 'Soaking a pad every hour',
    shouldAsk: (answers) => answers[QUESTION_IDS.BLEEDING] === 'Heavy or unusual',
  },
  {
    id: QUESTION_IDS.LARGE_CLOTS,
    prompt: 'Are you passing large clots?',
    type: 'choice',
    options: ['Yes', 'No'],
    summaryLabel: 'Passing large clots',
    shouldAsk: (answers) => answers[QUESTION_IDS.BLEEDING] === 'Heavy or unusual',
  },
  {
    id: QUESTION_IDS.BLOATING_PATTERN,
    prompt: 'Is it constant or does it come and go?',
    type: 'choice',
    options: ['Constant', 'Comes and goes'],
    helperText: 'About the bloating you mentioned.',
    summaryLabel: 'Bloating pattern',
    shouldAsk: (_answers, keywords) => Boolean(keywords?.bloating),
  },
];

/**
 * Returns the ordered list of follow-up questions applicable to the current
 * answers and detected keywords.
 */
export function getActiveQuestions(answers = {}, keywords = {}) {
  return QUESTIONS.filter((question) => {
    if (question.alwaysAsk) {
      return true;
    }
    return question.shouldAsk(answers, keywords);
  });
}

export function getKeywordLabels(keywords = {}) {
  return Object.entries(KEYWORD_GROUPS)
    .filter(([key]) => Boolean(keywords[key]))
    .map(([, config]) => config.label);
}
