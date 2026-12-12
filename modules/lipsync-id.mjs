/**
* @class Indonesian lip-sync processor
* @author ardihikaru
*/

class LipsyncId {

  /**
  * @constructor
  */
  constructor() {

    // Indonesian spelling (EYD) is phonetic: a letter is a sound, except for a
    // handful of digraphs, which are matched first, longest first.
    this.digraphs = {
      'ng': 'nn', // velar nasal, "dengan"; the tongue moves, the lips stay as for n
      'ny': 'nn', // palatal nasal, "nyanyi"
      'sy': 'CH', // "syukur", "masyarakat"
      'kh': 'kk', // "khusus", "akhir"
      'gh': 'kk', // "ghaib" (loanwords)
      'dj': 'CH', // old spelling "Djakarta"
      'tj': 'CH'  // old spelling "Tjirebon"
    };

    // Single letters to Oculus visemes. 'h' and a glottal 'k' are handled in
    // wordsToVisemes(): they take time but do not shape the mouth.
    this.visemes = {
      'a': 'aa', 'e': 'E', 'i': 'I', 'o': 'O', 'u': 'U',
      'b': 'PP', 'm': 'PP', 'p': 'PP',
      'f': 'FF', 'v': 'FF',
      'w': 'U',  // a rounded bilabial glide in Indonesian, not English/Finnish 'v'
      'y': 'I',  // palatal glide, "saya"
      'c': 'CH', 'j': 'CH', // "cuaca" /tʃ/, "jalan" /dʒ/
      'd': 'DD', 't': 'DD',
      's': 'SS', 'z': 'SS',
      'k': 'kk', 'g': 'kk', 'q': 'kk',
      'l': 'nn', 'n': 'nn',
      'r': 'RR'
    };
    this.vowels = 'aeiou';

    // Viseme durations in relative units (1=average). Measured: ElevenLabs
    // eleven_v3 character timestamps, two Indonesian voices (female and male)
    // reading the same 292-character paragraph; 374 word-internal units,
    // 10% trimmed mean, normalised to the mean unit (71 ms). 'FF' had no sample
    // and keeps 1; 'CH' (n=8) measured 1.67 and is capped at 1.3.
    this.visemeDurations = {
      'aa': 0.97, 'E': 0.71, 'I': 1.01, 'O': 1.00, 'U': 0.87, 'PP': 0.82,
      'SS': 1.00, 'DD': 0.83, 'FF': 1.00, 'kk': 0.83, 'nn': 1.09,
      'RR': 0.82, 'CH': 1.30, 'sil': 1
    };

    // Sounds with no mouth shape of their own: their time is added before the
    // next viseme. 'h' = breathy /h/, 'k?' = word-final or pre-consonant glottal
    // stop ("tidak", "rakyat").
    this.silentDurations = { 'h': 1.0, 'k?': 0.6 };

    // Pauses in relative units (1=average)
    this.specialDurations = { ' ': 1, ',': 3, '-': 0.5, '.': 3, '?': 3, '!': 3 };

    // Indonesian number words
    this.numbers = [
      'nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh',
      'delapan', 'sembilan', 'sepuluh', 'sebelas'
    ];

    // Symbols to Indonesian
    this.symbols = {
      '%': 'persen', '€': 'euro', '&': 'dan', '+': 'tambah', '$': 'dolar',
      '=': 'sama dengan', '@': 'et', '°': 'derajat', '/': 'per'
    };
    this.symbolsReg = /[%€&\+\$=@°\/]/g;

    // Common written abbreviations, read out in full
    this.abbreviations = {
      'yg': 'yang', 'dgn': 'dengan', 'tdk': 'tidak', 'utk': 'untuk',
      'dll': 'dan lain-lain', 'dsb': 'dan sebagainya', 'dst': 'dan seterusnya',
      'spt': 'seperti', 'krn': 'karena', 'sdh': 'sudah', 'blm': 'belum',
      'jl': 'jalan', 'no': 'nomor', 'tgl': 'tanggal', 'thn': 'tahun',
      'km': 'kilometer', 'kg': 'kilogram', 'cm': 'sentimeter', 'mm': 'milimeter',
      'jt': 'juta', 'rb': 'ribu', 'pk': 'pukul'
    };
    this.abbreviationsReg = new RegExp(
      '\\b(' + Object.keys(this.abbreviations).join('|') + ')\\b\\.?', 'gi'
    );
  }

  /**
  * Convert a non-negative integer into Indonesian words.
  * @param {number} n Integer
  * @return {string} The number in words in Indonesian
  */
  integerToIndonesianWords(n) {
    const rest = (m) => m ? ' ' + this.integerToIndonesianWords(m) : '';
    if ( n < 12 ) return this.numbers[n];
    if ( n < 20 ) return this.numbers[n - 10] + ' belas';
    if ( n < 100 ) return this.numbers[Math.floor(n / 10)] + ' puluh' + rest(n % 10);
    if ( n < 200 ) return 'seratus' + rest(n - 100);
    if ( n < 1000 ) return this.numbers[Math.floor(n / 100)] + ' ratus' + rest(n % 100);
    if ( n < 2000 ) return 'seribu' + rest(n - 1000);
    const scales = [[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']];
    for ( const [z, name] of scales ) {
      if ( n >= z ) {
        return this.integerToIndonesianWords(Math.floor(n / z)) + ' ' + name + rest(n % z);
      }
    }
    return String(n);
  }

  /**
  * Convert the number string into Indonesian words. Indonesian writes "1.500"
  * for one thousand five hundred and "2,5" for two and a half; the decimals are
  * read digit by digit ("dua koma tujuh lima").
  * @param {string} x Number string
  * @return {string} The number in words in Indonesian
  */
  numberToIndonesianWords(x) {
    let s = x.trim();
    let neg = '';
    if ( s.startsWith('-') ) { neg = 'minus '; s = s.slice(1); }
    if ( /^\d{1,3}(\.\d{3})+$/.test(s) ) s = s.replaceAll('.', ''); // thousands separators
    const [int, dec] = s.split(/[,.]/);
    const n = parseInt(int, 10);
    if ( isNaN(n) ) return x;
    let w = (n > 999999999999999) ? [...int].map( d => this.numbers[d] ).join(' ') : this.integerToIndonesianWords(n);
    if ( dec !== undefined && dec.length ) {
      w += ' koma ' + [...dec].map( d => this.numbers[d] ).join(' ');
    }
    return neg + w;
  }

  /**
  * Preprocess text:
  * - convert abbreviations, symbols and currency to words
  * - convert ordinals ("ke-2") and numbers to words
  * - filter out characters that should be left unspoken
  * @param {string} s Text
  * @return {string} Pre-processsed text.
  */
  preProcessText(s) {
    return s.replace(/[#_*\'\":;“”‘’]/g, '')
      .replace(/\bRp\.?\s?(-?\d[\d.,]*)/gi, (m, n) => n.replace(/[.,]$/, '') + ' rupiah' + (/[.,]$/.test(n) ? n.slice(-1) : ''))
      .replace(/\bke-?(\d+)\b/gi, (m, n) => n === '1' ? 'pertama' : 'ke' + this.numberToIndonesianWords(n))
      .replace(this.abbreviationsReg, (m, a) => this.abbreviations[a.toLowerCase()] || m)
      .replace(this.symbolsReg, (symbol) => ' ' + this.symbols[symbol] + ' ')
      .replace(/-?\d+(?:[.,]\d+)*/g, (m) => {
        // a trailing ".digits" of one or two places after a whole number is a decimal,
        // groups of exactly three are thousands
        return this.numberToIndonesianWords(m);
      })
      .normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC') // é -> e
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
  * Split one word into sound units. Exposed for calibration and tests.
  * @param {string} w Word (lower or upper case)
  * @return {Object[]} [{ v: viseme|null, silent: key|null, chars: n }]
  */
  wordToUnits(w) {
    const units = [];
    const c = [...w.toLowerCase()];
    for ( let i = 0; i < c.length; i++ ) {
      const two = c[i] + (c[i + 1] || '');
      if ( this.digraphs[two] ) {
        units.push({ v: this.digraphs[two], silent: null, chars: 2, i });
        i++;
        continue;
      }
      const ch = c[i];
      if ( ch === 'h' ) {
        units.push({ v: null, silent: 'h', chars: 1, i });
      } else if ( ch === 'k' && i > 0 && this.vowels.includes(c[i - 1]) &&
                  (i === c.length - 1 || !(this.vowels.includes(c[i + 1]) || c[i + 1] === 'h' || c[i + 1] === 'r' || c[i + 1] === 'l')) ) {
        // glottal stop: "tidak", "anak", "rakyat", "maklum" -- but not "bekerja"
        units.push({ v: null, silent: 'k?', chars: 1, i });
      } else if ( ch === 'x' ) {
        units.push({ v: 'kk', silent: null, chars: 0, i }, { v: 'SS', silent: null, chars: 1, i });
      } else if ( this.visemes[ch] ) {
        units.push({ v: this.visemes[ch], silent: null, chars: 1, i });
      } else {
        units.push({ v: null, silent: null, special: ch, chars: 1, i });
      }
    }
    return units;
  }

  /**
  * Convert words to Oculus LipSync Visemes and durations
  * @param {string} w Words
  * @return {Object} Oculus LipSync Visemes and durations.
  */
  wordsToVisemes(w) {
    const o = { words: w, visemes: [], times: [], durations: [] };
    let t = 0;
    let gap = false; // an 'h' or a glottal stop between two equal visemes keeps them apart ("mahal")
    for ( const u of this.wordToUnits(w) ) {
      if ( u.v ) {
        if ( !gap && o.visemes.length && o.visemes[o.visemes.length - 1] === u.v ) {
          const d = 0.7 * (this.visemeDurations[u.v] || 1);
          o.durations[o.durations.length - 1] += d;
          t += d;
        } else {
          const d = this.visemeDurations[u.v] || 1;
          o.visemes.push(u.v);
          o.times.push(t);
          o.durations.push(d);
          t += d;
        }
        gap = false;
      } else if ( u.silent ) {
        t += this.silentDurations[u.silent];
        gap = true;
      } else {
        t += this.specialDurations[u.special] || 0;
        gap = true;
      }
    }
    return o;
  }

}

export { LipsyncId };
