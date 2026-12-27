// Notebook: a paper planner page. The whole list is there and gets ticked by hand.
import { useHome } from '../home.js';
import { tasks } from '../store.js';
export default {
  id: 'notebook', name: 'Notebook', feel: 'A paper planner. See it all, tick it off by hand.',
  sample: { bg: '#fdfdfb', ink: '#1d2b53', accent: '#c8233c', font: '"Patrick Hand"' },
  css: `
.app.app.app.s-notebook{--font:"Patrick Hand","Segoe Print",cursive;--r:4px}
.app.app.app.s-notebook:not(.evening){--bg:#fdfdfb;--ink:#1d2b53;--mute:#56608a;--soft:#eef3ff;--line:#a9bbea;--accent:#c8233c;--on:#fff;--hi:#fff08c;--hi-ink:#1d2b53;--bed:#fff08c;--bath:#c9ecff;--kit:#ffd9c7;--desk:#d7f3c4;--door:#ffd3e6}
.app.app.app.s-notebook.evening{--bg:#1f2b47;--ink:#f3f6ff;--mute:#bcc8e6;--soft:#2b3a5c;--line:#53669a;--accent:#ffa6b5;--on:#1f2b47;--hi:#4d5b86;--hi-ink:#fff}
.s-notebook{font-size:19px}.s-notebook h1,.s-notebook h2,.s-notebook b,.s-notebook button{font-weight:400}.s-notebook h1{font-size:clamp(34px,10vw,46px)}
.page1{padding:18px 16px 24px 58px;position:relative;background:repeating-linear-gradient(transparent 0 47px,var(--line) 47px 48px);background-position:0 12px}
.page1::before{content:"";position:absolute;left:46px;top:0;bottom:0;border-left:2px solid var(--accent)}
.page1 h1{line-height:48px;font-size:34px;overflow-wrap:anywhere}.page1 p{line-height:48px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.page1 .top{height:48px}
.jot{width:calc(100% + 46px);margin-left:-46px;min-height:48px;border:0;padding:0;display:grid;grid-template-columns:46px 1fr auto;align-items:center;text-align:left;font-size:21px;line-height:1.05}
.jot svg{width:28px;margin-left:8px;overflow:visible}.jot svg path{fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round}.jot .tk{stroke:var(--accent);stroke-width:4;stroke-dasharray:44;stroke-dashoffset:44;transition:stroke-dashoffset .35s}
.jot.did .tk{stroke-dashoffset:0}.jot.did span{color:var(--mute);text-decoration:line-through}.jot.nx span{background:var(--hi);color:var(--hi-ink);justify-self:start;padding:4px 10px;margin-left:-6px;border-radius:12px 4px 10px 3px}`,
  template: `
<div><section class="page1"><div class="top"><span>{{dateText}}</span><star-count></star-count></div><h1>{{goalText}}</h1><p>{{doneCount}} of {{tasks.length}} done<template v-if="next">, then {{label(next)}}</template></p>
    <button v-for="t in tasks" :key="t.id" class="jot" :class="{did:!isOpen(t),nx:next===t}" :aria-pressed="!isOpen(t)" @click="toggle(t)"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 5Q14 3 24 4Q25 14 24 24Q13 25 4 24Q3 14 4 5"/><path class="tk" d="M7 14L13 21L27 1"/></svg><span>{{t.name}}</span><small class="mute">{{t.min}} min</small></button></section>
  <section class="pad gap"><button class="go xl" @click="next?S.tab='do':goOnward()">{{next?'Start '+label(next).toLowerCase():onward}}</button><home-more></home-more></section></div>`,
  setup: useHome,
};
