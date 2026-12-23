// The POV preview as a full 16:9 landscape game recording (1920x1080), with a plain game-capture look.
import pov from './ep_pov.js';
export default { ...pov, frame: 'landscape', raw: true, exposure: 1.55, pov: { ...pov.pov, fov: 70, armScale: 0.8, armX: 0.34, armY: -0.26 } };
