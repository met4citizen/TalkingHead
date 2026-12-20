/**
* @class Turkish lip-sync processor
* @author Çiğdem Gökdaş
*/

class LipsyncTr {

  /**
  * @constructor
  */
  constructor() {
    // Turkish letters to visemes. Turkish spelling is phonetic, so this is
    // a direct letter-to-viseme mapping. The soft g 'ğ' has no viseme of its
    // own; it lengthens the preceding vowel (see wordsToVisemes).
    this.visemes = {
      'a': 'aa', 'â': 'aa', 'e': 'E', 'ı': 'I', 'i': 'I', 'î': 'I', 'y': 'I',
      'o': 'O', 'ö': 'O', 'u': 'U', 'ü': 'U', 'û': 'U', 'p': 'PP', 'b': 'PP',
      'm': 'PP', 'f': 'FF', 'v': 'FF', 'w': 'FF', 's': 'SS', 'z': 'SS',
      'x': 'SS', 'ş': 'CH', 'ç': 'CH', 'c': 'CH', 'j': 'CH', 't': 'DD',
      'd': 'DD', 'n': 'nn', 'l': 'nn', 'k': 'kk', 'g': 'kk', 'h': 'kk',
      'q': 'kk', 'r': 'RR'
    };

    // Vowel visemes (the ones that 'ğ' can lengthen)
    this.vowelVisemes = ['aa', 'E', 'I', 'O', 'U'];

    // Lowercase vowel letters (used for abbreviation detection)
    this.vowels = 'aeıioöuüâîû';

    // Viseme durations in relative unit (1=average)
    // Note: Hand-tuned. Every Turkish syllable has one clearly pronounced
    // vowel, so vowels are longer than consonants to let the mouth shape show.
    this.visemeDurations = {
      'aa': 1.35, 'E': 1.30, 'I': 1.15, 'O': 1.40, 'U': 1.30, 'PP': 1.00,
      'SS': 1.00, 'DD': 0.75, 'FF': 0.95, 'kk': 0.80, 'nn': 0.70,
      'RR': 0.65, 'CH': 1.00, 'sil': 1
    };

    // Pauses in relative units (1=average)
    this.specialDurations = { ' ': 1, ',': 3, '-':0.5 };

    // Turkish number words
    this.numbers = [
      'sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz',
      'dokuz'
    ];
    this.tens = [
      '', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen',
      'doksan'
    ];

    // Symbols to Turkish
    this.symbols = {
      '%': 'yüzde', '€': 'avro', '$': 'dolar', '₺': 'lira', '&': 've',
      '+': 'artı'
    };
    this.symbolsReg = /[%€$₺&\+]/g;

    // Names of the letters, used for spelling out abbreviations
    this.letterNames = {
      'a': 'a', 'b': 'be', 'c': 'ce', 'ç': 'çe', 'd': 'de', 'e': 'e',
      'f': 'fe', 'g': 'ge', 'ğ': 'yumuşak ge', 'h': 'he', 'ı': 'ı', 'i': 'i',
      'j': 'je', 'k': 'ke', 'l': 'le', 'm': 'me', 'n': 'ne', 'o': 'o',
      'ö': 'ö', 'p': 'pe', 'r': 're', 's': 'se', 'ş': 'şe', 't': 'te',
      'u': 'u', 'ü': 'ü', 'v': 've', 'y': 'ye', 'z': 'ze', 'q': 'kü',
      'w': 'çift ve', 'x': 'iks', 'â': 'a', 'î': 'i', 'û': 'u'
    };
  }

  /**
  * Convert a number below 1000 into Turkish words.
  * @param {number} n Integer, 0 < n < 1000
  * @return {string} The number in words, empty string for 0
  */
  _below1000(n) {
    const w = [];
    const h = Math.floor(n / 100);
    if ( h === 1 ) {
      w.push('yüz'); // Not "bir yüz"
    } else if ( h > 1 ) {
      w.push(this.numbers[h], 'yüz');
    }
    const t = Math.floor((n % 100) / 10);
    const o = n % 10;
    if ( t > 0 ) w.push(this.tens[t]);
    if ( o > 0 ) w.push(this.numbers[o]);
    return w.join(' ');
  }

  /**
  * Convert the number string into Turkish words. Integers only; a number
  * with leading zeros (e.g. "007") or more than 12 digits is read digit by
  * digit.
  * @param {string} x Number string
  * @return {string} The number in words in Turkish
  */
  numberToTurkishWords(x) {
    x = String(x);
    if ( !/^\d+$/.test(x) ) return x;
    if ( (x.length > 1 && x[0] === '0') || x.length > 12 ) {
      return [...x].map( d => this.numbers[d] ).join(' ');
    }
    let n = parseInt(x, 10);
    if ( n === 0 ) return this.numbers[0];
    const w = [];
    const groups = [
      [1000000000, 'milyar'], [1000000, 'milyon'], [1000, 'bin']
    ];
    for( const [z, name] of groups ) {
      if ( n < z ) continue;
      const d = Math.floor(n / z);
      n -= d * z;
      if ( z === 1000 && d === 1 ) {
        w.push(name); // Not "bir bin"
      } else {
        w.push(this._below1000(d), name); // But "bir milyon"
      }
    }
    if ( n > 0 ) w.push(this._below1000(n));
    return w.join(' ');
  }

  /**
  * Spell out abbreviations (e.g. TBMM) using the Turkish letter names.
  * Only all-uppercase tokens of 2-5 letters are considered, and only if
  * they are not likely to be pronounced as a word: no vowels, a two-letter
  * token that is not consonant+vowel (AB, AK, but not BU, VE, Mİ), or two
  * consonants at the start or at the end. For example NATO and ODTÜ are left
  * as they are. An apostrophe suffix ("ABD'de") is split off as a new word.
  * @param {string} s Text
  * @return {string} Text with abbreviations spelled out.
  */
  spellAbbreviations(s) {
    return s.replace(/(^|[^\p{L}\p{N}])(\p{Lu}{2,5})(?![\p{L}\p{N}])(['\u2019]?)/gu, (m, pre, t, apos) => {
      const c = [...t.toLocaleLowerCase('tr-TR')];
      const isV = c.map( x => this.vowels.includes(x) );
      const n = c.length;
      let spell;
      if ( !isV.includes(true) ) {
        spell = true;
      } else if ( n === 2 ) {
        spell = !(!isV[0] && isV[1]); // Not consonant+vowel (BU, VE, Mİ)
      } else {
        spell = (!isV[0] && !isV[1]) || (!isV[n-1] && !isV[n-2]);
      }
      if ( !spell ) return m;
      // A suffix apostrophe (ABD'de) becomes a word break
      return pre + c.map( x => this.letterNames[x] || x ).join(' ') + (apos ? ' ' : '');
    });
  }

  /**
  * Preprocess text:
  * - convert symbols to words
  * - convert numbers to words
  * - spell out abbreviations
  * - filter out characters that should be left unspoken
  * Note: The result is used both for TTS and for wordsToVisemes, so
  * the letter case is preserved.
  * Numbers: dots between digit groups are thousands separators ("1.000" is
  * 1000), a decimal comma is read as "virgül" followed by the decimals as a
  * number (leading zeros one by one, e.g. "3,05" is "üç virgül sıfır beş"),
  * and a dot between other digits is read as "nokta",
  * a minus sign before a number is read as "eksi". Ordinals ("1.") are
  * not handled.
  * @param {string} s Text
  * @return {string} Pre-processsed text.
  */
  preProcessText(s) {
    const num = '(\\d+(?:[.,]\\d+)*)';
    return this.spellAbbreviations(s.normalize('NFC')) // Before apostrophes are removed
      .replace(/[#_*\'\u2019\":;]/g,'')
      .replace(new RegExp(num + '\\s*%', 'g'), 'yüzde $1') // 50% -> yüzde 50
      .replace(new RegExp('%\\s*' + num, 'g'), 'yüzde $1') // %50 -> yüzde 50
      .replace( this.symbolsReg, (symbol) => {
        return ' ' + this.symbols[symbol] + ' ';
      })
      .replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1') // Thousands separator
      .replace(/(\d)\.(?=\d)/g, '$1 nokta ') // Decimal dot
      .replace(/(^|\s)-(?=\d)/g, '$1eksi ') // Negative numbers
      .replace(/(\d)\,(0*)(\d+)/g, (m, a, z, b) => { // Decimal comma
        return a + ' virgül ' + [...z].map( () => this.numbers[0] + ' ' ).join('') + b;
      })
      .replace(/\d+/g, this.numberToTurkishWords.bind(this)) // Numbers to words
      .replace(/\s{2,}/g,' ') // Only one repeating space
      .normalize('NFD').replace(/[\u0300-\u0305\u0309-\u0326\u0328-\u036f]/g, '').normalize('NFC') // Remove non-Turkish diacritics (keeps U+0306, U+0307, U+0308, U+0327)
      .trim();
  }

  /**
  * Convert words to Oculus LipSync Visemes and durations. There is no
  * viseme for the front rounded vowel 'ö', so it is given as 'U' and 'O'
  * at the same time, which makes the lips visibly rounded.
  * @param {string} w Words
  * @return {Object} Oculus LipSync Visemes and durations.
  */
  wordsToVisemes(w) {
    let o = { words: w, visemes: [], times: [], durations: [] };
    let t = 0;
    let prev = false; // Was the previous character a viseme letter?
    let blend = -1; // Index of the latest 'ö', which has a 'U' just before it

    // Lengthen the latest viseme (and the 'U' blended with it)
    const extend = (d) => {
      const last = o.visemes.length-1;
      o.durations[last] += d;
      if ( last === blend ) o.durations[last-1] += d;
      t += d;
    };

    const chars = [...w.normalize('NFC').toLocaleLowerCase('tr-TR')];
    for( let i=0; i<chars.length; i++ ) {
      const viseme = this.visemes[chars[i]];
      if ( viseme ) {
        if ( o.visemes.length && o.visemes[ o.visemes.length-1 ] === viseme ) {
          extend( 0.7 * (this.visemeDurations[viseme] || 1) );
        } else {
          const d = this.visemeDurations[viseme] || 1
          if ( chars[i] === 'ö' ) {
            o.visemes.push('U');
            o.times.push(t);
            o.durations.push( d );
            blend = o.visemes.length;
          }
          o.visemes.push(viseme);
          o.times.push(t);
          o.durations.push( d );
          t += d;
        }
        prev = true;
      } else if ( chars[i] === 'ğ' ) {
        // Soft g: no viseme, but lengthens the preceding vowel
        const last = o.visemes[ o.visemes.length-1 ];
        if ( prev && this.vowelVisemes.includes(last) ) {
          extend( 0.7 * (this.visemeDurations[last] || 1) );
        }
      } else {
        t += this.specialDurations[chars[i]] || 0;
        prev = false;
      }
    }

    return o;
  }

}

export { LipsyncTr };
