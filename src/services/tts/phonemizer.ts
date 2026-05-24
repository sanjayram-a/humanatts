/**
 * Advanced English Phonemizer for Kokoro TTS
 * Based on kokoro.js implementation with text normalization
 * https://github.com/hexgrad/kokoro/tree/main/kokoro.js
 */

// ============================================================
// NUMBER UTILITIES
// ============================================================

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/**
 * Convert a number to words (up to 999,999,999,999)
 */
function numberToWords(n: number): string {
  if (n === 0) return 'zero';
  if (n < 0) return 'negative ' + numberToWords(-n);
  
  if (n < 20) return ONES[n];
  if (n < 100) {
    return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  }
  if (n < 1000) {
    return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + numberToWords(n % 100) : '');
  }
  if (n < 1000000) {
    return numberToWords(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + numberToWords(n % 1000) : '');
  }
  if (n < 1000000000) {
    return numberToWords(Math.floor(n / 1000000)) + ' million' + (n % 1000000 ? ' ' + numberToWords(n % 1000000) : '');
  }
  return numberToWords(Math.floor(n / 1000000000)) + ' billion' + (n % 1000000000 ? ' ' + numberToWords(n % 1000000000) : '');
}

/**
 * Split a number for natural reading (e.g., "1984" -> "nineteen eighty-four")
 */
function splitNum(s: string): string {
  // Handle decimal numbers
  if (s.includes('.')) {
    const [intPart, decPart] = s.split('.');
    const intWords = splitNum(intPart);
    const decWords = decPart.split('').map(d => ONES[parseInt(d)] || d).join(' ');
    return `${intWords} point ${decWords}`;
  }
  
  const n = parseInt(s);
  if (isNaN(n)) return s;
  
  // Year-like numbers (1000-2099)
  if (n >= 1000 && n <= 2099) {
    const century = Math.floor(n / 100);
    const year = n % 100;
    if (year === 0) {
      return numberToWords(century) + ' hundred';
    }
    if (year < 10) {
      return numberToWords(century) + ' oh ' + numberToWords(year);
    }
    return numberToWords(century) + ' ' + numberToWords(year);
  }
  
  return numberToWords(n);
}

/**
 * Convert decimal numbers with point reading
 */
function pointNum(s: string): string {
  const parts = s.split('.');
  if (parts.length !== 2) return splitNum(s);
  
  const intPart = splitNum(parts[0]);
  const decPart = parts[1].split('').map(d => {
    const n = parseInt(d);
    return isNaN(n) ? d : ONES[n] || 'zero';
  }).join(' ');
  
  return `${intPart} point ${decPart}`;
}

/**
 * Convert currency amounts
 */
function flipMoney(s: string): string {
  // Remove currency symbol and commas
  const clean = s.replace(/[$£€¥,]/g, '');
  const parts = clean.split('.');
  
  const currency = s.startsWith('$') ? 'dollar' : 
                   s.startsWith('£') ? 'pound' :
                   s.startsWith('€') ? 'euro' :
                   s.startsWith('¥') ? 'yen' : 'dollar';
  
  const dollars = parseInt(parts[0]) || 0;
  const cents = parts.length > 1 ? parseInt(parts[1].padEnd(2, '0').slice(0, 2)) : 0;
  
  let result = '';
  if (dollars > 0) {
    result = numberToWords(dollars) + ' ' + currency + (dollars !== 1 ? 's' : '');
  }
  if (cents > 0) {
    if (result) result += ' and ';
    const centWord = currency === 'pound' ? 'pence' : 'cents';
    result += numberToWords(cents) + ' ' + centWord;
  }
  
  return result || 'zero ' + currency + 's';
}

// ============================================================
// TEXT NORMALIZATION
// ============================================================

/**
 * Common abbreviations
 */
const ABBREVIATIONS: Record<string, string> = {
  'mr.': 'mister',
  'mrs.': 'missus',
  'ms.': 'miss',
  'dr.': 'doctor',
  'prof.': 'professor',
  'jr.': 'junior',
  'sr.': 'senior',
  'vs.': 'versus',
  'etc.': 'etcetera',
  'i.e.': 'that is',
  'e.g.': 'for example',
  'a.m.': 'A M',
  'p.m.': 'P M',
  'st.': 'street',
  'ave.': 'avenue',
  'blvd.': 'boulevard',
  'rd.': 'road',
  'ft.': 'feet',
  'lb.': 'pounds',
  'oz.': 'ounces',
  'inc.': 'incorporated',
  'ltd.': 'limited',
  'co.': 'company',
  'corp.': 'corporation',
  'dept.': 'department',
  'gov.': 'governor',
  'jan.': 'January',
  'feb.': 'February',
  'mar.': 'March',
  'apr.': 'April',
  'jun.': 'June',
  'jul.': 'July',
  'aug.': 'August',
  'sep.': 'September',
  'sept.': 'September',
  'oct.': 'October',
  'nov.': 'November',
  'dec.': 'December',
};

/**
 * Normalize text for TTS
 */
export function normalizeText(text: string): string {
  // Normalize unicode quotes and special chars
  text = text.replace(/['']/g, "'");
  text = text.replace(/[""]/g, '"');
  text = text.replace(/…/g, '...');
  text = text.replace(/—/g, ', ');
  text = text.replace(/–/g, ' to ');
  text = text.replace(/\s+/g, ' ');
  
  // Handle abbreviations (case insensitive)
  for (const [abbr, full] of Object.entries(ABBREVIATIONS)) {
    const regex = new RegExp(abbr.replace('.', '\\.'), 'gi');
    text = text.replace(regex, full);
  }
  
  // Handle currency ($X.XX, £X.XX, €X.XX)
  text = text.replace(/[$£€¥][\d,]+(?:\.\d{1,2})?/g, (match) => flipMoney(match));
  
  // Handle percentages
  text = text.replace(/(\d+(?:\.\d+)?)\s*%/g, (_, num) => pointNum(num) + ' percent');
  
  // Handle ordinal numbers (1st, 2nd, 3rd, etc.)
  text = text.replace(/\b(\d+)(?:st|nd|rd|th)\b/gi, (_, num) => {
    const n = parseInt(num);
    const ordinals = ['zeroth', 'first', 'second', 'third', 'fourth', 'fifth', 
      'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth',
      'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth',
      'eighteenth', 'nineteenth', 'twentieth'];
    if (n < 20) return ordinals[n];
    if (n < 100 && n % 10 === 0) return TENS[n / 10] + 'ieth';
    if (n < 100) return TENS[Math.floor(n / 10)] + ' ' + ordinals[n % 10];
    return numberToWords(n); // Fallback for larger numbers
  });
  
  // Handle time (12:30, 3:45 PM)
  text = text.replace(/\b(\d{1,2}):(\d{2})(?:\s*(AM|PM|am|pm|a\.m\.|p\.m\.))?\b/g, 
    (_, hour, min, period) => {
      const h = parseInt(hour);
      const m = parseInt(min);
      let result = numberToWords(h);
      if (m === 0) {
        result += " o'clock";
      } else if (m < 10) {
        result += ' oh ' + numberToWords(m);
      } else {
        result += ' ' + numberToWords(m);
      }
      if (period) {
        result += ' ' + period.replace('.', '').toUpperCase().split('').join(' ');
      }
      return result;
    });
  
  // Handle dates (MM/DD/YYYY or DD/MM/YYYY formats)
  text = text.replace(/\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/g, (_, m, d, y) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    const month = parseInt(m);
    const day = parseInt(d);
    const year = y.length === 2 ? '20' + y : y;
    if (month >= 1 && month <= 12) {
      return months[month - 1] + ' ' + numberToWords(day) + ', ' + splitNum(year);
    }
    return splitNum(m) + ' ' + splitNum(d) + ' ' + splitNum(year);
  });
  
  // Handle standalone numbers with commas (1,234,567)
  text = text.replace(/\b\d{1,3}(?:,\d{3})+\b/g, (match) => {
    const num = parseInt(match.replace(/,/g, ''));
    return numberToWords(num);
  });
  
  // Handle regular numbers
  text = text.replace(/\b\d+(?:\.\d+)?\b/g, (match) => {
    if (match.includes('.')) {
      return pointNum(match);
    }
    return splitNum(match);
  });
  
  // Handle common symbols
  text = text.replace(/&/g, ' and ');
  text = text.replace(/@/g, ' at ');
  text = text.replace(/#(\w+)/g, 'hashtag $1');
  text = text.replace(/\+/g, ' plus ');
  text = text.replace(/=/g, ' equals ');
  
  // Clean up extra spaces
  text = text.replace(/\s+/g, ' ').trim();
  
  return text;
}

// ============================================================
// PHONEME DICTIONARY
// ============================================================

// Extended phoneme vocabulary from Kokoro model (espeak-ng IPA format)
const PHONEME_DICT: Record<string, string> = {
  // Articles & Determiners
  'the': 'ðə',
  'a': 'ə',
  'an': 'ən',
  'this': 'ðˈɪs',
  'that': 'ðˈæt',
  'these': 'ðˈiːz',
  'those': 'ðˈoʊz',
  'some': 'sˈʌm',
  'any': 'ˈɛni',
  'no': 'nˈoʊ',
  'every': 'ˈɛvɹi',
  'each': 'ˈiːtʃ',
  'all': 'ˈɔːl',
  'both': 'bˈoʊθ',
  'either': 'ˈiːðəɹ',
  'neither': 'nˈiːðəɹ',
  
  // Pronouns
  'i': 'ˈaɪ',
  'you': 'jˈuː',
  'he': 'hˈiː',
  'she': 'ʃˈiː',
  'it': 'ˈɪt',
  'we': 'wˈiː',
  'they': 'ðˈeɪ',
  'me': 'mˈiː',
  'him': 'hˈɪm',
  'her': 'hˈɜːɹ',
  'us': 'ˈʌs',
  'them': 'ðˈɛm',
  'my': 'mˈaɪ',
  'your': 'jˈɔːɹ',
  'his': 'hˈɪz',
  'its': 'ˈɪts',
  'our': 'ˈaʊɹ',
  'their': 'ðˈɛɹ',
  'mine': 'mˈaɪn',
  'yours': 'jˈɔːɹz',
  'hers': 'hˈɜːɹz',
  'ours': 'ˈaʊɹz',
  'theirs': 'ðˈɛɹz',
  'myself': 'maɪsˈɛlf',
  'yourself': 'jɔːɹsˈɛlf',
  'himself': 'hɪmsˈɛlf',
  'herself': 'hɜːɹsˈɛlf',
  'itself': 'ɪtsˈɛlf',
  'ourselves': 'aʊɹsˈɛlvz',
  'themselves': 'ðɛmsˈɛlvz',
  'who': 'hˈuː',
  'what': 'wˈʌt',
  'which': 'wˈɪtʃ',
  'whom': 'hˈuːm',
  'whose': 'hˈuːz',
  
  // Verbs - Be
  'be': 'bˈiː',
  'am': 'ˈæm',
  'is': 'ˈɪz',
  'are': 'ˈɑːɹ',
  'was': 'wˈʌz',
  'were': 'wˈɜːɹ',
  'been': 'bˈɪn',
  'being': 'bˈiːɪŋ',
  
  // Verbs - Have
  'have': 'hˈæv',
  'has': 'hˈæz',
  'had': 'hˈæd',
  'having': 'hˈævɪŋ',
  
  // Verbs - Do
  'do': 'dˈuː',
  'does': 'dˈʌz',
  'did': 'dˈɪd',
  'done': 'dˈʌn',
  'doing': 'dˈuːɪŋ',
  
  // Modal Verbs
  'will': 'wˈɪl',
  'would': 'wˈʊd',
  'shall': 'ʃˈæl',
  'should': 'ʃˈʊd',
  'can': 'kˈæn',
  'could': 'kˈʊd',
  'may': 'mˈeɪ',
  'might': 'mˈaɪt',
  'must': 'mˈʌst',
  'ought': 'ˈɔːt',
  
  // Common Verbs
  'go': 'ɡˈoʊ',
  'goes': 'ɡˈoʊz',
  'went': 'wˈɛnt',
  'gone': 'ɡˈɔːn',
  'going': 'ɡˈoʊɪŋ',
  'get': 'ɡˈɛt',
  'gets': 'ɡˈɛts',
  'got': 'ɡˈɑːt',
  'gotten': 'ɡˈɑːtən',
  'getting': 'ɡˈɛtɪŋ',
  'make': 'mˈeɪk',
  'makes': 'mˈeɪks',
  'made': 'mˈeɪd',
  'making': 'mˈeɪkɪŋ',
  'come': 'kˈʌm',
  'comes': 'kˈʌmz',
  'came': 'kˈeɪm',
  'coming': 'kˈʌmɪŋ',
  'take': 'tˈeɪk',
  'takes': 'tˈeɪks',
  'took': 'tˈʊk',
  'taken': 'tˈeɪkən',
  'taking': 'tˈeɪkɪŋ',
  'see': 'sˈiː',
  'sees': 'sˈiːz',
  'saw': 'sˈɔː',
  'seen': 'sˈiːn',
  'seeing': 'sˈiːɪŋ',
  'know': 'nˈoʊ',
  'knows': 'nˈoʊz',
  'knew': 'njˈuː',
  'known': 'nˈoʊn',
  'knowing': 'nˈoʊɪŋ',
  'think': 'θˈɪŋk',
  'thinks': 'θˈɪŋks',
  'thought': 'θˈɔːt',
  'thinking': 'θˈɪŋkɪŋ',
  'say': 'sˈeɪ',
  'says': 'sˈɛz',
  'said': 'sˈɛd',
  'saying': 'sˈeɪɪŋ',
  'give': 'ɡˈɪv',
  'gives': 'ɡˈɪvz',
  'gave': 'ɡˈeɪv',
  'given': 'ɡˈɪvən',
  'giving': 'ɡˈɪvɪŋ',
  'want': 'wˈɑːnt',
  'wants': 'wˈɑːnts',
  'wanted': 'wˈɑːntɪd',
  'wanting': 'wˈɑːntɪŋ',
  'like': 'lˈaɪk',
  'likes': 'lˈaɪks',
  'liked': 'lˈaɪkt',
  'liking': 'lˈaɪkɪŋ',
  'look': 'lˈʊk',
  'looks': 'lˈʊks',
  'looked': 'lˈʊkt',
  'looking': 'lˈʊkɪŋ',
  'use': 'jˈuːz',
  'uses': 'jˈuːzɪz',
  'used': 'jˈuːzd',
  'using': 'jˈuːzɪŋ',
  'find': 'fˈaɪnd',
  'finds': 'fˈaɪndz',
  'found': 'fˈaʊnd',
  'finding': 'fˈaɪndɪŋ',
  'tell': 'tˈɛl',
  'tells': 'tˈɛlz',
  'told': 'tˈoʊld',
  'telling': 'tˈɛlɪŋ',
  'ask': 'ˈæsk',
  'asks': 'ˈæsks',
  'asked': 'ˈæskt',
  'asking': 'ˈæskɪŋ',
  'work': 'wˈɜːɹk',
  'works': 'wˈɜːɹks',
  'worked': 'wˈɜːɹkt',
  'working': 'wˈɜːɹkɪŋ',
  'seem': 'sˈiːm',
  'seems': 'sˈiːmz',
  'seemed': 'sˈiːmd',
  'seeming': 'sˈiːmɪŋ',
  'feel': 'fˈiːl',
  'feels': 'fˈiːlz',
  'felt': 'fˈɛlt',
  'feeling': 'fˈiːlɪŋ',
  'try': 'tɹˈaɪ',
  'tries': 'tɹˈaɪz',
  'tried': 'tɹˈaɪd',
  'trying': 'tɹˈaɪɪŋ',
  'leave': 'lˈiːv',
  'leaves': 'lˈiːvz',
  'left': 'lˈɛft',
  'leaving': 'lˈiːvɪŋ',
  'call': 'kˈɔːl',
  'calls': 'kˈɔːlz',
  'called': 'kˈɔːld',
  'calling': 'kˈɔːlɪŋ',
  
  // Prepositions
  'in': 'ˈɪn',
  'on': 'ˈɑːn',
  'at': 'ˈæt',
  'to': 'tˈuː',
  'for': 'fˈɔːɹ',
  'with': 'wˈɪð',
  'by': 'bˈaɪ',
  'from': 'fɹˈʌm',
  'of': 'ˈʌv',
  'about': 'əbˈaʊt',
  'into': 'ˈɪntʊ',
  'through': 'θɹˈuː',
  'over': 'ˈoʊvəɹ',
  'under': 'ˈʌndəɹ',
  'between': 'bɪtwˈiːn',
  'after': 'ˈæftəɹ',
  'before': 'bɪfˈɔːɹ',
  'above': 'əbˈʌv',
  'below': 'bɪlˈoʊ',
  'behind': 'bɪhˈaɪnd',
  'beside': 'bɪsˈaɪd',
  'around': 'əɹˈaʊnd',
  'against': 'əɡˈɛnst',
  'during': 'dˈʊɹɪŋ',
  'without': 'wɪðˈaʊt',
  'within': 'wɪðˈɪn',
  'upon': 'əpˈɑːn',
  'toward': 'tˈoʊwəɹd',
  'towards': 'tˈoʊwəɹdz',
  'across': 'əkɹˈɔːs',
  'along': 'əlˈɔːŋ',
  'among': 'əmˈʌŋ',
  'beyond': 'biːˈɑːnd',
  
  // Conjunctions
  'and': 'ˈænd',
  'but': 'bˈʌt',
  'or': 'ˈɔːɹ',
  'if': 'ˈɪf',
  'when': 'wˈɛn',
  'where': 'wˈɛɹ',
  'while': 'wˈaɪl',
  'although': 'ɔːlðˈoʊ',
  'because': 'bɪkˈʌz',
  'since': 'sˈɪns',
  'unless': 'ənlˈɛs',
  'until': 'əntˈɪl',
  'so': 'sˈoʊ',
  'as': 'ˈæz',
  'than': 'ðˈæn',
  'whether': 'wˈɛðəɹ',
  'however': 'haʊˈɛvəɹ',
  'therefore': 'ðˈɛɹfɔːɹ',
  
  // Adverbs
  'not': 'nˈɑːt',
  'very': 'vˈɛɹi',
  'just': 'dʒˈʌst',
  'only': 'ˈoʊnli',
  'also': 'ˈɔːlsoʊ',
  'well': 'wˈɛl',
  'even': 'ˈiːvən',
  'still': 'stˈɪl',
  'already': 'ɔːlɹˈɛdi',
  'always': 'ˈɔːlweɪz',
  'never': 'nˈɛvəɹ',
  'often': 'ˈɔːfən',
  'sometimes': 'sˈʌmtaɪmz',
  'usually': 'jˈuːʒuːəli',
  'really': 'ɹˈiːli',
  'actually': 'ˈæktʃuːəli',
  'probably': 'pɹˈɑːbəbli',
  'maybe': 'mˈeɪbiː',
  'perhaps': 'pəɹhˈæps',
  'certainly': 'sˈɜːɹtənli',
  'definitely': 'dˈɛfɪnɪtli',
  'absolutely': 'ˈæbsəluːtli',
  'completely': 'kəmplˈiːtli',
  'exactly': 'ɪɡzˈæktli',
  'almost': 'ˈɔːlmoʊst',
  'quite': 'kwˈaɪt',
  'rather': 'ɹˈæðəɹ',
  'enough': 'ɪnˈʌf',
  'too': 'tˈuː',
  'much': 'mˈʌtʃ',
  'more': 'mˈɔːɹ',
  'most': 'mˈoʊst',
  'less': 'lˈɛs',
  'least': 'lˈiːst',
  'again': 'əɡˈɛn',
  'now': 'nˈaʊ',
  'then': 'ðˈɛn',
  'here': 'hˈɪɹ',
  'there': 'ðˈɛɹ',
  'today': 'tədˈeɪ',
  'tomorrow': 'təmˈɑːɹoʊ',
  'yesterday': 'jˈɛstəɹdeɪ',
  'soon': 'sˈuːn',
  'later': 'lˈeɪtəɹ',
  'early': 'ˈɜːɹli',
  'late': 'lˈeɪt',
  'fast': 'fˈæst',
  'slowly': 'slˈoʊli',
  'quickly': 'kwˈɪkli',
  'suddenly': 'sˈʌdənli',
  'together': 'təɡˈɛðəɹ',
  'alone': 'əlˈoʊn',
  'away': 'əwˈeɪ',
  'back': 'bˈæk',
  'forward': 'fˈɔːɹwəɹd',
  'outside': 'aʊtsˈaɪd',
  'inside': 'ɪnsˈaɪd',
  'upstairs': 'ˈʌpstɛɹz',
  'downstairs': 'ˈdaʊnstɛɹz',
  'everywhere': 'ˈɛvɹiweɹ',
  'anywhere': 'ˈɛniweɹ',
  'somewhere': 'sˈʌmweɹ',
  'nowhere': 'nˈoʊweɹ',
  
  // Common Adjectives
  'good': 'ɡˈʊd',
  'bad': 'bˈæd',
  'new': 'njˈuː',
  'old': 'ˈoʊld',
  'great': 'ɡɹˈeɪt',
  'little': 'lˈɪtəl',
  'small': 'smˈɔːl',
  'big': 'bˈɪɡ',
  'large': 'lˈɑːɹdʒ',
  'long': 'lˈɔːŋ',
  'short': 'ʃˈɔːɹt',
  'high': 'hˈaɪ',
  'low': 'lˈoʊ',
  'young': 'jˈʌŋ',
  'right': 'ɹˈaɪt',
  'wrong': 'ɹˈɔːŋ',
  'true': 'tɹˈuː',
  'false': 'fˈɔːls',
  'important': 'ɪmpˈɔːɹtənt',
  'different': 'dˈɪfɹənt',
  'same': 'sˈeɪm',
  'other': 'ˈʌðəɹ',
  'another': 'ənˈʌðəɹ',
  'own': 'ˈoʊn',
  'first': 'fˈɜːɹst',
  'last': 'lˈæst',
  'next': 'nˈɛkst',
  'few': 'fjˈuː',
  'many': 'mˈɛni',
  'several': 'sˈɛvəɹəl',
  'whole': 'hˈoʊl',
  'full': 'fˈʊl',
  'empty': 'ˈɛmpti',
  'easy': 'ˈiːzi',
  'hard': 'hˈɑːɹd',
  'difficult': 'dˈɪfɪkʌlt',
  'simple': 'sˈɪmpəl',
  'possible': 'pˈɑːsɪbəl',
  'available': 'əvˈeɪləbəl',
  'sure': 'ʃˈʊɹ',
  'able': 'ˈeɪbəl',
  'ready': 'ɹˈɛdi',
  'open': 'ˈoʊpən',
  'closed': 'klˈoʊzd',
  'free': 'fɹˈiː',
  'clear': 'klˈɪɹ',
  'special': 'spˈɛʃəl',
  'real': 'ɹˈiːl',
  'nice': 'nˈaɪs',
  'happy': 'hˈæpi',
  'sad': 'sˈæd',
  'beautiful': 'bjˈuːtɪfʊl',
  'wonderful': 'wˈʌndəɹfʊl',
  'amazing': 'əmˈeɪzɪŋ',
  'interesting': 'ˈɪntɹɛstɪŋ',
  'perfect': 'pˈɜːɹfɪkt',
  
  // Common Nouns
  'time': 'tˈaɪm',
  'year': 'jˈɪɹ',
  'people': 'pˈiːpəl',
  'way': 'wˈeɪ',
  'day': 'dˈeɪ',
  'man': 'mˈæn',
  'woman': 'wˈʊmən',
  'child': 'tʃˈaɪld',
  'children': 'tʃˈɪldɹən',
  'world': 'wˈɜːɹld',
  'life': 'lˈaɪf',
  'hand': 'hˈænd',
  'part': 'pˈɑːɹt',
  'place': 'plˈeɪs',
  'case': 'kˈeɪs',
  'week': 'wˈiːk',
  'company': 'kˈʌmpəni',
  'system': 'sˈɪstəm',
  'program': 'pɹˈoʊɡɹæm',
  'question': 'kwˈɛstʃən',
  'government': 'ɡˈʌvəɹnmənt',
  'number': 'nˈʌmbəɹ',
  'night': 'nˈaɪt',
  'point': 'pˈɔɪnt',
  'home': 'hˈoʊm',
  'water': 'wˈɔːtəɹ',
  'room': 'ɹˈuːm',
  'mother': 'mˈʌðəɹ',
  'area': 'ˈɛɹiə',
  'money': 'mˈʌni',
  'story': 'stˈɔːɹi',
  'fact': 'fˈækt',
  'month': 'mˈʌnθ',
  'lot': 'lˈɑːt',
  'study': 'stˈʌdi',
  'book': 'bˈʊk',
  'eye': 'ˈaɪ',
  'job': 'dʒˈɑːb',
  'word': 'wˈɜːɹd',
  'business': 'bˈɪznɪs',
  'issue': 'ˈɪʃuː',
  'side': 'sˈaɪd',
  'kind': 'kˈaɪnd',
  'head': 'hˈɛd',
  'house': 'hˈaʊs',
  'service': 'sˈɜːɹvɪs',
  'friend': 'fɹˈɛnd',
  'father': 'fˈɑːðəɹ',
  'power': 'pˈaʊəɹ',
  'hour': 'ˈaʊɹ',
  'game': 'ɡˈeɪm',
  'line': 'lˈaɪn',
  'end': 'ˈɛnd',
  'member': 'mˈɛmbəɹ',
  'law': 'lˈɔː',
  'car': 'kˈɑːɹ',
  'city': 'sˈɪti',
  'community': 'kəmjˈuːnɪti',
  'name': 'nˈeɪm',
  'president': 'pɹˈɛzɪdənt',
  'team': 'tˈiːm',
  'minute': 'mˈɪnɪt',
  'idea': 'aɪdˈiːə',
  'body': 'bˈɑːdi',
  'information': 'ɪnfəɹmˈeɪʃən',
  'level': 'lˈɛvəl',
  'face': 'fˈeɪs',
  
  // Greetings & Common Phrases
  'hello': 'həlˈoʊ',
  'hi': 'hˈaɪ',
  'hey': 'hˈeɪ',
  'goodbye': 'ɡʊdbˈaɪ',
  'bye': 'bˈaɪ',
  'yes': 'jˈɛs',
  'yeah': 'jˈæ',
  'please': 'plˈiːz',
  'thank': 'θˈæŋk',
  'thanks': 'θˈæŋks',
  'sorry': 'sˈɔːɹi',
  'excuse': 'ɪkskjˈuːz',
  'okay': 'oʊkˈeɪ',
  'ok': 'oʊkˈeɪ',
  'welcome': 'wˈɛlkəm',
  
  // Numbers (spelled out)
  'zero': 'zˈɪɹoʊ',
  'one': 'wˈʌn',
  'two': 'tˈuː',
  'three': 'θɹˈiː',
  'four': 'fˈɔːɹ',
  'five': 'fˈaɪv',
  'six': 'sˈɪks',
  'seven': 'sˈɛvən',
  'eight': 'ˈeɪt',
  'nine': 'nˈaɪn',
  'ten': 'tˈɛn',
  'eleven': 'ɪlˈɛvən',
  'twelve': 'twˈɛlv',
  'thirteen': 'θɜːɹtˈiːn',
  'fourteen': 'fˈɔːɹtiːn',
  'fifteen': 'fˈɪftiːn',
  'sixteen': 'sˈɪkstiːn',
  'seventeen': 'sˈɛvəntiːn',
  'eighteen': 'ˈeɪtiːn',
  'nineteen': 'nˈaɪntiːn',
  'twenty': 'twˈɛnti',
  'thirty': 'θˈɜːɹti',
  'forty': 'fˈɔːɹti',
  'fifty': 'fˈɪfti',
  'sixty': 'sˈɪksti',
  'seventy': 'sˈɛvənti',
  'eighty': 'ˈeɪti',
  'ninety': 'nˈaɪnti',
  'hundred': 'hˈʌndɹɪd',
  'thousand': 'θˈaʊzənd',
  'million': 'mˈɪljən',
  'billion': 'bˈɪljən',
  
  // Time-related
  'second': 'sˈɛkənd',
  'seconds': 'sˈɛkəndz',
  'minutes': 'mˈɪnɪts',
  'hours': 'ˈaʊɹz',
  'days': 'dˈeɪz',
  'weeks': 'wˈiːks',
  'months': 'mˈʌnθs',
  'years': 'jˈɪɹz',
  'morning': 'mˈɔːɹnɪŋ',
  'afternoon': 'æftəɹnˈuːn',
  'evening': 'ˈiːvnɪŋ',
  'tonight': 'tənˈaɪt',
  
  // Tech terms
  'text': 'tˈɛkst',
  'speech': 'spˈiːtʃ',
  'voice': 'vˈɔɪs',
  'audio': 'ˈɔːdioʊ',
  'video': 'vˈɪdioʊ',
  'model': 'mˈɑːdəl',
  'app': 'ˈæp',
  'phone': 'fˈoʊn',
  'computer': 'kəmpjˈuːtəɹ',
  'internet': 'ˈɪntəɹnɛt',
  'website': 'wˈɛbsaɪt',
  'email': 'ˈiːmeɪl',
  'data': 'dˈeɪtə',
  'file': 'fˈaɪl',
  'software': 'sˈɔːftwɛɹ',
  'download': 'dˈaʊnloʊd',
  'upload': 'ˈʌploʊd',
  'online': 'ˈɑːnlaɪn',
  'offline': 'ˈɔːflaɪn',
  
  // Contractions
  "i'm": 'ˈaɪm',
  "i've": 'ˈaɪv',
  "i'll": 'ˈaɪl',
  "i'd": 'ˈaɪd',
  "you're": 'jˈɔːɹ',
  "you've": 'jˈuːv',
  "you'll": 'jˈuːl',
  "you'd": 'jˈuːd',
  "he's": 'hˈiːz',
  "he'll": 'hˈiːl',
  "he'd": 'hˈiːd',
  "she's": 'ʃˈiːz',
  "she'll": 'ʃˈiːl',
  "she'd": 'ʃˈiːd',
  "it's": 'ˈɪts',
  "it'll": 'ˈɪtəl',
  "we're": 'wˈɪɹ',
  "we've": 'wˈiːv',
  "we'll": 'wˈiːl',
  "we'd": 'wˈiːd',
  "they're": 'ðˈɛɹ',
  "they've": 'ðˈeɪv',
  "they'll": 'ðˈeɪl',
  "they'd": 'ðˈeɪd',
  "that's": 'ðˈæts',
  "there's": 'ðˈɛɹz',
  "here's": 'hˈɪɹz',
  "what's": 'wˈʌts',
  "who's": 'hˈuːz',
  "let's": 'lˈɛts',
  "don't": 'dˈoʊnt',
  "doesn't": 'dˈʌzənt',
  "didn't": 'dˈɪdənt',
  "won't": 'wˈoʊnt',
  "wouldn't": 'wˈʊdənt',
  "can't": 'kˈænt',
  "couldn't": 'kˈʊdənt',
  "shouldn't": 'ʃˈʊdənt',
  "isn't": 'ˈɪzənt',
  "aren't": 'ˈɑːɹənt',
  "wasn't": 'wˈʌzənt',
  "weren't": 'wˈɜːɹənt',
  "haven't": 'hˈævənt',
  "hasn't": 'hˈæzənt',
  "hadn't": 'hˈædənt',
};

// ============================================================
// PHONEMIZATION
// ============================================================

/**
 * Basic phonemization for words not in dictionary
 */
function basicPhonemize(word: string): string {
  if (!word) return '';
  
  let result = '';
  let i = 0;
  
  while (i < word.length) {
    const remaining = word.slice(i);
    
    // Trigraphs
    if (remaining.startsWith('tch')) {
      result += 'tʃ';
      i += 3;
    } else if (remaining.startsWith('dge')) {
      result += 'dʒ';
      i += 3;
    } else if (remaining.startsWith('ght')) {
      result += 't';
      i += 3;
    }
    // Digraphs - consonants
    else if (remaining.startsWith('th')) {
      result += (i === 0) ? 'θ' : 'ð';
      i += 2;
    } else if (remaining.startsWith('sh')) {
      result += 'ʃ';
      i += 2;
    } else if (remaining.startsWith('ch')) {
      result += 'tʃ';
      i += 2;
    } else if (remaining.startsWith('ng')) {
      result += 'ŋ';
      i += 2;
    } else if (remaining.startsWith('ph')) {
      result += 'f';
      i += 2;
    } else if (remaining.startsWith('wh')) {
      result += 'w';
      i += 2;
    } else if (remaining.startsWith('ck')) {
      result += 'k';
      i += 2;
    } else if (remaining.startsWith('gh')) {
      // Silent or 'f' sound at end
      if (i > 0) {
        result += '';
      }
      i += 2;
    } else if (remaining.startsWith('kn')) {
      result += 'n';
      i += 2;
    } else if (remaining.startsWith('wr')) {
      result += 'ɹ';
      i += 2;
    } else if (remaining.startsWith('mb') && i + 2 === word.length) {
      result += 'm';
      i += 2;
    }
    // Digraphs - vowels
    else if (remaining.startsWith('ee') || remaining.startsWith('ea')) {
      result += 'iː';
      i += 2;
    } else if (remaining.startsWith('oo')) {
      result += 'uː';
      i += 2;
    } else if (remaining.startsWith('ou') || remaining.startsWith('ow')) {
      result += 'aʊ';
      i += 2;
    } else if (remaining.startsWith('oi') || remaining.startsWith('oy')) {
      result += 'ɔɪ';
      i += 2;
    } else if (remaining.startsWith('ai') || remaining.startsWith('ay')) {
      result += 'eɪ';
      i += 2;
    } else if (remaining.startsWith('au') || remaining.startsWith('aw')) {
      result += 'ɔː';
      i += 2;
    } else if (remaining.startsWith('er') || remaining.startsWith('ur') || remaining.startsWith('ir')) {
      result += 'ɜːɹ';
      i += 2;
    } else if (remaining.startsWith('ar')) {
      result += 'ɑːɹ';
      i += 2;
    } else if (remaining.startsWith('or')) {
      result += 'ɔːɹ';
      i += 2;
    } else if (remaining.startsWith('ew')) {
      result += 'juː';
      i += 2;
    } else if (remaining.startsWith('ie')) {
      result += 'iː';
      i += 2;
    }
    // Single letters
    else {
      const char = word[i].toLowerCase();
      const phoneme = singleLetterToPhoneme(char, word, i);
      result += phoneme;
      i++;
    }
  }
  
  // Add primary stress to first syllable if not present
  if (result.length > 2 && !result.includes('ˈ')) {
    const vowelPattern = /[ɑɐɒæəɘɚɛɜɝɞɨɪʊʌɔoeiuaː]/;
    const match = result.match(vowelPattern);
    if (match && match.index !== undefined) {
      result = result.slice(0, match.index) + 'ˈ' + result.slice(match.index);
    }
  }
  
  return result;
}

/**
 * Convert single letter to phoneme with context awareness
 */
function singleLetterToPhoneme(char: string, word: string, index: number): string {
  const isEnd = index === word.length - 1;
  const nextChar = word[index + 1]?.toLowerCase();
  const prevChar = word[index - 1]?.toLowerCase();
  
  // Context-dependent mappings
  switch (char) {
    case 'a':
      if (nextChar === 'l' && word[index + 2]?.toLowerCase() === 'l') return 'ɔː';
      return 'æ';
    case 'c':
      if (nextChar === 'e' || nextChar === 'i' || nextChar === 'y') return 's';
      return 'k';
    case 'e':
      if (isEnd && word.length > 2) return ''; // Silent e at end
      return 'ɛ';
    case 'g':
      if (nextChar === 'e' || nextChar === 'i' || nextChar === 'y') return 'dʒ';
      return 'ɡ';
    case 'i':
      return 'ɪ';
    case 'o':
      return 'ɑ';
    case 's':
      // Voiced s between vowels or at end after voiced consonant
      if (isEnd && /[bdglmnrvz]/.test(prevChar || '')) return 'z';
      return 's';
    case 'u':
      return 'ʌ';
    case 'x':
      return 'ks';
    case 'y':
      if (index === 0) return 'j';
      return 'i';
    default:
      return LETTER_TO_PHONEME[char] || char;
  }
}

const LETTER_TO_PHONEME: Record<string, string> = {
  'b': 'b',
  'd': 'd',
  'f': 'f',
  'h': 'h',
  'j': 'dʒ',
  'k': 'k',
  'l': 'l',
  'm': 'm',
  'n': 'n',
  'p': 'p',
  'q': 'k',
  'r': 'ɹ',
  't': 't',
  'v': 'v',
  'w': 'w',
  'z': 'z',
};

/**
 * Main phonemization function
 */
export function phonemize(text: string): string {
  // First normalize the text
  const normalized = normalizeText(text);
  
  // Split into words while preserving punctuation
  const tokens = normalized.match(/[\w']+|[.,!?;:\-"()]/g) || [];
  
  const phonemized = tokens.map(token => {
    const cleanToken = token.toLowerCase().replace(/[.,!?;:\-"()]/g, '');
    
    // Check dictionary first
    if (PHONEME_DICT[cleanToken]) {
      return PHONEME_DICT[cleanToken];
    }
    
    // Check if it's just punctuation
    if (/^[.,!?;:\-"()]+$/.test(token)) {
      // Convert punctuation to prosodic markers
      switch (token) {
        case '.':
        case '!':
        case '?':
          return '.'; // Sentence boundary
        case ',':
        case ';':
        case ':':
          return ','; // Pause
        case '-':
          return ''; // Ignore hyphens
        default:
          return '';
      }
    }
    
    // Try to find word in dictionary with apostrophe variations
    if (token.includes("'")) {
      const withApostrophe = token.toLowerCase();
      if (PHONEME_DICT[withApostrophe]) {
        return PHONEME_DICT[withApostrophe];
      }
    }
    
    // Fall back to basic phonemization
    return basicPhonemize(cleanToken);
  });
  
  // Join with spaces and clean up
  let result = phonemized.join(' ');
  
  // Clean up multiple spaces and spaces before punctuation
  result = result.replace(/\s+/g, ' ');
  result = result.replace(/\s+([.,])/g, '$1');
  result = result.trim();
  
  return result;
}

/**
 * Split text into sentences for chunk processing
 */
export function splitIntoSentences(text: string): string[] {
  // Split on sentence-ending punctuation while keeping the punctuation
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];
  
  return sentences
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

/**
 * Estimate token count for a text (rough approximation)
 */
export function estimateTokens(text: string): number {
  const normalized = normalizeText(text);
  const words = normalized.split(/\s+/).length;
  // Rough estimate: each word becomes ~3-5 phoneme tokens
  return words * 4;
}
