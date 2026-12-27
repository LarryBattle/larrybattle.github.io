// Each app runs on its own page. Keep device-specific voices out of shared links.
let uri = '';
export function preferredVoice(list) {
  return list.find(v => v.voiceURI === uri);
}

export function voicePicker(app) {
  const key = 'lb.voice.' + app;
  try { uri = localStorage.getItem(key) || ''; } catch { uri = ''; }
  const synth = globalThis.speechSynthesis;
  return {
    data: () => ({ list: [], selected: '' }),
    methods: {
      refresh() {
        this.list = (synth?.getVoices() ?? []).filter(v => /^en([-_]|$)/i.test(v.lang));
        this.selected = preferredVoice(this.list)?.voiceURI ?? '';
      },
      choose(event) {
        uri = this.selected = event.target.value;
        try { localStorage.setItem(key, uri); } catch { /* Session only */ }
      }
    },
    mounted() {
      this.refresh();
      synth?.addEventListener?.('voiceschanged', this.refresh);
    },
    beforeUnmount() { synth?.removeEventListener?.('voiceschanged', this.refresh); },
    template: `<label class="lb-voice">English voice
      <select :value="selected" @change="choose" :disabled="!list.length">
        <option value="">{{list.length ? 'Automatic' : 'No English voices available'}}</option>
        <option v-for="v in list" :key="v.voiceURI" :value="v.voiceURI">{{v.name}} ({{v.lang}})</option>
      </select>
    </label>`
  };
}
