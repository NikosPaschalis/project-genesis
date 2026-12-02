import { canWalk } from './geography.js';

export const expeditionKey = 'genesis:quiet-reach:expedition:1';

export function readExpedition(serialized) {
  try {
    const pose = JSON.parse(serialized);
    if (!pose || !['x', 'z', 'yaw', 'pitch'].every(key => Number.isFinite(pose[key]))) return;
    if (!canWalk(pose.x, pose.z)) return;
    const turn = Math.PI * 2;
    return {
      x: pose.x,
      z: pose.z,
      yaw: ((pose.yaw + Math.PI) % turn + turn) % turn - Math.PI,
      pitch: Math.max(-1.12, Math.min(1.04, pose.pitch)),
    };
  } catch {
    // A damaged or obsolete position must not prevent a new expedition.
  }
}
