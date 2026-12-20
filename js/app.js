// Toxo Lage · interacciones de la home (v2)
(() => {
  const fine = matchMedia('(pointer:fine)').matches;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // tarjetas: inclinación 3D suave y brillo que sigue al ratón
  if (fine && !reduce) document.querySelectorAll('[data-tilt]').forEach(card => {
    const m = card.querySelector('.card__media');
    card.addEventListener('mousemove', e => {
      const r = m.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      m.style.transform = `rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 10}deg)`;
      m.style.setProperty('--mx', x * 100 + '%'); m.style.setProperty('--my', y * 100 + '%');
    });
    card.addEventListener('mouseleave', () => { m.style.transform = ''; });
  });

  // ventana toxo.exe arrastrable
  document.querySelectorAll('[data-drag]').forEach(win => {
    let sx, sy, ox = 0, oy = 0, on = false;
    win.addEventListener('pointerdown', e => { on = true; sx = e.clientX - ox; sy = e.clientY - oy; win.setPointerCapture(e.pointerId); win.style.animation = 'none'; });
    win.addEventListener('pointermove', e => { if (!on) return; ox = e.clientX - sx; oy = e.clientY - sy; win.style.transform = `translate(${ox}px,${oy}px)`; });
    win.addEventListener('pointerup', () => { on = false; });
  });
  document.querySelectorAll('[data-menu]').forEach(s => s.addEventListener('click', () => s.classList.toggle('open')));

  // vídeos: todos en marcha cuando se ven; si el navegador los pausa, se vuelven a lanzar
  const vids = [...document.querySelectorAll('video:not([data-manual])')];
  vids.forEach(v => { v.muted = true; v.setAttribute('muted', ''); });
  const coarse = matchMedia('(pointer:coarse)').matches; // en móvil los vídeos arrancan al entrar en pantalla (no 400 px antes) y tras un instante, para no decodificar varios a la vez con un scroll rápido
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; v._vis = e.isIntersecting; clearTimeout(v._t); if (e.isIntersecting) v._t = setTimeout(() => v._vis && v.play().catch(() => {}), coarse ? 180 : 0); else v.pause(); }), { threshold: .05, rootMargin: coarse ? '0px' : '400px 0px' });
  // un poco antes de que se vean: se pone la imagen de espera y el vídeo empieza a descargarse (sin reproducirse todavía), para que no aparezca un hueco
  const warm = v => { if (v._warm) return; v._warm = 1; if (v.dataset.poster) v.poster = v.dataset.poster; if (v.preload === 'none') v.preload = 'auto'; };
  const pre = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; pre.unobserve(e.target); warm(e.target); }), { rootMargin: '900px 0px' });
  vids.forEach(v => { if (!v.closest('.reel') && v.hasAttribute('src')) pre.observe(v); });
  // home: en cuanto la cabecera se mueve (o al primer scroll), se van descargando las portadas de los proyectos: primero la primera fila y luego el resto de una en una
  const cards = vids.filter(v => v.closest('.card__media')), hero = document.querySelector('.hero__video');
  if (cards.length) {
    const ready = v => new Promise(r => { if (v.readyState >= 4) return r(); v.addEventListener('canplaythrough', r, { once: true }); setTimeout(r, 4000); });
    let go = false;
    const start = async () => {
      if (go) return; go = true;
      const n = coarse ? 2 : 3, first = cards.slice(0, n); first.forEach(warm); await Promise.all(first.map(ready));
      for (const v of cards.slice(n)) { warm(v); await ready(v); }
    };
    if (!hero || hero.readyState >= 3) start(); else hero.addEventListener('canplay', start, { once: true });
    addEventListener('scroll', start, { once: true, passive: true });
    setTimeout(start, 1500);
  }
  vids.forEach(v => { io.observe(v); v.addEventListener('pause', () => { if (v._vis) setTimeout(() => v.play().catch(() => {}), 200); }); });
  addEventListener('pointerdown', () => vids.forEach(v => v._vis && v.play().catch(() => {})), { once: true });

  // Sobre mí: el scroll vertical mueve el collage en horizontal (ordenador y móvil)
  const hz = document.querySelector('.hz'), track = document.querySelector('.hz__track'), sticky = document.querySelector('.hz__sticky');
  const HOLD = () => innerHeight * .45; // pausa al final del collage antes de bajar a contacto
  const sizeHz = () => { if (!hz) return; hz.style.height = (track.scrollWidth - innerWidth + sticky.offsetHeight + HOLD()) + 'px'; };
  const moveHz = () => {
    if (!hz) return;
    const r = hz.getBoundingClientRect(), max = Math.max(0, track.scrollWidth - innerWidth);
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, hz.offsetHeight - sticky.offsetHeight - HOLD())));
    track.style.transform = `translate3d(${-p * max}px,0,0)`;
  };

  // barra de tareas: reloj y sección activa
  const clock = document.querySelector('.clock');
  const tick = () => { if (!clock) return; const d = new Date(); clock.textContent = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }); };
  tick(); setInterval(tick, 20000);
  const apps = [...document.querySelectorAll('.taskbar__app')];
  const active = () => {
    let id = ''; ['proyectos', 'sobre-mi', 'contacto'].forEach(s => { const el = document.getElementById(s); if (el && el.getBoundingClientRect().top < innerHeight * .5) id = s; });
    apps.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + id));
  };

  // contacto: el mensaje se escribe solo cuando aparece
  const typed = [...document.querySelectorAll('.type')];
  const mail = document.querySelector('[data-type]'); let done = false; let stopType = false;
  const type = async () => {
    if (done) return; done = true;
    for (const el of typed) { if (stopType) break; const t = el.dataset.text; for (let i = 1; i <= t.length; i++) { if (stopType) break; el.textContent = t.slice(0, i); await new Promise(r => setTimeout(r, reduce ? 0 : 34)); } }
  };
  if (mail) new IntersectionObserver(es => es.forEach(e => e.isIntersecting && type()), { threshold: .4 }).observe(mail);

  // la ventana de correo se puede escribir: al enviar se abre tu correo con el asunto y el mensaje ya puestos
  if (mail) {
    const fields = [...mail.querySelectorAll(".mail__field")], send = mail.querySelector(".enter"), to = "toxolage@gmail.com";
    fields.forEach(f => {
      f.addEventListener("focus", () => {
        if (!stopType) { stopType = true; done = true; typed.forEach(el => el.textContent = el.dataset.text); }
        mail.classList.add("editing");
        if (!f.dataset.touched) { f.dataset.touched = 1; const r = document.createRange(); r.selectNodeContents(f); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      });
      f.addEventListener("keydown", e => { if (e.key === "Enter" && f.tagName === "B") { e.preventDefault(); fields[1].focus(); } });
    });
    if (send) send.addEventListener("click", () => {
      const [s, b] = fields.map(f => (f.innerText || f.dataset.text).trim());
      send.href = `mailto:${to}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b)}`;
    });
    const cp = mail.querySelector(".mail__copy");
    if (cp) cp.addEventListener("click", () => { (navigator.clipboard ? navigator.clipboard.writeText(to) : Promise.reject()).then(() => { cp.textContent = "¡copiado!"; setTimeout(() => cp.textContent = "copiar", 1600); }, () => { cp.textContent = to; }); });
  }

  const onScroll = () => { moveHz(); active(); };
  addEventListener('scroll', onScroll, { passive: true });
  // al girar la tablet, Safari avisa antes de recolocar la página: se vuelve a medir un poco después para no dejar huecos
  const relayout = () => { sizeHz(); onScroll(); };
  let later = [];
  const onResize = () => { relayout(); later.forEach(clearTimeout); later = [150, 400, 900, 1500].map(ms => setTimeout(relayout, ms)); };
  addEventListener('resize', onResize);
  addEventListener('orientationchange', onResize);
  try { matchMedia('(orientation:portrait)').addEventListener('change', onResize); } catch (e) {}
  if (hz && window.ResizeObserver) { const ro = new ResizeObserver(() => requestAnimationFrame(relayout)); [...track.children].forEach(c => ro.observe(c)); }
  addEventListener('load', relayout);
  sizeHz(); onScroll();
})();

// ◀◀ volver arriba con un rebobinado de cinta VHS (sin peso: solo CSS y un poco de JS)
(() => {
  const rw = document.querySelector('.rewind'), tc = document.querySelector('.rewind__tc');
  if (!rw) return;
  document.querySelectorAll('.to-top, .taskbar__start').forEach(a => a.addEventListener('click', e => {
    if (scrollY < innerHeight * 1.5) return; // si ya estás arriba, no hace falta
    e.preventDefault();
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { scrollTo(0, 0); return; }
    rw.classList.remove('on'); void rw.offsetWidth; rw.classList.add('on');
    let s = Math.round(scrollY / 12); const t0 = performance.now();
    const run = now => { const p = Math.min(1, (now - t0) / 900), left = Math.round(s * (1 - p));
      tc.textContent = [left / 3600 | 0, (left / 60 | 0) % 60, left % 60].map(n => String(n).padStart(2, '0')).join(':');
      if (p < 1) requestAnimationFrame(run); else { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0); document.documentElement.style.scrollBehavior = ''; setTimeout(() => rw.classList.remove('on'), 150); } };
    requestAnimationFrame(run);
  }));
})();

// reloj de arena mientras carga; también al salir hacia otra página de la web
(() => {
  const html = document.documentElement;
  const done = () => html.classList.remove('is-loading');
  // se quita en cuanto la página y las fuentes están listas (no espera a todas las fotos, que siguen cargando al bajar)
  const ready = () => Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]).then(() => setTimeout(done, 150));
  if (document.readyState !== 'loading') ready(); else document.addEventListener('DOMContentLoaded', ready);
  addEventListener('load', done);
  setTimeout(done, 2500); // tope: nunca se queda bloqueada
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || a.target === '_blank' || href.startsWith('mailto:')) return;
    html.classList.add('is-loading');
  });
  addEventListener('pageshow', done);
})();
