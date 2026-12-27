import { ref, computed, reactive } from '../../../shared/vue.js';
import * as S from '../state.js';
import { series, metric, record, setText, isBody, chartKind } from '../logic/history.js';
import { big } from '../logic/units.js';
import { addMonths, fmt } from '../../../shared/dates.js';
import { picture, wrap, sendPicture } from '../../../shared/share-image.js';
import { saveFile } from '../../../shared/files.js';
import { ModalBox } from '../../../shared/ui.js';
import { ChartBox } from './chart.js';
import { Unit03 } from './unit03.js';
const drawn = async (ctx, w, h, r) => {
  ctx.fillStyle = '#17332d'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#f2b705'; ctx.fillRect(0, h - 26, w, 26); ctx.fillStyle = '#14201c'; for (let x = -20; x < w; x += 60) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 26, h - 26); ctx.lineTo(x + 52, h - 26); ctx.lineTo(x + 26, h); ctx.fill(); }
  const box = document.querySelector('#rec-art svg'); if (box) { const copy = box.cloneNode(true); copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', 400); copy.setAttribute('height', 550); const src = [...box.querySelectorAll('*')]; [...copy.querySelectorAll('*')].forEach((e, i) => { const s = getComputedStyle(src[i]); for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-linejoin', 'font-family', 'font-size', 'font-weight', 'opacity']) e.style.setProperty(k, s.getPropertyValue(k)); }); const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy)), img = new Image(); img.src = url; try { await img.decode(); ctx.drawImage(img, w - 450, 20, 400, 550); } catch { } }
  ctx.fillStyle = '#f2b705'; ctx.font = '700 34px "Chakra Petch",sans-serif'; ctx.fillText('PERSONAL RECORD', 64, 100); ctx.fillStyle = '#fff'; ctx.font = '700 64px "Chakra Petch",sans-serif'; const y = wrap(ctx, r.name, 64, 180, w - 560, 70, 3);
  ctx.font = '700 104px "Chakra Petch",sans-serif'; let size = 104; while (ctx.measureText(r.value).width > w - 540 && size > 40) ctx.font = `700 ${size -= 4}px "Chakra Petch",sans-serif`; ctx.fillText(r.value, 64, y + 70); ctx.font = '400 32px "Barlow",sans-serif'; ctx.fillText(r.date || '', 64, y + 125); ctx.fillText('Iron Hangar  larrybattle.me/p/weights', 64, h - 60);
};
export const ProgressView = {
  components: { ChartBox, Unit03, ModalBox },
  setup() {
    const range = ref('12'), pick = ref(''), names = computed(() => [...S.sessions.value.values()].map(x => ({ name: x.name, n: x.sessions.length })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)));
    const name = computed(() => names.value.some(x => x.name === pick.value) ? pick.value : names.value[0]?.name ?? ''), kind = computed(() => chartKind(S.sessionsOf(name.value), S.kindOf(name.value))), m = computed(() => metric(kind.value, S.unit.value));
    const from = computed(() => range.value === 'all' ? '' : addMonths(S.todayDay.value, -range.value)), data = computed(() => series(S.sessionsOf(name.value), kind.value, S.unit.value, from.value));
    const pts = f => computed(() => data.value.rows.filter(r => r[f] !== null).map(r => ({ day: r.day, v: r[f], note: f === 'best' && r.set ? setText(r.set, S.unit.value, kind.value) : '' }))), best = pts('best'), work = pts('work');
    const rec = computed(() => record(S.sessionsOf(name.value), kind.value, S.unit.value));
    const share = reactive({ open: false, date: false, note: '' }), face = computed(() => rec.value && { name: name.value, value: setText(rec.value.set, S.unit.value, kind.value), date: share.date ? fmt(rec.value.day, { month: 'long', day: 'numeric', year: 'numeric' }) : '' });
    const sheet = !!navigator.canShare?.({ files: [new File(['x'], 'x.png', { type: 'image/png' })] });
    const send = async direct => { try { const b = await picture((c, w, h) => drawn(c, w, h, face.value)); if (!direct) saveFile('personal-record.png', b, 'image/png'); const r = direct ? await sendPicture(b, 'personal-record.png') : 'saved'; share.note = { shared: 'Shared.', saved: 'Picture saved to your downloads.', cancelled: '' }[r]; } catch { share.note = 'The picture could not be made in this browser.'; } };
    return { S, range, names, name, pick, kind, m, data, best, work, rec, share, face, send, sheet, big, fmt, setText, isBody, unit: S.unit, monthly: computed(() => data.value.by === 'month') };
  },
  template: `<div><header class="day-head"><h2 tabindex="-1" data-focus>Progress</h2></header>
<p v-if="S.vaultState.ready&&!names.length" class="empty">Charts start with your first finished workout. <a href="#today">Go to today’s workout</a>.</p>
<template v-if="names.length"><div class="tools"><label class="inline">Dates <select v-model="range"><option value="3">last 3 months</option><option value="12">last 12 months</option><option value="all">all time</option></select></label><label class="inline">Exercise <select :value="name" @change="pick=$event.target.value"><option v-for="x in names" :value="x.name">{{x.name}} ({{x.n}})</option></select></label></div>
<section v-if="rec" class="rec"><p class="kicker">Best on record</p><p class="rec-v">{{setText(rec.set,unit,kind)}}</p><p>{{fmt(rec.day,{month:'long',day:'numeric',year:'numeric'})}}<template v-if="!isBody(kind)&&kind!=='heavy'">. Estimated one-rep strength {{big(rec.best)}} {{unit}}</template></p><button type="button" class="btn" @click="share.note='';share.open=true">Make a picture</button></section>
<p v-if="!best.length&&!work.length" class="empty">Nothing to chart in these dates. Try a longer range.</p>
<div class="charts"><chart-box v-if="best.length" kind="line" :points="best" :unit="m.bu" :title="m.best" :monthly="monthly"/><chart-box v-if="work.length" kind="bar" :points="work" :unit="m.wu" :title="m.work" :monthly="monthly"/></div>
<p v-if="!isBody(kind)&&kind!=='heavy'" class="hint">Estimated strength is weight × (1 + reps ÷ 30), from sets of 12 reps or fewer. It is a rough guide, not a tested maximum. Points are spaced by workout, not by calendar.</p>
<details v-if="data.rows.length"><summary>Show the numbers as a table</summary><div class="scroll" tabindex="0" role="region" aria-label="Chart numbers"><table><thead><tr><th scope="col">{{monthly?'Month':'Date'}}</th><th scope="col">Best set</th><th scope="col">{{m.best}} ({{m.bu}})</th><th scope="col">{{m.work}} ({{m.wu}})</th></tr></thead><tbody><tr v-for="r in [...data.rows].reverse()" :key="r.id"><td>{{fmt(r.day,monthly?{month:'short',year:'numeric'}:{month:'short',day:'numeric',year:'numeric'})}}</td><td>{{r.set?setText(r.set,unit,kind):'–'}}</td><td>{{r.best===null?'–':big(r.best)}}</td><td>{{r.work===null?'–':big(r.work)}}</td></tr></tbody></table></div></details>
<modal-box v-model:open="share.open" title="Picture of this record"><template v-if="face"><p>The picture shows <b>{{face.name}}</b> and <b>{{face.value}}</b><template v-if="share.date"> on <b>{{face.date}}</b></template>. It is drawn on this device and holds nothing else about you.</p><label class="check"><input v-model="share.date" type="checkbox"> Add the date</label><div id="rec-art"><unit03 :scene="false" :level="S.unitArmor.value.level"/></div><div class="lb-row"><button type="button" class="lb-main" @click="send(false)">Save picture</button><button v-if="sheet" type="button" @click="send(true)">Send…</button></div><p role="status">{{share.note}}</p></template></modal-box></template></div>`,
};
