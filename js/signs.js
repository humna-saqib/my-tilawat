// The page that explains every sign in the Quran text. word: [surah, ayah, word] is heard alone. ayah: [surah, ayah] is heard whole.
export const GROUPS = [
  ['Short sounds', 'short', [
    { sign: 'بَ', name: 'Zabar', ur: 'زبر', read: 'ba', en: 'A short "a" sound. The mark is above the letter. Say it quickly.', urdu: 'حرف کے اوپر۔ مختصر آواز، جلدی پڑھیں۔', word: [2, 29, 3] },
    { sign: 'بِ', name: 'Zer', ur: 'زیر', read: 'bi', en: 'A short "i" sound, like "sit". The mark is below the letter.', urdu: 'حرف کے نیچے۔ مختصر آواز، جلدی پڑھیں۔', word: [2, 15, 3] },
    { sign: 'بُ', name: 'Pesh', ur: 'پیش', read: 'bu', en: 'A short "u" sound, like "put". The mark is above the letter.', urdu: 'حرف کے اوپر۔ ہونٹ گول کر کے مختصر آواز۔', word: [7, 43, 26] }]],
  ['Stopping and doubling a letter', 'letter', [
    { sign: 'بْ', name: 'Jazm', ur: 'جزم', read: 'b', en: 'The letter has no vowel. Close on it and join it to the letter before.', urdu: 'حرف پر کوئی حرکت نہیں۔ پچھلے حرف سے ملا کر پڑھیں۔', word: [2, 151, 15] },
    { sign: 'بّ', name: 'Tashdeed', ur: 'تشدید', read: 'bb', en: 'The letter is doubled. Press on it, then say its vowel.', urdu: 'حرف دو بار پڑھا جاتا ہے، ذرا زور دے کر۔', word: [1, 2, 3] }]],
  ['Tanween: an n sound at the end', 'tanween', [
    { sign: 'بً', name: 'Do zabar', ur: 'دو زبر', read: 'ban', en: 'Zabar with an "n" sound after it.', urdu: 'زبر کے بعد نون کی آواز۔', word: [4, 18, 23] },
    { sign: 'بٍ', name: 'Do zer', ur: 'دو زیر', read: 'bin', en: 'Zer with an "n" sound after it.', urdu: 'زیر کے بعد نون کی آواز۔', word: [2, 29, 18] },
    { sign: 'بٌ', name: 'Do pesh', ur: 'دو پیش', read: 'bun', en: 'Pesh with an "n" sound after it.', urdu: 'پیش کے بعد نون کی آواز۔', word: [90, 7, 5] },
    { sign: 'بࣰ بࣱ', name: 'Uneven tanween', ur: 'آگے پیچھے تنوین', en: 'When the two marks are not lined up, the "n" is not said fully. It blends into the next letter or is said softly through the nose.', urdu: 'جب دونوں نشان برابر نہ ہوں تو نون اگلے حرف میں مل جاتا ہے یا ناک میں ہلکا پڑھا جاتا ہے۔', ayah: [111, 3] },
    { sign: 'نۢ بٌۢ', name: 'Small meem', ur: 'چھوٹی میم', en: 'Change the "n" sound to "m". This happens before the letter ب.', urdu: 'نون کی آواز میم میں بدل جاتی ہے۔ یہ ب سے پہلے ہوتا ہے۔', word: [2, 31, 10] }]],
  ['Long sounds', 'long', [
    { sign: 'بَا', name: 'Alif after zabar', ur: 'الف مدہ', read: 'baa', en: 'A long "aa". Hold it for 2 counts.', urdu: 'زبر کے بعد الف۔ آواز دو حرکت تک لمبی کریں۔', word: [2, 30, 2] },
    { sign: 'بِي', name: 'Ya after zer', ur: 'یائے مدہ', read: 'bee', en: 'A long "ee". Hold it for 2 counts.', urdu: 'زیر کے بعد ی۔ آواز دو حرکت تک لمبی کریں۔', word: [2, 11, 2] },
    { sign: 'بُو', name: 'Waw after pesh', ur: 'واؤ مدہ', read: 'boo', en: 'A long "oo". Hold it for 2 counts.', urdu: 'پیش کے بعد واؤ۔ آواز دو حرکت تک لمبی کریں۔', word: [2, 68, 11] },
    { sign: 'بَٰ', name: 'Khari zabar', ur: 'کھڑا زبر', read: 'baa', en: 'A small standing alif. It is a long "aa", the same as a full alif.', urdu: 'کھڑا زبر الف کے برابر لمبا پڑھا جاتا ہے۔', word: [2, 2, 1] },
    { sign: 'هِۦ', name: 'Small ya', ur: 'چھوٹی یا', read: 'hee', en: 'A long "ee". Pakistani Qurans show it as khari zer.', urdu: 'لمبی "ی" کی آواز۔ پاکستانی قرآن میں کھڑی زیر لکھی جاتی ہے۔', word: [2, 25, 26] },
    { sign: 'هُۥ', name: 'Small waw', ur: 'چھوٹی واؤ', read: 'hoo', en: 'A long "oo". Pakistani Qurans show it as ulta pesh.', urdu: 'لمبی "و" کی آواز۔ پاکستانی قرآن میں الٹا پیش لکھا جاتا ہے۔', word: [2, 107, 5] },
    { sign: 'بَآ', name: 'Madd', ur: 'مد', en: 'Hold the long sound even longer, about 4 to 6 counts.', urdu: 'آواز کو اور لمبا کریں، تقریباً چار سے چھ حرکت تک۔', word: [2, 6, 4] }]],
  ['Hamza, and letters you do not say', 'hamza', [
    { sign: 'أَ ؤُ ئِ ءَ', name: 'Hamza', ur: 'ہمزہ', en: 'A short catch in the throat. It can sit on alif, waw or ya, or stand alone.', urdu: 'گلے سے جھٹکے کی آواز۔ الف، واؤ یا ی پر بھی آتا ہے اور اکیلا بھی۔', word: [2, 3, 2] },
    { sign: 'ٱ', name: 'Joining alif', ur: 'ہمزہ وصل', en: 'Say it only if you start from this word. When you come from the word before, skip it.', urdu: 'صرف اسی لفظ سے شروع کریں تو پڑھیں۔ پیچھے سے ملا کر پڑھیں تو یہ نہیں پڑھا جاتا۔', word: [2, 8, 7] },
    { sign: 'وا۟', name: 'Small circle', ur: 'چھوٹا دائرہ', en: 'This letter is written but not said.', urdu: 'یہ حرف لکھا جاتا ہے مگر پڑھا نہیں جاتا۔', word: [2, 32, 1] },
    { sign: 'نَا۠', name: 'Small oval', ur: 'لمبوترا نشان', en: 'Say this alif only if you stop here. If you continue, keep the sound short. In this recording the word stands alone, so the alif is heard.', urdu: 'یہاں رکیں تو الف پڑھیں۔ آگے ملائیں تو مختصر پڑھیں۔', word: [5, 28, 7] }]],
  ['Signs for stopping', 'stop', [
    { sign: 'ـۘ', name: 'Must stop', ur: 'وقف لازم', en: 'Stop here. Joining can change the meaning.', urdu: 'یہاں رکنا ضروری ہے۔ ملانے سے مطلب بدل سکتا ہے۔', see: [2, 26] },
    { sign: 'ـۗ', name: 'Better to stop', ur: 'قلے', en: 'You may continue, but stopping is better.', urdu: 'رکنا بہتر ہے، ملانا بھی جائز ہے۔', see: [2, 13] },
    { sign: 'ـۚ', name: 'Stop or continue', ur: 'جائز', en: 'Both are equally fine.', urdu: 'رکنا اور ملانا دونوں برابر ہیں۔', see: [2, 255] },
    { sign: 'ـۖ', name: 'Better to continue', ur: 'صلے', en: 'You may stop, but continuing is better.', urdu: 'ملانا بہتر ہے، رکنا بھی جائز ہے۔', see: [2, 5] },
    { sign: 'ـۙ', name: 'Do not stop', ur: 'لا', en: 'Do not stop here. If you run out of breath, go back a little and join.', urdu: 'یہاں نہ رکیں۔ سانس ٹوٹ جائے تو پیچھے سے ملا کر پڑھیں۔', see: [2, 120] },
    { sign: 'ـۛ ـۛ', name: 'Three dots, twice', ur: 'معانقہ', en: 'Stop at one of the two places, not at both.', urdu: 'دونوں میں سے کسی ایک جگہ رکیں، دونوں پر نہیں۔', see: [2, 2] },
    { sign: '\u06DD١', name: 'End of ayah', ur: 'آیت کا نشان', en: 'The ayah ends here. The number is the ayah number.', urdu: 'یہاں آیت ختم ہوتی ہے۔ اندر آیت کا نمبر ہے۔', see: [1, 1] }]],
  ['Marks beside the text', 'marks', [
    { sign: '۩', name: 'Sajda', ur: 'سجدہ تلاوت', en: 'A place of prostration. It comes 15 times in this text.', urdu: 'یہاں سجدہ تلاوت ہے۔ اس متن میں 15 جگہ آتا ہے۔', see: [7, 206] },
    { sign: '۞', name: 'Quarter mark', ur: 'ربع', en: 'A new quarter of a hizb begins. It only helps you divide your reading. It has no sound.', urdu: 'حزب کا نیا چوتھائی حصہ شروع ہوتا ہے۔ اس کی کوئی آواز نہیں۔', see: [2, 26] }]],
  ['Rare signs', 'rare', [
    { sign: 'صۜ', name: 'Small seen above saad', ur: 'ص کے اوپر س', en: 'Say seen, not saad. Only in 2:245 and 7:69.', urdu: 'یہاں ص کی جگہ س پڑھا جاتا ہے۔', word: [7, 69, 22] },
    { sign: 'صۣ', name: 'Small seen below saad', ur: 'ص کے نیچے س', en: 'Saad is better known here. Seen is also allowed. Only in 52:37.', urdu: 'یہاں ص زیادہ مشہور ہے، س بھی جائز ہے۔', word: [52, 37, 7] },
    { sign: 'ـۜ', name: 'Small seen above a word', ur: 'سکتہ', en: 'Pause for a moment without taking a breath, then go on. In 18:1, 36:52, 69:28, 75:27 and 83:14.', urdu: 'سانس توڑے بغیر ذرا سا رکیں، پھر آگے پڑھیں۔', ayah: [75, 27] },
    { sign: 'ر۪', name: 'Mark below ra', ur: 'امالہ', en: 'Say the vowel like the Urdu ے, so it sounds like "majray haa". Only in 11:41.', urdu: 'یہاں آواز اردو کی "ے" کی طرح ہوتی ہے۔', word: [11, 41, 6] },
    { sign: 'م۫', name: 'Mark after meem', ur: 'اشمام', en: 'Round your lips for a moment while you hold the "n". The sound hardly changes. Only in 12:11.', urdu: 'نون پڑھتے ہوئے ہونٹ ذرا گول کریں۔', word: [12, 11, 6] },
    { sign: 'ا۬', name: 'Filled dot', ur: 'تسہیل', en: 'Say the second hamza softly, between a hamza and an alif. Only in 41:44.', urdu: 'دوسرا ہمزہ نرمی سے، ہمزہ اور الف کے درمیان پڑھیں۔', word: [41, 44, 9] },
    { sign: 'نُۨ', name: 'Small noon', ur: 'چھوٹا نون', en: 'Say a noon here, although it is written small. Only in 21:88.', urdu: 'یہاں چھوٹا لکھا ہوا نون بھی پڑھا جاتا ہے۔', word: [21, 88, 7] }]]
];

export function signsPage({ h, icon, show, play, stopAudio, wordAt }) {
  const row = x => h('article', { class: 'sign' }, h('p', { class: 'ar glyph', lang: 'ar', 'aria-hidden': 'true' }, x.sign),
    h('div', { class: 'stack', style: 'gap:4px' }, h('h3', {}, x.name, ' ', h('span', { class: 'ur name', lang: 'ur' }, x.ur), x.read && h('span', { class: 'read' }, x.read)), h('p', {}, x.en), h('p', { class: 'ur', lang: 'ur' }, x.urdu)),
    x.word ? h('p', { class: 'ar example', lang: 'ar', 'data-ayah': `${x.word[0]}:${x.word[1]}` }, wordAt(...x.word))
      : x.ayah ? h('button', { class: 'btn', onclick: () => { stopAudio(); play(...x.ayah); } }, icon('play'), `Hear ayah ${x.ayah.join(':')}`) : h('a', { class: 'btn', href: `#surah-${x.see.join('-')}` }, `See ${x.see.join(':')}`));
  show(h('div', { class: 'stack', style: 'gap:8px' }, h('h1', {}, 'How each sign sounds'), h('p', { class: 'soft' }, 'Every sign in this Quran text. Tap a green word to hear it. Sounds need internet.')),
    h('div', { class: 'jump', role: 'group', 'aria-label': 'Go to' }, GROUPS.map(([t, id]) => h('button', { class: 'btn', onclick: () => { const e = document.getElementById('signs-' + id); e.scrollIntoView({ block: 'start' }); e.focus({ preventScroll: true }); } }, { short: 'Short', letter: 'Jazm, tashdeed', tanween: 'Tanween', long: 'Long', hamza: 'Hamza', stop: 'Stopping', marks: 'Marks', rare: 'Rare' }[id]))),
    GROUPS.map(([t, id, list]) => h('section', {}, h('h2', { id: 'signs-' + id, tabindex: '-1' }, t), list.map(row))),
    h('p', { class: 'soft' }, 'These are the signs of the Madinah style Quran. Some signs look different in Pakistani Qurans. This page helps you remember them. To learn the exact sounds, sit with a qari.'));
}
