import { computed, ref, nextTick } from '../../../shared/vue.js';
import { terms, compare } from '../tailor.js';
import { toText } from '../convert.js';
import { diff } from '../diff.js';
import { D, cur, master, title, STATUS, addVersion, removeResume, setMaster, cleanJob } from '../state.js';
import { SECTIONS, KEYS, isEmpty, bullet, entryName } from '../model.js';
import { FieldBox, tell } from '../parts.js';
import { Sato } from '../sato.js';
import { say } from '../../../shared/ui.js';
import { today, fmt } from '../../../shared/dates.js';
export default {
  components: { FieldBox, Sato },
  setup() {
    const j = computed(() => cur.value.job), list = computed(() => j.value.posting.trim().length < 40 ? [] : terms(j.value.posting, { skip: j.value.company })), full = r => toText(r.resume, { ...r.layout, hide: [] });
    const others = computed(() => [...D.wins.map(w => ({ from: 'your wins log', text: w.text })), ...(cur.value.master ? [] : KEYS.flatMap(k => master.value.resume[k].flatMap(e => SECTIONS[k].bullets ? e.bullets.map(b => ({ from: 'your master résumé', text: b.text })) : [{ from: 'your master résumé', text: [entryName(k, e), e[SECTIONS[k].body]].filter(Boolean).join(' ') }])).filter(o => o.text.trim()))]);
    const result = computed(() => compare(list.value.filter(t => !j.value.skip.includes(t.key)), toText(cur.value.resume, cur.value.layout), others.value));
    const rows = computed(() => cur.value.master || !D.resumes.some(r => r.master) ? [] : diff(master.value.resume, cur.value.resume)), sure = ref('');
    return {
      D, cur, j, title, STATUS, fmt, sure, result, rows, here: computed(() => result.value.filter(t => t.here)), gone: computed(() => result.value.filter(t => !t.here)), blankMaster: computed(() => isEmpty(master.value.resume)), full,
      open(r) { D.current = r.id; tell(title(r) + ' is open'); },
      make() { const from = cur.value, job = from.master ? cleanJob(from.job) : cleanJob({}); if (from.master) from.job = cleanJob({}); addVersion(from, { name: '', job }); say('A copy for this job is open. Your master résumé stays as it is.'); nextTick(() => document.querySelector('#jobform input')?.focus()); },
      sentToday() { j.value.sent = today(); if (j.value.status === 'draft') j.value.status = 'sent'; }, removeResume, setMaster,
      ignore(t) { j.value.skip.push(t.key); say(`"${t.term}" is off the list.`, () => j.value.skip.splice(j.value.skip.indexOf(t.key), 1)); },
      back(row) { const c = cur.value, was = JSON.stringify(c.resume); row.back(); say('Changed to match the master.', () => c.resume = JSON.parse(was)); }, bullet,
    };
  },
  template: `<section aria-labelledby="t-jobs"><h2 id="t-jobs" class="plate" tabindex="-1">Jobs</h2>
  <div v-if="D.resumes.length<2" class="sato"><Sato mood="post"/><div class="say"><p><b>One master, many copies.</b> Keep everything in the master résumé. Make a copy for each job and trim it to fit.</p></div></div>
  <div v-else class="panel plainp"><h3>Your résumés</h3><ul class="vers"><li v-for="r in D.resumes" :key="r.id" :class="{on:r.id===cur.id}"><div><b>{{title(r)}}</b><span v-if="r.id===cur.id" class="tag">Open now</span><small v-if="!r.master">{{r.job.sent&&r.job.status==='sent'?'':STATUS[r.job.status]+(r.job.sent?', ':'')}}<template v-if="r.job.sent">{{r.job.status==='sent'?'Sent':'sent'}} {{fmt(r.job.sent,{month:'short',day:'numeric',year:'numeric'})}}</template></small><small v-else>The full record. Copies start from here.</small></div>
    <div class="lb-row"><button v-if="r.id!==cur.id" type="button" :aria-label="'Open '+title(r)" @click="open(r)">Open</button><button v-if="!r.master&&r.id===cur.id" type="button" class="lb-quiet" @click="setMaster(r)">Make this the master</button><button v-if="!r.master" type="button" class="lb-quiet" :aria-label="'Remove '+title(r)" @click="removeResume(r)">Remove</button></div></li></ul></div>
  <div class="panel plainp" id="jobform"><h3>{{cur.master?'A job you want':'This job'}}</h3><div class="grid"><field-box v-model="j.role" label="Job title" eg="Site Operations Lead"/><field-box v-model="j.company" label="Company" eg="Brightwater Foods"/>
    <template v-if="!cur.master"><field-box v-model="cur.name" label="Name of this version (optional)" :eg="[j.role,j.company].filter(Boolean).join(', ')"/><field-box v-model="j.link" label="Link to the posting" eg="example.com/jobs/12"/><label class="f"><span>Where it stands</span><select v-model="j.status"><option v-for="(n,k) in STATUS" :key="k" :value="k">{{n}}</option></select></label><field-box v-model="j.sent" type="date" label="Date sent"/></template></div>
    <p v-if="!cur.master&&!j.sent"><button type="button" class="btn" @click="sentToday">I sent this one today</button></p>
    <field-box v-model="j.posting" area label="Paste the job posting" eg="Copy the whole posting and paste it here."/>
    <button v-if="cur.master" type="button" class="btn red" :disabled="blankMaster" @click="make">Make a copy for this job</button><button v-else type="button" class="btn" @click="make">Copy this version for another job</button><p v-if="cur.master&&blankMaster" class="lb-small">Write your master résumé first.</p></div>
  <div v-if="j.posting.trim()" class="panel plainp"><h3>Words in the posting</h3><p v-if="!result.length">That is too short to compare. Paste the whole posting.</p><template v-else>
    <p>The posting uses these words. This only compares spelling, on your device. It does not judge you or predict what a company's software will do.</p>
    <h4>Not on this résumé ({{gone.length}})</h4><p class="lb-small">If you have done it, say so in your own words. If you have not, leave it out.</p>
    <ul class="terms"><li v-for="t in gone" :key="t.key"><details><summary><b>{{t.term}}</b><small v-if="t.count>1">{{t.count}} times</small><small v-if="t.found.length" class="tag">You have this elsewhere</small></summary><p class="quote">“{{t.line.slice(0,240)}}”</p><p v-for="(f,i) in t.found" :key="i">In {{f.from}}: {{f.text}}</p><button type="button" class="btn" @click="ignore(t)">Not relevant</button></details></li></ul>
    <h4>Already there ({{here.length}})</h4><ul class="chips"><li v-for="t in here" :key="t.key">✓ {{t.term}}</li></ul></template></div>
  <div v-if="!cur.master" class="panel plainp"><h3>What differs from the master</h3><p v-if="!rows.length">Nothing yet. Change this copy freely; the master stays the same.</p><ul class="diff"><li v-for="r in rows" :key="r.id"><b>{{r.where}}</b><p v-if="r.master"><span class="tag">Master</span> <del>{{r.master}}</del></p><p v-if="r.here"><span class="tag">Here</span> <ins>{{r.here}}</ins></p><p v-else><span class="tag">Here</span> Left out</p><button type="button" class="btn" @click="back(r)">Use the master’s</button></li></ul></div></section>`,
};
