/* Carta de recomendación: sobre pixel art en la esquina de la foto "En el estudio".
   Al pulsarlo: el sobre se sacude, la solapa se abre píxel a píxel, la carta asoma por la boca,
   sale con un saltito del sobre (y unas chispas) y vuela al centro enderezándose.
   Con la X (o Esc, o clic fuera) hace el camino de vuelta y la solapa se cierra. */
(() => {
  const dlg = document.getElementById('carta'), btn = document.querySelector('.sobre');
  if (!dlg || !btn) return;
  const cv = btn.querySelector('.sobre__px'), g = cv.getContext('2d');

  // ---------- dibujo (rejilla 46×59; el cuerpo empieza en la fila OY, encima queda sitio para la solapa abierta)
  const K = '#313230', Y = '#FAB537', D = '#C9831F', S = 'rgba(49,50,48,.28)', OY = 24, FH = 24;
  const V = [[3,5,2,3],[5,8,4,3],[9,11,4,3],[13,14,4,3],[17,17,4,3]], AP = [21,20,4,3];
  const layer = () => { const c = document.createElement('canvas'); c.width = 46; c.height = FH; return c; };
  const rect = (x, c, X, Yy, w = 1, h = 1) => { x.fillStyle = c; x.fillRect(X, Yy, w, h); };
  const prof = d => { let r = 2; for (const [bx, br] of V) if (d >= bx) r = br + 3; return d >= 21 ? 23 : r; };
  // capa 1: solapa abierta hacia arriba (su base es la fila FH de la capa)
  const flapUp = layer(); { const x = flapUp.getContext('2d');
    for (let i = 0; i < 46; i++) { const r = prof(Math.min(i, 45 - i)); rect(x, Y, i, FH - r, 1, r); }
    for (const [bx, br, bw, bh] of V) { const y = FH - br - bh; rect(x, K, bx, y, bw, bh); rect(x, K, 46 - bx - bw, y, bw, bh); }
    rect(x, K, AP[0], FH - AP[1] - AP[3], AP[2], AP[3]); rect(x, K, 0, FH - 3, 3, 3); rect(x, K, 43, FH - 3, 3, 3); }
  // capa 2: la V dibujada sobre el cuerpo (bordes de la solapa cerrada / fondo del bolsillo abierto)
  const veeDown = layer(); { const x = veeDown.getContext('2d');
    for (const [bx, br, bw, bh] of V) { rect(x, K, bx, br, bw, bh); rect(x, K, 46 - bx - bw, br, bw, bh); }
    rect(x, K, AP[0], AP[1], AP[2], AP[3]); }
  // capa 3: interior en sombra que se ve con el sobre abierto
  const inside = layer(); { const x = inside.getContext('2d');
    for (let i = 3; i < 43; i++) { const d = Math.min(i, 45 - i); let r = 5; for (const [bx, br] of V) if (d >= bx) r = br; if (d >= 21) r = 20; rect(x, D, i, 3, 1, r - 3); } }
  g.imageSmoothingEnabled = false;
  // k: -1 cerrado · 0 solapa plana · 1 abierto (se escala en vertical con vecino más próximo: sigue siendo pixel art)
  function draw(k) {
    g.clearRect(0, 0, 46, 59);
    rect(g, S, 2, OY + 35, 46, 2); rect(g, S, 46, OY + 2, 2, 35);
    const a = Math.abs(k), h = Math.round(FH * a);
    if (k > 0 && h > 0) g.drawImage(flapUp, 0, 0, 46, FH, 0, OY - h, 46, h);
    rect(g, K, 0, OY, 46, 35); rect(g, Y, 3, OY + 3, 40, 29);
    if (k > 0 && h > 0) g.drawImage(inside, 0, 0, 46, FH, 0, OY, 46, h);
    if (h > 0) g.drawImage(veeDown, 0, 0, 46, FH, 0, OY, 46, h);
    else rect(g, K, 3, OY + 3, 40, 2); // solapa de canto
  }
  draw(-1);

  // ---------- animación
  const paper = dlg.querySelector('.carta__paper'), x = dlg.querySelector('.carta__x'), scroll = dlg.querySelector('.carta__scroll');
  const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => r()));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, T = ms => reduce ? 1 : ms;
  let busy = false, open = false, flapK = -1, G = null;
  const set = v => { for (const k in v) dlg.style.setProperty(k, v[k]); };
  // solapa: de un estado a otro en pasos (6 por recorrido), como un sprite
  function flap(to, ms) {
    const from = flapK, steps = Math.max(1, Math.round(Math.abs(to - from) * 3)), t0 = performance.now();
    return new Promise(res => { const tick = now => { const p = Math.min(1, (now - t0) / T(ms)), q = Math.round(p * steps) / steps;
      flapK = from + (to - from) * q; draw(flapK); p < 1 ? requestAnimationFrame(tick) : res(); }; requestAnimationFrame(tick); });
  }
  function geom() {
    const vw = innerWidth, vh = dlg.getBoundingClientRect().height || innerHeight - 52;
    const Lw = Math.min(680, vw - 40), Lh = Math.min(vh - 96, 900), lx = (vw - Lw) / 2, ly = (vh - Lh) / 2;
    const r = cv.getBoundingClientRect(), u = r.width / 46, dr = dlg.getBoundingClientRect();
    const mouth = r.top - dr.top + (OY + 5) * u, cx = r.left - dr.left + 23 * u, w = 30 * u;
    const s = w / Lw, Hs = Lh * s, ex = cx - w / 2 - lx;
    G = { s, Lh, mouth, cx,
      A: { x: ex, y: mouth + 2 - ly, clip: Lh + 30 },                         // dentro del sobre
      B: { x: ex, y: mouth - Hs * .6 - ly, clip: Lh * .4 },                     // asomando
      C: { x: ex, y: mouth - Hs - 10 * u - ly, clip: -30 } };                   // fuera, justo encima de la boca
    set({ '--lx': lx + 'px', '--ly': ly + 'px', '--lw': Lw + 'px', '--lh': Lh + 'px', '--s': s, '--ax': G.A.x + 'px', '--ay': G.A.y + 'px', '--ca': G.A.clip + 'px' });
  }
  const tf = (p, rot = 0, k = G.s) => `translate(${p.x}px,${p.y}px) scale(${k}) rotate(${rot}deg)`;
  const clip = c => `inset(-30px -30px ${c}px -30px)`;
  const anim = (el, kf, ms, easing) => el.animate(kf, { duration: T(ms), easing, fill: 'forwards' }).finished;
  const hop = (k = 1) => btn.animate([{ transform: 'rotate(0deg) scale(1,1)' }, { transform: `rotate(0deg) scale(${1 + .14 * k},${1 - .16 * k})`, offset: .3 },
    { transform: `rotate(0deg) translateY(${-8 * k}px) scale(.96,1.06)`, offset: .6 }, { transform: 'rotate(0deg) scale(1,1)' }], { duration: T(380), easing: 'ease-out' });
  function sparks() {
    if (reduce) return;
    const cols = ['#FAB537', '#FFE8BF', '#F4F4F4', '#313230'];
    for (let i = 0; i < 12; i++) {
      const p = document.createElement('i'); p.className = 'carta__spark'; p.style.background = cols[i % 4];
      p.style.left = G.cx + 'px'; p.style.top = G.mouth + 'px'; dlg.appendChild(p);
      const ang = -Math.PI / 2 + (i / 11 - .5) * 2.6, d = 50 + Math.random() * 60;
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * d}px),calc(-50% + ${Math.sin(ang) * d}px)) scale(.4)`, opacity: 0 }],
        { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.then(() => p.remove());
    }
  }

  async function show() {
    if (busy || open) return; busy = open = true;
    btn.style.animation = 'none'; btn.classList.add('is-open');
    // sacudida de "tienes correo"
    await btn.animate([{ transform: 'rotate(7deg)' }, { transform: 'rotate(-9deg) scale(1.1)' }, { transform: 'rotate(8deg) scale(1.1)' },
      { transform: 'rotate(-5deg) scale(1.06)' }, { transform: 'rotate(0deg) scale(1)' }], { duration: T(420), easing: 'ease-in-out' }).finished;
    btn.style.transform = 'rotate(0deg)';
    scroll.scrollTop = 0; dlg.hidden = false; geom(); await frame();
    paper.style.transform = tf(G.A); paper.style.clipPath = clip(G.A.clip);
    await flap(1, 300);
    // asoma
    await anim(paper, [{ transform: tf(G.A), clipPath: clip(G.A.clip) }, { transform: tf(G.B), clipPath: clip(G.B.clip) }], 380, 'cubic-bezier(.3,.9,.4,1)');
    // sale del todo con un saltito del sobre
    hop(1); sparks();
    await anim(paper, [{ transform: tf(G.B), clipPath: clip(G.B.clip) }, { transform: tf(G.C, -4), clipPath: clip(G.C.clip) }], 300, 'cubic-bezier(.2,1.4,.4,1)');
    // vuela al centro y se endereza
    dlg.classList.add('is-read');
    const mid = { x: G.C.x * .35, y: G.C.y * .35 - 24 };
    await anim(paper, [{ transform: tf(G.C, -4), clipPath: clip(-30) }, { transform: tf(mid, 3, .55 + G.s * .45), clipPath: clip(-30), offset: .5 },
      { transform: 'translate(0px,0px) scale(1) rotate(0deg)', clipPath: clip(-30) }], 680, 'cubic-bezier(.25,.8,.3,1)');
    x.focus({ preventScroll: true }); busy = false;
  }
  async function hide() {
    if (busy || !open) return; busy = true;
    scroll.scrollTop = 0; geom();
    dlg.classList.remove('is-read');
    const mid = { x: G.C.x * .35, y: G.C.y * .35 - 24 };
    await anim(paper, [{ transform: 'translate(0px,0px) scale(1) rotate(0deg)', clipPath: clip(-30) }, { transform: tf(mid, 3, .55 + G.s * .45), clipPath: clip(-30), offset: .45 },
      { transform: tf(G.C, -4), clipPath: clip(-30) }], 560, 'cubic-bezier(.5,0,.6,1)');
    await anim(paper, [{ transform: tf(G.C, -4), clipPath: clip(G.C.clip) }, { transform: tf(G.B), clipPath: clip(G.B.clip) }], 200, 'ease-in');
    await anim(paper, [{ transform: tf(G.B), clipPath: clip(G.B.clip) }, { transform: tf(G.A), clipPath: clip(G.A.clip) }], 260, 'cubic-bezier(.5,0,.8,.6)');
    await flap(-1, 260);
    hop(.8); await wait(T(380));
    dlg.hidden = true; paper.getAnimations().forEach(a => a.cancel()); paper.style.transform = ''; paper.style.clipPath = '';
    btn.classList.remove('is-open'); btn.style.animation = ''; btn.style.transform = '';
    open = false; busy = false; btn.focus({ preventScroll: true });
  }
  // bloquea el scroll de la página mientras se lee (solo se desplaza el texto de la carta)
  const block = e => { if (open && !e.target.closest('.carta__scroll')) e.preventDefault(); };
  dlg.addEventListener('wheel', block, { passive: false }); dlg.addEventListener('touchmove', block, { passive: false });
  addEventListener('keydown', e => { if (open && ['ArrowDown','ArrowUp','PageDown','PageUp',' ','Home','End'].includes(e.key) && !e.target.closest('.carta__scroll')) e.preventDefault(); }, { capture: true });
  btn.addEventListener('click', show);
  x.addEventListener('click', hide);
  dlg.querySelector('.carta__bg').addEventListener('click', hide);
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) hide(); });
  // al pasar el ratón la solapa se entreabre
  btn.addEventListener('mouseenter', () => { if (!open && !busy) flap(-.35, 120); });
  btn.addEventListener('mouseleave', () => { if (!open && !busy) flap(-1, 120); });
})();
