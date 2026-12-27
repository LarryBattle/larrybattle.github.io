// Custom JavaScript from the old Monthly Todo Generator. It is kept for this device only.
// It never runs on this page: a sandboxed frame with no address, no storage and no network starts a
// worker, the worker runs the code, and the whole frame is removed when it answers or runs out of time.
import { pretty } from './templates.js';

export const DEFAULT_TEMPLATE = `# \${monthYear} - Goals

## Daily Template

\${dailyTemplateBlock}

## Main Goals

- [ ] 

## TODOs

- [ ] 

\${dailyEntries}`;
export const DEFAULT_CODE = `{
  // Template variables - these names must match \${...} in template
  monthYear: () => formatDate(selectedDate, { month: 'short', year: 'numeric' }),
  dailyTemplateBlock: () => dailyTemplateLines.join('\\n'),
  dailyEntries: () => generateDays(selectedDate, dateFormat, includeDailyTemplate),
  
  // ═══════════════════════════════════════════════════════
  // AVAILABLE VARIABLES (read-only):
  // ═══════════════════════════════════════════════════════
  // selectedDate        - Date object for 1st of selected month
  // dateFormat          - Current Intl.DateTimeFormat options object
  // includeDailyTemplate - Boolean: include template under each day?
  // dailyTemplateLines  - Array of strings: ["- [ ] HOUSE:", "- [ ] FAMILY:", ...]
  //
  // ═══════════════════════════════════════════════════════
  // AVAILABLE FUNCTIONS:
  // ═══════════════════════════════════════════════════════
  // formatDate(date, options)
  //   - Formats a Date using Intl.DateTimeFormat
  //
  // generateDays(date, format, includeTemplate, customLines)
  //   - Returns string of all ## Day headers for the month
  // ═══════════════════════════════════════════════════════
}`;
export const OLD_FORMATS = {
  short: { month: 'short', day: 'numeric', year: 'numeric' }, numeric: { month: 'numeric', day: 'numeric', year: 'numeric' },
  iso: { year: 'numeric', month: '2-digit', day: '2-digit' }, full: { weekday: 'long', month: 'long', day: 'numeric' },
};

// Runs inside the worker. The helpers and the way ${...} is filled in are the old app's own.
function inWorker() {
  self.onmessage = ({ data: input }) => {
    const answer = o => self.postMessage(o);
    const selectedDate = new Date(input.year, input.month0, 1), dateFormat = input.dateFormat, includeDailyTemplate = input.includeDailyTemplate, dailyTemplateLines = input.lines;
    function formatDate(date, options) {
      if (options.year === 'numeric' && options.month === '2-digit' && options.day === '2-digit' && !options.weekday) return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      return new Intl.DateTimeFormat('en-US', options).format(date);
    }
    function generateDays(date, format, includeTemplate, customLines = null) {
      const count = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate(), lines = [];
      for (let d = 1; d <= count; d++) {
        lines.push(`## ${formatDate(new Date(date.getFullYear(), date.getMonth(), d), format)}`);
        if (includeTemplate) { lines.push(''); (customLines || dailyTemplateLines).forEach(l => lines.push(l)); }
        lines.push('\n');
      }
      return lines.join('\n').trim();
    }
    const context = { selectedDate, dateFormat, includeDailyTemplate, dailyTemplateLines, formatDate, generateDays };
    let made;
    try {
      if (!input.code.trim()) throw Error('Object cannot be empty');
      made = new Function(...Object.keys(context), `"use strict"; return (${input.code});`)(...Object.values(context));
      if (typeof made !== 'object' || made === null) throw Error('Must evaluate to a valid JS object');
    } catch (e) { return answer({ error: String(e && e.message || e) }); }
    const text = input.template.replace(/\$\{([^}]+)\}/g, (match, expr) => {
      try {
        const name = expr.trim();
        if (Object.prototype.hasOwnProperty.call(made, name)) { const v = made[name]; return typeof v === 'function' ? v.call(made) : v; }
        const all = { ...context, ...made }, v = new Function(...Object.keys(all), `"use strict"; return (${name});`)(...Object.values(all));
        return typeof v === 'function' ? v() : v;
      } catch { return match; }
    });
    answer({ text: String(text).slice(0, 1e6) });
  };
}
const frameHtml = () => `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:"><script>
onmessage=e=>{if(e.source!==parent)return;try{const w=new Worker(URL.createObjectURL(new Blob([${JSON.stringify(`(${inWorker})()`).replace(/</g, '\\u003c')}],{type:'text/javascript'})));w.onmessage=m=>parent.postMessage({answer:m.data},'*');w.onerror=m=>parent.postMessage({answer:{error:String(m.message||'The script stopped.')}},'*');w.postMessage(e.data)}catch(x){parent.postMessage({answer:{error:'This browser would not start the script.'}},'*')}};
parent.postMessage({ready:true},'*')</script>`;

/**
 * input: { template, code, month:'YYYY-MM', format:'short', daily, lines:['- [ ] HOUSE:'] }
 * Resolves to { text } or { error }.
 */
export function runScript({ template, code, month, format, daily, lines }, timeout = 2000) {
  return new Promise(done => {
    const frame = document.createElement('iframe'); frame.setAttribute('sandbox', 'allow-scripts'); frame.setAttribute('aria-hidden', 'true'); frame.title = 'Script sandbox'; frame.tabIndex = -1; frame.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
    const finish = r => { clearTimeout(timer); removeEventListener('message', listen); frame.remove(); done(r); };
    const [y, m] = month.split('-').map(Number);
    const listen = e => {
      if (e.source !== frame.contentWindow) return;
      if (e.data?.ready) { clearTimeout(timer); timer = setTimeout(() => finish({ error: `The script was stopped after ${timeout / 1000} seconds. It may be looping forever.` }), timeout); frame.contentWindow.postMessage({ template: String(template), code: String(code), year: y, month0: m - 1, dateFormat: { ...(OLD_FORMATS[format] ?? OLD_FORMATS.short) }, includeDailyTemplate: !!daily, lines: [...lines] }, '*'); return; }
      const a = e.data?.answer; if (!a) return; finish(typeof a.text === 'string' ? { text: a.text.slice(0, 1e6) } : { error: String(a.error || 'The script gave no text.').slice(0, 300) });
    };
    let timer = setTimeout(() => finish({ error: 'The script sandbox did not start in this browser.' }), 6000);
    addEventListener('message', listen); frame.srcdoc = frameHtml(); document.body.append(frame);
  });
}

const strip = code => String(code).replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, '').replace(/,}$/, '}');
/** A JSON template when the script does only what the old default did, otherwise null. */
export function convert(template, code) {
  if (strip(code) !== strip(DEFAULT_CODE)) return null;
  const body = [], lines = String(template).split('\n');
  for (const l of lines) {
    const whole = /^\s*\$\{\s*(\w+)\s*\}\s*$/.exec(l)?.[1];
    if (whole === 'dailyTemplateBlock') { body.push({ each: 'categories', do: ['- [ ] {item:upper}:'] }); continue; }
    if (whole === 'dailyEntries') {
      body.push({ days: 'all', do: ['## {date}', { if: { setting: 'daily' }, do: ['', { each: 'categories', do: ['- [ ] {item:upper}:'] }] }, { if: { not: { day: -1 } }, do: ['', ''] }] }); continue;
    }
    const plain = l.split(/\$\{\s*monthYear\s*\}/).map(p => p.replace(/\{/g, '{{').replace(/\}/g, '}}')); if (/\$\{\{/.test(plain.join(''))) return null;
    if (l.length > 400) return null; body.push(plain.join('{month:MMM YYYY}'));
  }
  return pretty({ format: 'month-board-template', version: 1, name: 'My converted template', body });
}
