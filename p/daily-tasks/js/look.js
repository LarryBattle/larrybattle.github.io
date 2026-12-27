// What the child in the picture looks like, based on which starter steps are done.
import { S, D, isOpen, plan } from './store.js';
export const look = Vue.computed(() => {
  const did = id => { const t = plan.value.tasks.find(x => x.id === id); return !t || !isOpen(t); };
  if (S.part === 'morning') return { pj: !did('m-dress'), neat: did('m-hair'), mucky: !did('m-face'), sleepy: !did('m-wake'), bag: did('m-leave') };
  if (S.part === 'evening') return { pj: did('e-pj'), neat: true, mucky: !did('e-bath'), asleep: did('e-sleep') };
  return { neat: true };
});
