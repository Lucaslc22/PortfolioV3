// Portfolio Lucas Le Calvez — script commun (accueil + pages projet)
document.documentElement.classList.add('js');
// Toute visite d'une page du site compte comme une arrivée : l'intro de l'accueil ne rejoue pas ensuite.
try { sessionStorage.setItem('llc-intro-vue', '1'); } catch (e) { /* navigation privée */ }

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

document.addEventListener('DOMContentLoaded', () => {
  initMenu();
  initPlayhead();
  initPlayers();
  initFilters();
  initPreview();
  initEpisodes();
  initFeed();
  initCopy();
  initCharte();
  initFilms();
});

// Épisodes YouTube : rien n'est chargé depuis YouTube avant le clic (youtube-nocookie).
// Une seule vidéo à la fois : changer d'épisode retire le lecteur en cours.
function initEpisodes() {
  const root = document.querySelector('[data-episodes]');
  if (!root) return;
  const box = root.querySelector('[data-yt]');
  const facade = box.querySelector('[data-yt-play]');
  const q = (s) => root.querySelector(s);

  const play = (id, title) => {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
    frame.title = `Lecteur YouTube : ${title}`;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    facade.hidden = true;
    box.querySelector('iframe')?.remove();
    box.append(frame);
    frame.focus();
  };
  facade.addEventListener('click', (e) => { e.preventDefault(); play(facade.dataset.id, facade.dataset.title); });

  for (const btn of root.querySelectorAll('.ep')) {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      root.querySelectorAll('.ep').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const { id, thumb, title, text, meta } = btn.dataset;
      const url = `https://www.youtube.com/watch?v=${id}`;
      box.querySelector('iframe')?.remove();
      const img = facade.querySelector('img');
      img.removeAttribute('srcset');
      img.src = thumb;
      facade.href = url;
      facade.dataset.id = id;
      facade.dataset.title = title;
      facade.querySelector('.sr').textContent = ` : ${title} (lecteur YouTube)`;
      facade.hidden = false;
      const [ep, duration, date] = meta.split('|');
      q('[data-ep-meta]').replaceChildren(...[ep, duration, date].map((t) => {
        const s = document.createElement('span'); s.textContent = t; return s;
      }));
      q('[data-ep-title]').textContent = title;
      q('[data-ep-text]').textContent = text;
      q('[data-ep-link]').href = url;
    });
  }
}

// Fil Instagram : défilement horizontal piloté par les flèches (et le clavier dans la liste).
function initFeed() {
  const root = document.querySelector('[data-feed]');
  if (!root) return;
  const track = root.querySelector('[data-feed-track]');
  const prev = root.querySelector('[data-feed-prev]');
  const next = root.querySelector('[data-feed-next]');
  const step = () => Math.max(track.clientWidth * 0.8, 200);
  const behavior = reduceMotion.matches ? 'auto' : 'smooth';
  const update = () => {
    prev.disabled = track.scrollLeft <= 4;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior }));
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  addEventListener('resize', update);
  update();
}

// Menu plein écran (mobile / tablette)
function initMenu() {
  const btn = document.querySelector('[data-menu]');
  const nav = document.getElementById('nav');
  if (!btn || !nav) return;
  const setOpen = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Fermer' : 'Menu';
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  };
  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); btn.focus(); }
  });
}

// Tête de lecture : la ligne rose sous l'en-tête suit la progression de la page
function initPlayhead() {
  const bar = document.querySelector('[data-playhead]');
  if (!bar) return;
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--progress', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0);
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

// Lecteurs : lecture auto en sourdine quand visibles, pause, son, timecode
function initPlayers() {
  const players = [...document.querySelectorAll('[data-player]')];
  if (!players.length) return;

  const tc = (t) => {
    const f = Math.floor((t % 1) * 24);
    const s = Math.floor(t);
    return [0, Math.floor(s / 60), s % 60, f].map((n) => String(n).padStart(2, '0')).join(':');
  };

  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = target.querySelector('video');
      if (isIntersecting && !target.dataset.userPaused) video.play().catch(() => setPaused(target, true));
      else video.pause();
    }
  }, { threshold: 0.35 });

  function setPaused(player, paused) {
    const btn = player.querySelector('[data-toggle]');
    player.classList.toggle('is-paused', paused);
    if (btn) { btn.textContent = paused ? 'Lecture' : 'Pause'; btn.setAttribute('aria-pressed', String(paused)); }
  }

  for (const player of players) {
    const video = player.querySelector('video');
    const toggle = player.querySelector('[data-toggle]');
    const sound = player.querySelector('[data-sound]');
    const label = player.querySelector('[data-tc]');

    video.addEventListener('play', () => setPaused(player, false));
    video.addEventListener('pause', () => setPaused(player, true));
    if (label) video.addEventListener('timeupdate', () => { label.textContent = tc(video.currentTime); });

    toggle?.addEventListener('click', () => {
      if (video.paused) { delete player.dataset.userPaused; video.play(); }
      else { player.dataset.userPaused = '1'; video.pause(); }
    });
    sound?.addEventListener('click', () => {
      video.muted = !video.muted;
      sound.textContent = video.muted ? 'Activer le son' : 'Couper le son';
      sound.setAttribute('aria-pressed', String(!video.muted));
      if (!video.muted && video.paused) { delete player.dataset.userPaused; video.play(); }
    });

    // Mouvement réduit : rien ne démarre seul, le visiteur lance la lecture
    if (reduceMotion.matches) { player.dataset.userPaused = '1'; setPaused(player, true); }
    io.observe(player);
  }
}

// Filtres de l'index des projets
function initFilters() {
  const buttons = [...document.querySelectorAll('[data-filter]')];
  const rows = [...document.querySelectorAll('.index__row')];
  const status = document.querySelector('[data-filter-status]');
  if (!buttons.length) return;
  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const f = btn.dataset.filter;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      for (const row of rows) {
        const match = f === 'all' || row.dataset.cats.split(' ').includes(f);
        row.hidden = !match;
        if (match) shown++;
      }
      if (status) status.textContent = `${shown} projet${shown > 1 ? 's' : ''} affiché${shown > 1 ? 's' : ''}`;
    });
  }
}

// Aperçu qui suit le curseur au survol de l'index (souris uniquement)
function initPreview() {
  const links = document.querySelectorAll('[data-preview]');
  if (!links.length || !finePointer.matches) return;
  const box = document.createElement('div');
  box.className = 'preview';
  box.setAttribute('aria-hidden', 'true');
  const img = new Image();
  img.alt = '';
  box.append(img);
  document.body.append(box);

  // Précharge les aperçus dès que la souris approche de la liste (11 petites images).
  const list = links[0].closest('ol') || document.body;
  list.addEventListener('pointerenter', () => {
    for (const l of links) { const p = new Image(); p.src = l.dataset.preview; }
  }, { once: true });

  const head = document.querySelector('[data-head]');
  const GAP = 24, MARGIN = 12;
  let x = 0, y = 0, cx = 0, cy = 0, raf = 0, current = null;

  // Position bornée à l'écran : à droite du curseur, ou à gauche s'il n'y a pas la place,
  // jamais sous l'en-tête fixe ni sous le bas de la fenêtre.
  const place = (px, py) => {
    const w = box.offsetWidth, h = box.offsetHeight;
    const top = (head ? head.getBoundingClientRect().bottom : 0) + MARGIN;
    const left = px + GAP + w > innerWidth - MARGIN ? px - GAP - w : px + GAP;
    const t = Math.min(Math.max(py - h / 2, top), innerHeight - h - MARGIN);
    box.style.transform = `translate(${Math.round(left)}px, ${Math.round(t)}px)`;
  };
  const loop = () => {
    const k = reduceMotion.matches ? 1 : 0.2;
    cx += (x - cx) * k; cy += (y - cy) * k;
    place(cx, cy);
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.5 ? requestAnimationFrame(loop) : 0;
  };
  const move = (e) => { x = e.clientX; y = e.clientY; if (!raf) raf = requestAnimationFrame(loop); };

  for (const link of links) {
    link.addEventListener('mouseenter', (e) => {
      current = link;
      // Positionné tout de suite à l'endroit du curseur (le défilement à la molette
      // déclenche mouseenter sans mousemove) ; affiché seulement une fois l'image prête.
      cx = x = e.clientX; cy = y = e.clientY;
      place(x, y);
      const src = link.dataset.preview;
      if (img.getAttribute('src') !== src) img.src = src;
      const show = () => { if (current === link) box.classList.add('is-on'); };
      if (img.complete && img.naturalWidth) show();
      else { box.classList.remove('is-on'); img.decode().then(show, show); }
    });
    link.addEventListener('mousemove', move);
    link.addEventListener('mouseleave', () => { if (current === link) current = null; box.classList.remove('is-on'); });
  }
  // Le contenu défile sous un curseur immobile : on masque pour éviter un aperçu décalé.
  addEventListener('scroll', () => { if (!current) box.classList.remove('is-on'); }, { passive: true });
}

// Étude de branding : copier une couleur de la palette (presse-papiers + annonce accessible).
function initCopy() {
  const status = document.querySelector('[data-copy-status]');
  for (const btn of document.querySelectorAll('[data-copy]')) {
    const label = btn.textContent;
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try { await navigator.clipboard.writeText(value); } catch (e) { return; }
      btn.textContent = `${value} copié`;
      btn.classList.add('is-done');
      if (status) status.textContent = `Couleur ${value} copiée dans le presse-papiers`;
      setTimeout(() => { btn.textContent = label; btn.classList.remove('is-done'); }, 1800);
    });
  }
}

// Vidéo d'un projet (module « film ») : la façade est remplacée par le lecteur youtube-nocookie au clic.
function initFilms() {
  for (const root of document.querySelectorAll('[data-film]')) {
    const box = root.querySelector('[data-yt]');
    const facade = box && box.querySelector('[data-yt-play]');
    if (!facade) continue;
    facade.addEventListener('click', (e) => {
      e.preventDefault();
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${facade.dataset.id}?autoplay=1&rel=0&modestbranding=1`;
      frame.title = `Lecteur YouTube : ${facade.dataset.title}`;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      facade.hidden = true;
      box.append(frame);
      frame.focus();
    });
  }
}

// Visionneuse plein écran (charte graphique, maquettes) : une page à la fois (flèches, clavier, glissement au doigt).
// Variante « --tall » : chaque page défile verticalement ; « Zoom » l'affiche en taille réelle (image haute définition).
function initCharte() {
  const dlg = document.querySelector('[data-charte]');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const track = dlg.querySelector('[data-charte-track]');
  const slides = [...track.children];
  const prev = dlg.querySelector('[data-charte-prev]');
  const next = dlg.querySelector('[data-charte-next]');
  const nOut = dlg.querySelector('[data-charte-n]');
  const tOut = dlg.querySelector('[data-charte-t]');
  let current = 0, loaded = false;

  const load = () => {
    if (loaded) return;
    loaded = true;
    for (const im of track.querySelectorAll('img[data-src]')) { im.loading = 'lazy'; im.decoding = 'async'; im.src = im.dataset.src; }
  };
  const zoom = dlg.querySelector('[data-charte-zoom]');
  const full = (k) => { const im = slides[k].querySelector('img[data-full]'); if (im && im.src !== new URL(im.dataset.full, location.href).href) im.src = im.dataset.full; };
  const show = (k) => {
    if (k !== current) slides[current].scrollTo?.(0, 0);
    if (zoom && zoom.getAttribute('aria-pressed') === 'true') full(k);
    current = k;
    nOut.textContent = k + 1;
    tOut.textContent = slides[k].dataset.title;
    prev.disabled = k === 0;
    next.disabled = k === slides.length - 1;
  };
  const go = (k, smooth = true) => {
    k = Math.max(0, Math.min(slides.length - 1, k));
    track.scrollTo({ left: k * track.clientWidth, behavior: smooth && !reduceMotion.matches ? 'smooth' : 'auto' });
    show(k);
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) show(slides.indexOf(e.target));
  }, { root: track, threshold: 0.6 });
  slides.forEach((s) => io.observe(s));

  for (const b of document.querySelectorAll('[data-charte-open]')) {
    b.addEventListener('click', () => {
      load();
      dlg.showModal();
      document.documentElement.classList.add('is-locked');
      requestAnimationFrame(() => go(+b.dataset.charteOpen, false));
    });
  }
  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  dlg.querySelector('[data-charte-close]').addEventListener('click', () => dlg.close());
  zoom?.addEventListener('click', () => {
    const on = zoom.getAttribute('aria-pressed') !== 'true';
    zoom.setAttribute('aria-pressed', String(on));
    zoom.textContent = on ? 'Ajuster' : 'Zoom';
    dlg.classList.toggle('is-zoomed', on);
    if (on) full(current);
  });
  dlg.addEventListener('close', () => document.documentElement.classList.remove('is-locked'));
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
  });
  addEventListener('resize', () => { if (dlg.open) go(current, false); });
}
