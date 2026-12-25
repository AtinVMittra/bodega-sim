import * as THREE from 'three';

export class Player {
  constructor(w, dom) {
    this.w = w; this.dom = dom; this.pos = new THREE.Vector3(4.6, 0, 6.3); this.yaw = 0.5; this.pitch = 0.1; this.vel = new THREE.Vector3(); this.keys = {}; this.bob = 0; this.h = 1.66; this.move = { x: 0, y: 0 }; this.active = false; this.stepAt = 0;
    const editable = (e) => e.metaKey || e.ctrlKey || e.altKey;
    addEventListener('keydown', (e) => { if (!this.active || editable(e)) return; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (!e.repeat) w.key(e.code); this.keys[e.code] = 1; });
    addEventListener('keyup', (e) => { this.keys[e.code] = 0; }); addEventListener('blur', () => (this.keys = {}));
    const look = (dx, dy, s) => { this.yaw -= dx * s; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * s)); };
    document.addEventListener('mousemove', (e) => { if (document.pointerLockElement === dom) look(e.movementX, e.movementY, 0.0021); });
    // drag to look where pointer lock is unavailable; on touch the left side is a stick
    const T = new Map();
    dom.addEventListener('pointerdown', (e) => {
      if (!this.active) return; if (e.pointerType === 'mouse') { this.lock(); if (document.pointerLockElement === dom) { w.key('KeyE'); return; } }
      T.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), stick: e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42 }); dom.setPointerCapture?.(e.pointerId);
    });
    dom.addEventListener('pointermove', (e) => { const t = T.get(e.pointerId); if (!t || document.pointerLockElement === dom) return; if (t.stick) { const m = this.move, k = 55; m.x = Math.max(-1, Math.min(1, (e.clientX - t.sx) / k)); m.y = Math.max(-1, Math.min(1, (e.clientY - t.sy) / k)); w.stick?.(t.sx, t.sy, m); } else look(e.clientX - t.x, e.clientY - t.y, 0.0045); t.x = e.clientX; t.y = e.clientY; });
    const up = (e) => { const t = T.get(e.pointerId); if (!t) return; T.delete(e.pointerId); if (t.stick) { this.move.x = this.move.y = 0; w.stick?.(); } if (performance.now() - t.t < 260 && Math.hypot(e.clientX - t.sx, e.clientY - t.sy) < 8 && document.pointerLockElement !== dom) w.key('KeyE'); };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  }
  lock() { if (matchMedia('(pointer:fine)').matches && document.pointerLockElement !== this.dom) try { this.dom.requestPointerLock()?.catch?.(() => {}); } catch { /* drag-look still works */ } }
  inside() { const p = this.pos; return p.x > -4 && p.x < 4 && p.z < 0.13 && p.z > -12; }
  ground() { const { x, z } = this.pos; return (z > 4.6 && z < 14.6) || (x > 7.9 && x < 16) ? -0.15 : 0; }
  update(dt, cam) {
    const K = this.keys, f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - this.move.y, s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + this.move.x, l = Math.max(1, Math.hypot(f, s)), v = K.ShiftLeft || K.ShiftRight ? 4 : 2.05, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), k = 1 - Math.exp(-dt * 11);
    const on = this.active ? 1 : 0; this.vel.x += (((-sy * f + cy * s) / l) * v * on - this.vel.x) * k; this.vel.z += (((-cy * f - sy * s) / l) * v * on - this.vel.z) * k;
    const p = this.pos, n = Math.ceil(dt * 60) || 1, r = 0.24;
    for (let i = 0; i < n; i++) {
      p.x += this.vel.x * dt / n; p.z += this.vel.z * dt / n;
      for (let q = 0; q < 2; q++) for (const c of this.w.colliders) {
        const nx = Math.max(c.x0, Math.min(p.x, c.x1)), nz = Math.max(c.z0, Math.min(p.z, c.z1)), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d > 1e-5) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; } else { const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = e.indexOf(Math.min(...e)); if (m === 0) p.x = c.x0 - r; else if (m === 1) p.x = c.x1 + r; else if (m === 2) p.z = c.z0 - r; else p.z = c.z1 + r; }
      }
      p.x = Math.max(-34, Math.min(46, p.x)); p.z = Math.max(-34, Math.min(42, p.z));
    }
    const sp = Math.hypot(this.vel.x, this.vel.z); this.bob += sp * dt * 3.5; if (Math.floor(this.bob / Math.PI) !== this.stepAt) { this.stepAt = Math.floor(this.bob / Math.PI); if (sp > 0.5) this.w.audio.step(this.inside()); }
    const a = Math.min(1, sp / 2); this.y = (this.y ?? this.ground()) + (this.ground() - (this.y ?? 0)) * (1 - Math.exp(-dt * 14));
    cam.position.set(p.x + Math.cos(this.bob) * 0.012 * a * cy, this.y + this.h + Math.abs(Math.sin(this.bob)) * 0.028 * a, p.z - Math.cos(this.bob) * 0.012 * a * sy); cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
