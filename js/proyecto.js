// Páginas de proyecto: lista "¿con ganas de más?", inclinación de las imágenes, vista previa y reels con sonido
(() => {
  const fine = matchMedia('(pointer:fine)').matches, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // los proyectos, en el mismo orden que la home; la lista se rellena sola sin el proyecto actual
  const PJS = [
    ['blodec.html', '01', 'The Last of Blodec', 'Campaña · Dirección creativa', 'portada_blodec'],
    ['social-makers.html', '02', 'Social Makers', 'Identidad visual', 'portada_social-makers'],
    ['hyliacom.html', '03', 'Hyliacom', 'Estrategia de marca y diseño', 'portada_hyliacom'],
    ['fucsia.html', '04', 'Fucsia Print', 'Identidad visual', 'portada_fucsia'],
    ['toxo-creativo.html', '05', 'Toxo Creativo', 'Creación de contenidos', 'portada_toxo-creativo'],
    ['blodec-identidad.html', '06', 'Blodec', 'Identidad visual · Naming', 'portada_blodec-identidad'],
  ];
  const here = location.pathname.split('/').pop() || 'index.html';
  const list = document.querySelector('.more__list');
  if (list) {
    list.innerHTML = PJS.filter(p => p[0] !== here).map(p =>
      `<li><a href="${p[0]}" data-cover="assets/video/${p[4]}.mp4"><span class="pixel">${p[1]}</span><b>${p[2]}</b><em>${p[3]}</em></a></li>`).join('');
    const n = document.querySelector('.more .meta-row span:last-child');
    if (n) n.textContent = String(list.children.length).padStart(2, '0') + ' ARCHIVOS';
  }

  if (fine && !reduce) document.querySelectorAll('.pj-img[data-tilt]').forEach(el => {
    el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateY(${(x - .5) * 8}deg) rotateX(${(.5 - y) * 8}deg)`; });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });

  // al pasar por cada proyecto de la lista, su portada animada aparece a la derecha.
  // cada proyecto tiene su propio vídeo con su imagen puesta, y se descargan antes de llegar: la ventana nunca sale vacía ni con el proyecto anterior
  const pv = document.querySelector('.more__preview'), old = pv && pv.querySelector('video');
  if (pv && fine) {
    const links = [...document.querySelectorAll('.more__list a')], box = document.createElement('div'); box.className = 'more__screen';
    const layers = links.map(a => {
      const v = document.createElement('video'), img = a.dataset.cover.replace('.mp4', '.webp');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.dataset.manual = ''; v.poster = img; v.src = a.dataset.cover; box.append(v); return v;
    });
    old.replaceWith(box);
    let cur = -1, warmed = false;
    const load = async () => {
      if (warmed) return; warmed = true;
      for (const v of layers) { if (v.preload === 'auto') continue; v.preload = 'auto'; await new Promise(r => { if (v.readyState >= 4) return r(); v.addEventListener('canplaythrough', r, { once: true }); setTimeout(r, 3000); }); }
    };
    document.addEventListener('toxo:listo', load, { once: true });
    new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '2500px 0px' }).observe(document.querySelector('.more'));
    const hide = () => { if (cur < 0) return; layers[cur].pause(); cur = -1; pv.classList.remove('on'); };
    const show = (i, e) => {
      const half = pv.offsetHeight / 2; pv.style.top = Math.max(half + 16, Math.min(innerHeight - half - 76, e.clientY)) + 'px'; // siempre entera, sin cortarse arriba ni con la barra de abajo
      if (i === cur) return;
      if (cur >= 0) layers[cur].pause();
      cur = i; layers.forEach((v, n) => v.classList.toggle('on', n === i));
      const v = layers[i]; v.preload = 'auto'; v.play().catch(() => {}); pv.classList.add('on');
    };
    addEventListener('scroll', hide, { passive: true });
    links.forEach((a, i) => { a.addEventListener('mouseenter', e => show(i, e)); a.addEventListener('mousemove', e => show(i, e)); a.addEventListener('mouseleave', hide); });
  }

  // reels: al pulsar uno suena (y se silencian los demás); otra vez, se calla
  const reels = [...document.querySelectorAll('.reel')];
  reels.forEach(r => r.addEventListener('click', () => {
    const vid = r.querySelector('video'), on = !r.classList.contains('on');
    reels.forEach(o => { o.classList.remove('on'); o.querySelector('video').muted = true; o.querySelector('.reel__snd').textContent = '🔇 sonido'; });
    if (on) { r.classList.add('on'); vid.muted = false; vid.play().catch(() => {}); r.querySelector('.reel__snd').textContent = '🔊 sonando'; }
  }));
})();

// Social Makers: el kolog sigue el ratón con los ojos (suave, para no deformar el dibujo) y al hacer clic se le cae la corbata
(() => {
  const kol = document.querySelector('.kolog'); if (!kol) return;
  const eyes = [...kol.querySelectorAll('.kolog__eye')], head = kol.querySelector('.kolog__head'), all = kol.querySelector('.kolog__all'),
    tie = kol.querySelector('.kolog__tie'), shadow = kol.querySelector('.kolog__shadow'), cnt = document.querySelector('.kolog-sec__count');
  const bub = document.querySelector('.kolog-bubble'), say = t => { if (!bub) return; bub.textContent = t; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); };
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let tx = 0, ty = 0, cx = 0, cy = 0, lastMove = -1e9, lost = 0, busy = false, jump = 0, surprise = 0;
  const VB = [395, -6, 370, 470];
  addEventListener('pointermove', e => {
    const r = kol.getBoundingClientRect(), ex = r.left + r.width * (580 - VB[0]) / VB[2], ey = r.top + r.height * (176 - VB[1]) / VB[3];
    const dx = e.clientX - ex, dy = e.clientY - ey, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 280);
    tx = dx / d * k; ty = dy / d * k; lastMove = performance.now();
  }, { passive: true });
  const loop = now => {
    if (now - lastMove > 2500) { const s = now / 1000; tx = Math.sin(s * 0.7) * 0.7; ty = Math.sin(s * 0.45) * 0.25; } // sin ratón: mira alrededor
    cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07;
    const sq = surprise > 0 ? 0.72 : 1;
    eyes.forEach(e => { e.style.transform = `translate(${cx * 4.2}px,${cy * 3.4}px)`; e.style.transformOrigin = `${e.getAttribute('cx')}px ${e.getAttribute('cy')}px`; e.setAttribute('r', (13.6 * sq).toFixed(2)); });
    if (!reduce) {
      const br = Math.sin(now / 700) * 0.008;
      head.style.transform = `rotate(${cx * 3}deg)`; head.style.transformOrigin = '580px 230px';
      all.style.transform = `translateY(${-jump}px) scale(${1 - br},${1 + br})`; all.style.transformOrigin = '580px 450px';
      shadow.style.transform = `scale(${1 - jump / 90})`; shadow.style.transformOrigin = '580px 452px';
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const hop = () => { if (reduce) return; const t0 = performance.now(); const f = n => { const p = Math.min(1, (n - t0) / 420); jump = Math.sin(p * Math.PI) * 26; if (p < 1) requestAnimationFrame(f); else jump = 0; }; requestAnimationFrame(f); };
  kol.addEventListener('click', () => {
    if (busy) return; busy = true; lost++; surprise = 1; hop(); say(lost > 2 ? '¡otra vez no!' : '¡mi corbata!');
    tie.style.transformOrigin = '580px 270px';
    const fall = tie.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: 'translate(-4px,18px) rotate(-10deg)', opacity: 1, offset: .25 },
      { transform: 'translate(40px,330px) rotate(85deg)', opacity: 1, offset: .9 },
      { transform: 'translate(46px,350px) rotate(95deg)', opacity: 0 }], { duration: 1000, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' });
    if (cnt) cnt.textContent = lost === 1 ? '¡ups! corbatas perdidas: 1' : `corbatas perdidas: ${lost}`;
    fall.onfinish = () => setTimeout(() => {
      surprise = 0;
      const back = tie.animate([
        { transform: 'translate(0,-60px) scale(.4)', opacity: 0 },
        { transform: 'translate(0,6px) scale(1.06)', opacity: 1, offset: .7 },
        { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
      back.onfinish = () => { fall.cancel(); back.cancel(); busy = false; setTimeout(() => say('¡hola!'), 900); };
    }, 700);
  });
})();

// Blodec identidad: el scroll vertical mueve el nivel de lado; la B camina, salta y coge monedas al pasar
(() => {
  const lvl = document.querySelector('.lvl'); if (!lvl) return;
  const track = lvl.querySelector('.lvl__track'), sky = lvl.querySelector('.lvl__sky'), ground = lvl.querySelector('.lvl__ground'),
    player = lvl.querySelector('.lvl__player'), bar = lvl.querySelector('.lvl__load i'), pct = lvl.querySelector('.lvl__pct'), coinsEl = lvl.querySelector('.lvl__coins');
  const items = [...lvl.querySelectorAll('.lvl__coin,.lvl__block,.lvl__goal')];
  const mq = matchMedia('not all'), reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let dist = 1, x = 0, lastX = 0, hopT = -1, coins = 0;
  const size = () => { if (mq.matches) { lvl.style.height = ''; return; } dist = Math.max(1, track.scrollWidth - innerWidth); lvl.style.height = (dist + innerHeight) + 'px'; upd(); };
  const hop = () => { if (hopT < 0 || performance.now() - hopT > 250) hopT = performance.now(); };
  function upd() {
    if (mq.matches) { const r = lvl.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); bar.style.width = (p * 100) + '%'; pct.textContent = Math.round(p * 100) + '%'; return; }
    const r = lvl.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / dist)); x = p * dist;
    track.style.transform = `translate3d(${-x}px,0,0)`; sky.style.backgroundPosition = `${-x * .3}px 0, ${-x * .3}px 0`;
    ground.style.backgroundPosition = `0 0, ${-x}px 0, 0 34px`; bar.style.width = (p * 100) + '%'; pct.textContent = Math.round(p * 100) + '%';
    const pr = player.getBoundingClientRect(), pc = pr.left + pr.width / 2;
    items.forEach(it => { const b = it.getBoundingClientRect(), passed = it.classList.contains('lvl__goal') ? b.left < innerWidth * .62 : b.left + b.width / 2 < pc, got = it.classList.contains('got');
      if (passed && !got) { it.classList.add('got'); if (it.classList.contains('lvl__coin')) coins++; hop(); }
      else if (!passed && got) { it.classList.remove('got'); if (it.classList.contains('lvl__coin')) coins--; } });
    coinsEl.textContent = '× ' + String(coins).padStart(2, '0');
  }
  const loop = now => {
    if (!mq.matches && !reduce) {
      const v = x - lastX; lastX = x; const walking = Math.abs(v) > .4;
      let y = walking ? Math.abs(Math.sin(now / 70)) * 9 : 0, sx = 1, sy = 1;
      if (hopT >= 0) { const q = (now - hopT) / 480; if (q < 1) { y += Math.sin(q * Math.PI) * 70; sy = 1 + Math.sin(q * Math.PI) * .1; sx = 2 - sy; } else if (q < 1.25) { const s = Math.sin((q - 1) / .25 * Math.PI) * .14; sx = 1 + s; sy = 1 - s; } else hopT = -1; }
      const tilt = Math.max(-8, Math.min(8, v * .35));
      player.style.transform = `translateY(${-y}px) rotate(${tilt}deg) scale(${sx},${sy})`;
    }
    requestAnimationFrame(loop);
  };
  // al girar la tablet, Safari avisa antes de recolocar la página: se vuelve a medir un poco después para no dejar huecos
  let later = [];
  const onResize = () => { size(); later.forEach(clearTimeout); later = [150, 400, 900, 1500].map(ms => setTimeout(size, ms)); };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', onResize); addEventListener('orientationchange', onResize); try { matchMedia('(orientation:portrait)').addEventListener('change', onResize); } catch (e) {} mq.addEventListener('change', size);
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => requestAnimationFrame(size)); [...track.children].forEach(c => ro.observe(c)); }
  addEventListener('load', size); size(); requestAnimationFrame(loop);
})();

// Fucsia: escribe una palabra → código "a lo #FUC51A" → color real; la ejecución se tiñe y el texto cambia a claro u oscuro según el contraste
(() => {
  const box = document.querySelector('.hexpick'); if (!box) return;
  const form = box.querySelector('form'), inp = box.querySelector('input'), out = box.querySelector('.hexpick__out'),
    nw = box.querySelector('.hexpick__new'), secs = [...document.querySelectorAll('.fx-exec')], hueBar = box.querySelector('.hexpick__hue'),
    field = box.querySelector('.hexpick__field'), rr = box.querySelector('.hx-r'), gg = box.querySelector('.hx-g'), bb = box.querySelector('.hx-b');
  const LEET = { A: "4", E: "3", I: "1", O: "0", S: "5", T: "7" }; // como el logo: la palabra se sigue leyendo
  const LOOK = { G: "6", H: "4", J: "1", K: "1", L: "1", M: "3", N: "2", "Ñ": "2", P: "9", Q: "0", R: "2", U: "0", V: "7", W: "3", X: "8", Y: "4", Z: "2" }; // letras que no existen en HEX → el número que más se les parece
  const code = w => w.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9Ñ]/g, '').split('').map(c => LEET[c] || c).join('');
  const toHex = c => {
    const d = c.split("").map(ch => /[0-9A-F]/.test(ch) ? ch : (LOOK[ch] || "0")).join("");
    if (!d) return null; if (d.length === 3) return d.split("").map(x => x + x).join(""); // #ABC = #AABBCC, como en CSS
    let o = d.slice(0, 6); while (o.length < 6) o += d[(o.length - d.length) % d.length]; // si faltan, se repite la palabra
    return o;
  };
  const paint = (hex, label) => {
    const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, L = .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
    const fg = L > .22 ? '#313230' : '#F4F4F4';
    secs.forEach(s => { s.style.setProperty('--fxbg', '#' + hex); s.style.setProperty('--fxfg', fg); });
    nw.style.background = '#' + hex; rr.textContent = r; gg.textContent = g; bb.textContent = b;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn; let h = 0;
    if (dl) { h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; h = (h * 60 + 360) % 360; }
    box.style.setProperty('--hue', `hsl(${h},100%,50%)`); hueBar.style.setProperty('--hy', (h / 360 * 100) + '%');
    field.style.setProperty('--sx', (mx ? dl / mx * 100 : 0) + '%'); field.style.setProperty('--sy', (100 - mx / 255 * 100) + '%');
    out.textContent = label;
  };
  form.addEventListener('submit', e => {
    e.preventDefault(); const c = code(inp.value); if (!c) { inp.focus(); return; }
    const hex = toHex(c);
    paint(hex, `${inp.value.trim().toUpperCase()} → #${c} → hex más parecido #${hex}`);
  });
  box.querySelector('.hexpick__reset').addEventListener('click', () => { inp.value = ''; paint('FF16AF', 'actual: #FF16AF'); secs.forEach(s => { s.style.removeProperty('--fxbg'); s.style.removeProperty('--fxfg'); }); });
  paint('FF16AF', 'actual: #FF16AF'); secs.forEach(s => { s.style.removeProperty('--fxbg'); s.style.removeProperty('--fxfg'); });
})();

// vídeos partidos en trozos (GitHub no deja subir desde la web archivos tan pesados): al acabar uno sigue el otro, en bucle.
// el trozo siguiente se va descargando un poco antes de que acabe el actual, para que no se note el salto
const adelantar = (v, next) => { let done = ''; v.addEventListener('timeupdate', () => {
  const s = next(); if (!s || done === s || !v.duration || v.duration - v.currentTime > 12) return;
  done = s; const n = document.createElement('video'); n.muted = true; n.preload = 'auto'; n.src = s; v._next = n; }); };
document.querySelectorAll('video[data-parts]').forEach(v => {
  const parts = v.dataset.parts.split(','); let i = 0;
  adelantar(v, () => parts[(i + 1) % parts.length]);
  v.addEventListener('ended', () => { i = (i + 1) % parts.length; v.src = parts[i]; v.play().catch(() => {}); });
});
(() => { const d = document.getElementById('docv'); if (d) adelantar(d, () => { const m = (d.getAttribute('src') || '').match(/^(.*dhd_)(\d+)\.mp4$/); return m && +m[2] < 21 ? m[1] + (+m[2] + 1) + '.mp4' : ''; }); })();
