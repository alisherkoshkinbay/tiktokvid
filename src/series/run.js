import series from './series.js';
import { boot } from '../engine/core.js';
const q = new URLSearchParams(location.search);
const ch = parseInt(q.get('ch') || '1', 10) - 1;
window.CH_DURATION = series.chapters[ch].duration;
await boot(series, ch, parseFloat(q.get('scale') || '1'));
