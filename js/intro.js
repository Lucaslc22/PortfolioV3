/* Introduction « Kinetic Editorial » de l'accueil.
   - Jouée une seule fois par session, uniquement à l'arrivée sur l'accueil (pas avec une ancre
     comme #projets, pas en revenant d'une page projet), jamais si le système demande moins de mouvement.
   - Calque posé au-dessus de la page : le site se charge et s'initialise dessous.
   - Quatre verbes (mes métiers) avec leurs images, puis un aplat bleu dépose le nom à sa place exacte
     dans le hero. Environ 3 secondes. Aucun clignotement : les plans se poussent, rien ne stroboscope.
   - « Passer l'intro » (bouton ou Échap) ; toute erreur retire le calque, la page reste utilisable. */
(function () {
  const root = document.documentElement;
  if (!root.classList.contains('ix-pending')) return;

  const KEY = 'llc-intro-vue';
  const S = {
    itw: 'img/opt/miniature-itw-800.jpg',
    roze: 'img/projets/roze/yt-2-800.jpg',
    paysage: 'videos/opt/awf-animation-2a2-lecalvez-lucas-paysage-blender.jpg',
    interieur: 'img/opt/int-vf-800.jpg',
    bhz1: 'img/projets/bhz/ig-01-360.jpg',
    bhz2: 'img/projets/bhz/ig-05-360.jpg',
    bhz3: 'img/projets/bhz/ig-07-360.jpg',
  };
  const BEATS = [
    { w: 'Filmer', tag: 'Audiovisuel', imgs: ['itw'] },
    { w: 'Monter', tag: 'Montage vidéo', imgs: ['roze'] },
    { w: 'Modéliser', tag: '3D', imgs: ['paysage', 'interieur'] },
    { w: 'Communiquer', tag: 'Communication digitale', imgs: ['bhz1', 'bhz2', 'bhz3'] },
  ];

  // Préchargement lancé tout de suite, pendant que la page se construit.
  const loaded = Promise.allSettled(Object.values(S).map((src) => new Promise((ok, ko) => {
    const im = new Image(); im.onload = () => (im.decode ? im.decode().then(ok, ok) : ok()); im.onerror = ko; im.src = src;
  })));

  const el = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    parent && parent.append(e);
    return e;
  };

  function start() {
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* navigation privée : sans conséquence */ }
    const layer = el('div', 'ix', document.body);
    layer.setAttribute('aria-hidden', 'true');
    const skip = el('button', 'ix-skip', document.body, "Passer l'intro");
    skip.type = 'button';
    root.classList.remove('ix-pending');
    root.classList.add('ix-on');

    const ctrl = new AbortController();
    const anims = [];
    let done = false;
    const anim = (node, kf, opts) => {
      const a = node.animate(kf, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.2,.7,.2,1)' }, opts));
      anims.push(a);
      return a.finished;
    };
    const wait = (ms) => new Promise((res, rej) => {
      const t = setTimeout(res, ms);
      ctrl.signal.addEventListener('abort', () => { clearTimeout(t); rej(new DOMException('skip', 'AbortError')); }, { once: true });
    });
    const onKey = (e) => { if (e.key === 'Escape') end(true); };

    async function end(fast) {
      if (done) return;
      done = true;
      ctrl.abort();
      skip.remove();
      document.removeEventListener('keydown', onKey);
      if (fast) await layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).finished.catch(() => {});
      anims.forEach((a) => a.cancel());
      layer.remove();
      root.classList.remove('ix-on');
    }
    skip.addEventListener('click', () => end(true));
    document.addEventListener('keydown', onKey);

    async function play() {
      await Promise.race([loaded, wait(600)]);
      const vw = innerWidth, vh = innerHeight, mobile = vw < 768;
      const place = (k, n, vertical) => {
        if (mobile) {
          const w = vertical ? vw * 0.26 : vw * 0.78, h = vertical ? w * 16 / 9 : w * 9 / 16;
          return { left: vertical ? 16 + k * (w + 8) : vw - w - 16, top: vertical ? vh * 0.56 : vh * 0.14 + k * (h * 0.55), w, h };
        }
        if (vertical) { const h = vh * 0.62, w = h * 9 / 16; return { left: vw * 0.52 + k * (w * 0.78), top: vh * 0.16 + (k % 2) * vh * 0.08, w, h }; }
        const w = n === 1 ? vw * 0.46 : vw * 0.34, h = w * 9 / 16;
        return { left: vw * (n === 1 ? 0.48 : 0.5 + k * 0.12), top: vh * (n === 1 ? 0.12 : 0.1 + k * 0.32), w, h };
      };

      let prev = null;
      for (const [i, b] of BEATS.entries()) {
        const box = el('div', 'ix-beat', layer);
        b.imgs.forEach((k, j) => {
          const p = place(j, b.imgs.length, k.startsWith('bhz'));
          const shot = el('div', 'ix-shot', box);
          const im = el('img', '', shot); im.src = S[k]; im.alt = '';
          Object.assign(shot.style, { left: p.left + 'px', top: p.top + 'px', width: p.w + 'px', height: p.h + 'px' });
          anim(shot, [
            { transform: 'translateX(24vw) scale(.92)', opacity: 0 },
            { transform: 'translateX(0) scale(1)', opacity: 1, offset: 0.55 },
            { transform: 'translateX(-2vw) scale(1)', opacity: 1 },
          ], { duration: 560, delay: j * 70, easing: 'cubic-bezier(.2,.8,.2,1)' });
        });
        const word = el('span', 'ix-word', box, b.w);
        anim(word, [
          { transform: 'translateY(-10%)', clipPath: 'inset(100% 0 0 0)', letterSpacing: '.04em' },
          { transform: 'translateY(-50%)', clipPath: 'inset(0% 0 0 0)', letterSpacing: '-.02em', offset: 0.5 },
          { transform: 'translateY(-50%) translateX(-1.5vw)', clipPath: 'inset(0% 0 0 0)', letterSpacing: '-.02em' },
        ], { duration: 560 });
        const tag = el('span', 'ix-tag', box);
        el('b', '', tag, '0' + (i + 1));
        tag.append(b.tag);
        if (prev) {
          const old = prev;
          old.querySelector('.ix-tag')?.remove();
          anim(old, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14vh)', opacity: 0 }], { duration: 170, easing: 'cubic-bezier(.7,0,.8,.2)' }).then(() => old.remove());
        }
        prev = box;
        await wait(440);
      }

      // Aplat bleu : il couvre l'écran, emporte le dernier plan et dépose le nom à sa place.
      const band = el('div', 'ix-band', layer);
      await anim(band, [{ transform: 'translateX(-101%)' }, { transform: 'translateX(0)' }], { duration: 300, easing: 'cubic-bezier(.7,0,.3,1)' });
      prev.remove();
      scrollTo(0, 0);
      const names = [...document.querySelectorAll('.hero__n')].map((n) => {
        const r = n.getBoundingClientRect();
        const cs = getComputedStyle(n);
        const c = el('span', 'ix-name' + (n.classList.contains('hero__n--front') ? ' ix-name--front' : ''), layer, n.textContent.trim());
        Object.assign(c.style, { left: r.left + 'px', top: r.top + 'px', fontSize: cs.fontSize, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing });
        return c;
      });
      await Promise.all([
        anim(band, [{ transform: 'translateX(0)' }, { transform: 'translateX(101%)' }], { duration: 380, easing: 'cubic-bezier(.7,0,.3,1)' }),
        ...names.map((n, i) => anim(n, [{ transform: 'translateX(-6vw)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 60 + i * 80 })),
      ]);
      // Le calque s'efface : silhouette, showreel et texte apparaissent autour du nom.
      await anim(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out' });
      end(false);
    }

    play().catch((e) => {
      if (!e || e.name !== 'AbortError') console.error('Introduction interrompue :', e);
      end(true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
