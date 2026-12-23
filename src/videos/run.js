import { boot } from '../engine/core.js';
import { toSeries } from './worlds.js';
const q = new URLSearchParams(location.search);
const { default: video } = await import(`./${q.get('video')}.js`);
window.CH_DURATION = video.duration;
await boot(toSeries(video), 0, parseFloat(q.get('scale') || '1'));
