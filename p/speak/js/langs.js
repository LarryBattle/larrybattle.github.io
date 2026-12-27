// The languages on offer. `tag` is what voices and recognition are asked for; `regions` lets the learner pick another accent.
export const LANGS = [
  { id: 'es', name: 'Spanish', native: 'Español', regions: [['es-ES', 'Spain'], ['es-MX', 'Mexico'], ['es-US', 'United States']] },
  { id: 'zh', name: 'Chinese (Mandarin)', native: '中文', regions: [['zh-CN', 'Mainland China'], ['zh-TW', 'Taiwan']] },
  { id: 'ja', name: 'Japanese', native: '日本語', regions: [['ja-JP', 'Japan']] },
  { id: 'ko', name: 'Korean', native: '한국어', regions: [['ko-KR', 'South Korea']] },
  { id: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', regions: [['vi-VN', 'Vietnam']] },
  { id: 'en', name: 'English', native: 'English', regions: [['en-US', 'United States'], ['en-GB', 'United Kingdom']] },
];
export const LANG_IDS = LANGS.map(l => l.id);
export const langOf = id => LANGS.find(l => l.id === id) ?? LANGS[0];
export const tagOf = (id, region) => { const l = langOf(id); return l.regions.some(r => r[0] === region) ? region : l.regions[0][0]; };
