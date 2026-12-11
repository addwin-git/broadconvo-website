// Lists every line the demo assistant can say (from index.html) with its clip id, for recording.
// Usage: node tools/voice-lines.js > voice-lines.json
// Re-run and re-record whenever the demo's wording changes; clips are matched by exact text.
const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const pick = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
const code = pick('  const BIZ = [', '  const $ = id =>') + pick('  function when(q) {', '  function ask(q) {') +
  pick('  const clipId =', '  let clips = null') +
  '\nthis.out = { BIZ, T, when, clipId, setLang: z => { lang = z; } };';
const ctx = { lang: 'en' };
vm.createContext(ctx);
vm.runInContext('var lang = "en"; const L = () => T[lang];\n' + code, ctx);
const { BIZ, T, when, clipId, setLang } = ctx.out;
const lines = new Map();
const add = (lg, text) => { if (text) lines.set(clipId(lg, text), { lang: lg, text }); };
for (const lg of ['en', 'zh']) {
  setLang(lg);
  const t = T[lg];
  for (const biz of BIZ) {
    const b = biz[lg];
    add(lg, t.greet(b));
    b.facts.forEach(f => add(lg, f[2]));
    add(lg, t.unknown(b));
    const ws = [t.nextTime];
    b.chips.forEach(c => { const isBook = lg === 'zh' ? /(預約|訂座|訂枱|訂位|想訂|想約|訂花|落單|book)/i.test(c) : /\b(book|booking|reserve|reservation|appointment|table for|order)\b/i.test(c); if (isBook) ws.push(when(c)); });
    ws.forEach(w => { add(lg, t.book(b, w)); add(lg, t.bookedSay(b, w)); });
    add(lg, t.bookSay(b)); add(lg, t.bookedSayAny(b)); add(lg, t.relaySay(b)); add(lg, t.fromYouSay(b));
  }
}
const out = [...lines].map(([id, v]) => ({ id, ...v }));
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
console.error(`${out.length} lines, ${out.reduce((n, l) => n + [...l.text].length, 0)} characters`);
