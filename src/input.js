// Keyboard and touch into one small state object the fixed step reads.
export function makeInput(scene) {
  const st = { left: false, right: false, down: false, jump: false, dash: false, attack: false, shoot: false, shootPressed: false, sword: false, swordPressed: false, grapple: false, grapplePressed: false, jumpPressed: false, dashPressed: false, attackPressed: false, respawn: false, heal: false, healPressed: false };
  const map = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', KeyZ: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyX: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash', KeyK: 'dash', KeyC: 'attack', KeyJ: 'attack', KeyV: 'shoot', KeyF: 'shoot', KeyE: 'sword', KeyI: 'sword', KeyQ: 'grapple', KeyU: 'grapple', ArrowDown: 'down', KeyS: 'down', KeyH: 'heal', KeyG: 'heal' };
  const set = (k, v) => {
    if (v && !st[k]) { if (k === 'jump') st.jumpPressed = true; if (k === 'dash') st.dashPressed = true; if (k === 'attack') st.attackPressed = true; if (k === 'shoot') st.shootPressed = true; if (k === 'sword') st.swordPressed = true; if (k === 'grapple') st.grapplePressed = true; if (k === 'heal') st.healPressed = true; }
    st[k] = v;
  };
  const down = e => { const k = map[e.code]; if (k) { set(k, true); e.preventDefault(); } if (e.code === 'KeyR') st.respawn = true; };
  const up = e => { const k = map[e.code]; if (k) { set(k, false); e.preventDefault(); } };
  window.addEventListener('keydown', down); window.addEventListener('keyup', up);
  window.addEventListener('blur', () => { for (const k of ['left', 'right', 'down', 'jump', 'dash', 'attack', 'shoot', 'sword', 'grapple']) st[k] = false; });
  for (const b of document.querySelectorAll('#pad button')) {
    const k = b.dataset.k;
    const on = e => { e.preventDefault(); set(k, true); }, off = e => { e.preventDefault(); set(k, false); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
  }
  scene.events.once('shutdown', () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); });
  // one fixed step's worth of input; presses are handed out once
  st.sample = () => {
    const s = { dir: (st.right ? 1 : 0) - (st.left ? 1 : 0), jumpHeld: st.jump, jumpPressed: st.jumpPressed, dashPressed: st.dashPressed, attackPressed: st.attackPressed, shootPressed: st.shootPressed, swordPressed: st.swordPressed, grapplePressed: st.grapplePressed, grappleHeld: st.grapple, shootHeld: st.shoot, down: st.down, healPressed: st.healPressed };
    st.jumpPressed = false; st.dashPressed = false; st.attackPressed = false; st.shootPressed = false; st.swordPressed = false; st.grapplePressed = false; st.healPressed = false;
    return s;
  };
  return st;
}
