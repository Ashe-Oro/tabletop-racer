// Positive yaw turns left in the paper car's x/z frame. Classic's tilt axis points right.
export function driveControls(keys, mobile) {
  const down = (...codes) => codes.some(code => keys.has(code));
  const keyboard = {
    throttle: Number(down('ArrowUp', 'KeyW')), brake: Number(down('ArrowDown', 'KeyS')),
    steer: Number(down('ArrowLeft', 'KeyA')) - Number(down('ArrowRight', 'KeyD')), hand: down('Space'),
  };
  if (!mobile) return keyboard;
  const k = { steer: -keyboard.steer, throttle: keyboard.throttle, handbrake: keyboard.hand };
  const controls = mobile.controls(k, keys.size > 0);
  if (keys.size > 0) return keyboard; // preserve independent brake and reverse
  return { throttle: controls.throttle, brake: 0, steer: -controls.steer || 0, hand: false, coast: controls.regen };
}
