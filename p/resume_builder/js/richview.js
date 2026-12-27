// Shows formatted text as Vue text nodes and safe links.
import { h } from '../../shared/vue.js';
import { pieces, safeUrl } from './rich.js';
const link = (href, t) => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, t);
export const Rich = ({ text }) => pieces(text).map(p => p.b ? h('strong', p.t) : p.i ? h('em', p.t) : p.href ? link(p.href, p.t) : p.t);
Rich.props = ['text'];
/** An address or plain text when it is not a safe address. */
export const Address = ({ href, text }) => { const u = safeUrl(href); return u ? link(u, text) : text; };
Address.props = ['href', 'text'];
