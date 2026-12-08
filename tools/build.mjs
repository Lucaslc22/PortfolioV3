#!/usr/bin/env node
// Génère les 13 pages projet et la liste des projets de l'accueil
// à partir de content/projects.json. Aucune dépendance : `node tools/build.mjs`.
// Le site reste 100 % statique (HTML/CSS/JS) : ce script ne sert qu'à éviter
// de modifier 13 fichiers à la main.

import { readFileSync, writeFileSync, openSync, readSync, closeSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const projects = JSON.parse(readFileSync(join(ROOT, 'content/projects.json'), 'utf8'));
const SITE = { name: 'Lucas Le Calvez', email: 'lecalvezlucas222@gmail.com', cv: 'CV-Lucas-Le-Calvez-Communication.pdf' };

// Empreinte des fichiers CSS/JS : change à chaque modification, pour que les navigateurs
// (et GitHub Pages) ne servent jamais une ancienne version en cache.
const v = (f) => createHash('sha1').update(readFileSync(join(ROOT, f))).digest('hex').slice(0, 8);
const CSS_V = v('css/style.css'), JS_V = v('js/script.js'), INTRO_V = v('js/intro.js');

const CATS = { video: 'Vidéo', '3d': '3D', graphisme: 'Graphisme', web: 'Web', comm: 'Communication' };
const catText = (p) => p.catLabel || p.cats.map((c) => CATS[c]).join(' · ');
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s = '') => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').trim();
const pad = (n) => String(n).padStart(2, '0');

// Dimensions d'un JPEG (marqueur SOF), pour fixer width/height et éviter les sauts de mise en page.
const sizeCache = new Map();
function jpegSize(rel) {
  if (sizeCache.has(rel)) return sizeCache.get(rel);
  const fd = openSync(join(ROOT, rel), 'r');
  const buf = Buffer.alloc(256 * 1024);
  readSync(fd, buf, 0, buf.length, 0);
  closeSync(fd);
  let i = 2, size = null;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      size = { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
      break;
    }
    i += 2 + len;
  }
  sizeCache.set(rel, size);
  return size;
}
const thumb = (src) => src.replace(/\.jpg$/, '-800.jpg');
const still = (m) => (m.type === 'image' ? m.src : m.poster);

function img(src, alt, { prefix = '', cls = '', sizes = '100vw', lazy = true, small = false } = {}) {
  const s = jpegSize(src) || { w: 1600, h: 900 };
  const hasSmall = !src.startsWith('videos/');
  const srcset = hasSmall ? ` srcset="${prefix}${thumb(src)} 800w, ${prefix}${src} ${s.w}w" sizes="${sizes}"` : '';
  const main = small && hasSmall ? thumb(src) : src;
  return `<img${cls ? ` class="${cls}"` : ''} src="${prefix}${main}"${srcset} width="${s.w}" height="${s.h}" alt="${esc(alt)}"${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`;
}

function player(m, alt, prefix, { label = '' } = {}) {
  const s = jpegSize(m.poster) || { w: 1600, h: 900 };
  const sound = m.sound ? `
          <button class="player__btn" type="button" data-sound aria-pressed="false">Activer le son</button>` : '';
  return `<div class="player" data-player>
        <video src="${prefix}${m.src}" poster="${prefix}${m.poster}" width="${s.w}" height="${s.h}" muted loop playsinline preload="metadata" aria-label="${esc(alt)}"></video>
        <div class="player__bar">
          <span class="player__rec" aria-hidden="true">${esc(label)}</span>
          <span class="player__tc" data-tc aria-hidden="true">00:00:00:00</span>
          <button class="player__btn" type="button" data-toggle aria-pressed="false">Pause</button>${sound}
        </div>
      </div>`;
}

function media(m, alt, prefix, opts = {}) {
  if (m.type === 'loop') return player(m, alt, prefix, opts);
  return `<div class="frame${m.portrait ? ' frame--portrait' : ''}">${img(m.src, alt, { prefix, sizes: opts.sizes || '(min-width: 1024px) 80vw, 100vw', lazy: opts.lazy !== false })}</div>`;
}

const icons = `<link rel="icon" href="PREFIXfavicon.svg" type="image/svg+xml">`;
const fonts = `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..900&family=IBM+Plex+Mono:wght@400;500&display=swap">`;

export function header(prefix, current = '') {
  // Sur l'accueil, des ancres simples (pas de rechargement) ; ailleurs, retour vers index.html.
  const home = prefix ? `${prefix}index.html` : '';
  const link = (href, label, key) => `<a href="${href}"${current === key ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<a class="skip" href="#contenu">Aller au contenu</a>
  <header class="site-head" data-head>
    <div class="wrap site-head__in">
      <a class="brand" href="${home || '#top'}" aria-label="Lucas Le Calvez, accueil">
        <img src="${prefix}img/logo/monogramme-lucas-noir.svg" width="428" height="487" alt="">
      </a>
      <nav class="nav" id="nav" aria-label="Navigation principale">
        ${link(`${home}#projets`, 'Projets', 'projets')}
        ${link(`${home}#competences`, 'Compétences', 'competences')}
        ${link(`${home}#parcours`, 'Parcours', 'parcours')}
        ${link(`${home}#contact`, 'Contact', 'contact')}
        <a class="btn btn--small" href="${prefix}${SITE.cv}" download>CV <span class="sr">(PDF, 0,7 Mo)</span></a>
      </nav>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" data-menu>Menu</button>
    </div>
    <div class="playhead" aria-hidden="true"><span data-playhead></span></div>
  </header>`;
}

function footer(prefix) {
  return `<footer class="site-foot" id="contact">
    <div class="wrap">
      <h2 class="foot-title">Un stage, un projet&nbsp;? Discutons<span>.</span></h2>
      <div class="foot-actions">
        <a class="btn btn--light" href="mailto:${SITE.email}">${SITE.email}</a>
        <a class="btn btn--ghost-light" href="${prefix}${SITE.cv}" download>Télécharger mon CV</a>
        <a class="link-light" href="https://www.linkedin.com/in/lucas-le-calvez/" target="_blank" rel="noopener">LinkedIn <span class="sr">(nouvel onglet)</span>↗</a>
        <a class="link-light" href="https://www.instagram.com/lucas_le_calvez_pro/" target="_blank" rel="noopener">Instagram <span class="sr">(nouvel onglet)</span>↗</a>
      </div>
      <div class="foot-bottom">
        <span>© 2026 Lucas Le Calvez · Lannion, Bretagne</span>
        <a href="#top">Retour en haut ↑</a>
      </div>
    </div>
  </footer>`;
}

function head({ title, description, prefix, image, extraFonts = '' }) {
  return `<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="theme-color" content="#F5EFE4">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${prefix}${image}">
  <meta name="twitter:card" content="summary_large_image">
  ${icons.replace('PREFIX', prefix)}
  ${fonts}${extraFonts ? `
  <link rel="stylesheet" href="${extraFonts}">` : ''}
  <link rel="stylesheet" href="${prefix}css/style.css?v=${CSS_V}">`;
}

// ---------- Module « épisodes » : un lecteur YouTube au clic + la liste des vidéos montées ----------
// Rien n'est chargé depuis YouTube avant le clic (youtube-nocookie, une seule vidéo à la fois).
function episodes(p, prefix) {
  const e0 = p.episodes[0];
  const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
  const items = p.episodes.map((e, k) => `<li>
            <button class="ep" type="button" aria-pressed="${k === 0}" aria-controls="ep-main"
              data-id="${e.id}" data-thumb="${prefix}${e.thumb}" data-title="${esc(e.title)}" data-text="${esc(e.text)}"
              data-meta="${esc(`${e.ep}|${e.duration}|${e.date}`)}">
              ${img(e.thumb, '', { prefix, small: true, cls: 'ep__img', sizes: '160px' })}
              <span class="ep__body"><span class="ep__n">${esc(e.ep)} · ${esc(e.duration)}</span><span class="ep__t">${esc(e.guest || e.title)}</span></span>
            </button>
          </li>`).join('\n          ');
  return `<div class="episodes" data-episodes>
        <div class="episodes__main" id="ep-main">
          <div class="yt" data-yt>
            <a class="yt__facade" href="${yt(e0.id)}" target="_blank" rel="noopener" data-yt-play data-id="${e0.id}" data-title="${esc(e0.title)}">
              ${img(e0.thumb, '', { prefix, lazy: false, sizes: '(min-width: 1024px) 860px, 100vw' })}
              <span class="yt__play"><span class="yt__icon" aria-hidden="true"></span><span class="yt__label">Lire l'épisode<span class="sr"> : ${esc(e0.title)} (lecteur YouTube)</span></span></span>
            </a>
          </div>
          <div class="episodes__info" data-ep-info aria-live="polite">
            <p class="eyebrow eyebrow--night" data-ep-meta><span>${esc(e0.ep)}</span><span>${esc(e0.duration)}</span><span>${esc(e0.date)}</span></p>
            <h2 class="episodes__title" data-ep-title>${esc(e0.title)}</h2>
            <p class="episodes__text" data-ep-text>${esc(e0.text)}</p>
            <a class="link-light" href="${yt(e0.id)}" target="_blank" rel="noopener" data-ep-link>Voir sur YouTube <span class="sr">(nouvel onglet)</span>↗</a>
          </div>
        </div>
        <div class="episodes__side">
          <h2 class="episodes__label">${p.episodes.length} épisodes montés</h2>
          <ol class="episodes__list">
          ${items}
          </ol>
          <p class="episodes__note">Le lecteur YouTube, en mode confidentialité renforcée, ne se charge qu'après un clic.</p>
        </div>
      </div>`;
}

// ---------- Module « fil Instagram » : vignettes au format d'origine, liens vers chaque publication ----------
function feed(p, prefix) {
  const items = p.feed.map((f) => {
    const r = f.ratio === '4:5' ? 'r45' : 'r916';
    const s = jpegSize(f.img) || { w: 720, h: 1280 };
    return `<li class="feed__item feed__item--${r}">
            <a href="https://www.instagram.com/p/${f.id}/" target="_blank" rel="noopener" aria-label="Publication ${f.n} sur Instagram, format ${f.ratio} (nouvel onglet)">
              <img src="${prefix}${f.small}" srcset="${prefix}${f.small} 360w, ${prefix}${f.img} ${s.w}w" sizes="(min-width: 768px) 280px, 60vw" width="${s.w}" height="${s.h}" alt="" loading="lazy" decoding="async">
              <span class="feed__n" aria-hidden="true">${f.n}</span>
              <span class="feed__ratio" aria-hidden="true">${f.ratio}</span>
              <span class="feed__go" aria-hidden="true">Voir sur Instagram ↗</span>
            </a>
          </li>`;
  }).join('\n          ');
  return `<div class="feed" data-feed>
        <div class="feed__head">
          <h2 class="feed__title"><span>${p.feed.length}</span> publications Instagram</h2>
          <div class="feed__nav">
            <button class="feed__btn" type="button" data-feed-prev aria-label="Publications précédentes">←</button>
            <button class="feed__btn" type="button" data-feed-next aria-label="Publications suivantes">→</button>
          </div>
        </div>
        <ol class="feed__track" data-feed-track tabindex="0" aria-label="Les ${p.feed.length} publications, défilement horizontal">
          ${items}
        </ol>
      </div>`;
}

// ---------- Module « étude de branding » (Lannion Cœur de Ville) ----------
// Logos : SVG vectoriels convertis depuis les PDF fournis (tracés et couleurs d'origine, texte vectorisé).
// Couleurs et typographies du client : uniquement dans les plateaux de présentation, jamais dans l'interface du portfolio.
const LCV = 'img/projets/lcv/';
const svgSize = (rel) => {
  const m = readFileSync(join(ROOT, rel), 'utf8').match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/);
  return { w: Math.round(+m[3] * 10), h: Math.round(+m[4] * 10) };
};
const logo = (name, alt, prefix, cls = '') => {
  const src = `${LCV}logo/${name}.svg`; const s = svgSize(src);
  return `<img${cls ? ` class="${cls}"` : ''} src="${prefix}${src}" width="${s.w}" height="${s.h}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
};
const CHARTE = ['Couverture', 'Introduction', 'Sommaire', 'Logotype', 'Logotype : symbolique et intentions', 'Principes constructifs et zone de protection', "Règles d'usage du logo", 'Couleurs', 'Couleurs : références et rôles', 'Typographies', 'Typographies : spécimens', "Pictogrammes : exemples d'usages", 'Pictogrammes', 'Pictogrammes : principes constructifs', "Exemples d'icônes", 'Photographies', "Photographies : règles d'usage", 'Photographies : à éviter', 'Photographies : à privilégier', 'Documents print', 'Mises en page de documents types', 'Web : affiche et newsletter', 'Web', 'Exemple de publication', 'Livrables', 'Liste des livrables'];

function brandStage(prefix) {
  return `<section class="bx-stage" aria-label="Logo principal de Lannion Cœur de Ville">
      <div class="bx-stage__in">
        <img class="bx-stage__logo" src="${prefix}${LCV}logo/blanc-avecfond.svg" width="2331" height="1650" alt="Logo de Lannion Cœur de Ville : un cœur rouge cerné de noir, suivi des mots « Lannion » et « Cœur de Ville » en lettres blanches arrondies, sur fond rouge" fetchpriority="high">
      </div>
      <p class="bx-stage__note wrap">Logo principal, version pour fonds foncés</p>
    </section>`;
}

function brandStudy(p, prefix) {
  const tiles = [
    ['normal-sansfond', 'Horizontale', 'Fonds clairs · sans fond', 'light', 'wide'],
    ['coeur', 'Le cœur seul', 'Isolé du logo empilé fourni', 'light', ''],
    ['blanc-avecfond', 'Horizontale', 'Fonds foncés · avec fond rouge', 'red', 'wide'],
    ['blanc-empile-sansfond', 'Empilée', 'Fonds foncés · sans fond', 'red', ''],
    ['normal-empile-sansfond', 'Empilée', 'Fonds clairs · sans fond', 'pink', ''],
    ['normal-empile-avecfond', 'Empilée', 'Avec fond rose poudré', 'paper', 'file'],
    ['normal-avecfond', 'Horizontale', 'Avec fond rose poudré', 'paper', 'file'],
  ].map(([f, t, d, bg, mod]) => `<figure class="bx-tile bx-tile--${bg}${mod ? ` bx-tile--${mod}` : ''}">
            <div class="bx-tile__art">${logo(f, `Logo Lannion Cœur de Ville, version ${t.toLowerCase()} : ${d.toLowerCase()}`, prefix)}</div>
            <figcaption><strong>${esc(t)}</strong><span>${esc(d)}</span></figcaption>
          </figure>`).join('\n          ');

  const colors = [
    ['Rouge', 'E73B3B', '231 · 59 · 59', '0 · 74 · 74 · 9', 'Principale', "Symbolise l'énergie, la vitalité et l'animation du centre-ville, tout en attirant l'attention.", 'red'],
    ['Rose poudré', 'FBD8D4', '251 · 216 · 212', '0 · 14 · 16 · 2', 'Secondaire', "Apporte de la douceur et équilibre l'ensemble visuel.", 'pink'],
    ['Noir', '000000', '0 · 0 · 0', '0 · 0 · 0 · 100', 'Accent', 'Habille les textes et le contour du cœur, pour la présence et la lisibilité.', 'black'],
    ['Blanc', 'FFFFFF', '255 · 255 · 255', '0 · 0 · 0 · 0', 'Accent', 'Fond des documents et texte sur les aplats rouges.', 'white'],
  ].map(([n, hex, rvb, cmjn, role, txt, k]) => `<li class="bx-swatch bx-swatch--${k}">
            <div class="bx-swatch__chip">
              <span class="bx-swatch__role">${role}</span>
              <span class="bx-swatch__name">${n}</span>
            </div>
            <dl class="bx-swatch__ref">
              <div><dt>Hex</dt><dd>#${hex}</dd></div>
              <div><dt>RVB</dt><dd>${rvb}</dd></div>
              <div><dt>CMJN</dt><dd>${cmjn}</dd></div>
            </dl>
            <p class="bx-swatch__txt">${txt}</p>
            <button class="bx-copy" type="button" data-copy="#${hex}">Copier #${hex}</button>
          </li>`).join('\n          ');

  const fontsList = [
    ['lilita', 'Lilita One', 'Titres et éléments visuels importants', 'Expressive et dynamique : elle attire l\'attention et apporte de l\'énergie à la communication.', 'La grande braderie', 'Aa'],
    ['playfair', 'Playfair Display', 'Titres secondaires et éléments éditoriaux', 'Élégante et structurée : elle apporte une touche de raffinement et crée un contraste avec les typographies plus neutres.', 'de l\'hiver', 'Aa'],
    ['park', 'National Park', 'Textes courants et informations pratiques', 'Neutre et lisible, sur les supports imprimés comme numériques.', 'Vivez la magie de l\'hiver en profitant de réductions exceptionnelles !', 'Aa'],
  ].map(([k, n, role, txt, ex, aa]) => `<article class="bx-font bx-font--${k}">
            <p class="bx-font__aa" aria-hidden="true">${aa}</p>
            <div class="bx-font__body">
              <h3 class="bx-font__name">${n}</h3>
              <p class="bx-font__role">${role}</p>
              <p class="bx-font__txt">${txt}</p>
            </div>
            <p class="bx-font__sample">${ex}</p>
            <p class="bx-font__glyphs" aria-hidden="true">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz<br>0123456789 &amp; ! ? € %</p>
          </article>`).join('\n          ');

  const app = (k, alt, cls = '') => `<figure class="bx-app${cls ? ` ${cls}` : ''}">${img(`${LCV}app/${k}.jpg`, alt, { prefix, sizes: '(min-width: 1024px) 40vw, 90vw' })}</figure>`;

  const pages = CHARTE.map((t, k) => {
    const src = `${LCV}charte/p${pad(k + 1)}.jpg`;
    return `<li class="bx-page">
              <button type="button" data-charte-open="${k}" aria-label="Ouvrir la page ${k + 1} : ${esc(t)}">
                ${img(src, '', { prefix, small: true, sizes: '220px' })}
                <span class="bx-page__n" aria-hidden="true">${pad(k + 1)}</span>
              </button>
            </li>`;
  }).join('\n            ');
  const slides = CHARTE.map((t, k) => {
    const src = `${LCV}charte/p${pad(k + 1)}.jpg`; const s = jpegSize(src);
    return `<li class="bx-slide" data-title="${esc(t)}"><img data-src="${prefix}${src}" width="${s.w}" height="${s.h}" alt="Charte graphique, page ${k + 1} sur ${CHARTE.length} : ${esc(t)}"></li>`;
  }).join('\n            ');

  return `<div class="bx" id="identite">
      <section class="bx-sec wrap" aria-labelledby="bx-logo">
        <header class="bx-sec__head">
          <p class="eyebrow"><span>Le logo</span></p>
          <h2 class="section__title" id="bx-logo">Un cœur qui<br>donne son nom</h2>
        </header>
        <div class="bx-logo">
          <div class="bx-logo__art">${logo('normal-sansfond', 'Logo principal de Lannion Cœur de Ville, version pour fonds clairs', prefix)}</div>
          <div class="bx-logo__text">
            <div><h3>Symbolique</h3><p>Le cœur est un symbole simple et universel. Il fait écho au nom <em>Cœur de Ville</em> et représente l'attachement, la proximité et le lien entre commerçants et habitants. Son rouge traduit l'énergie du centre-ville ; son contour noir renforce sa présence et sa lisibilité.</p></div>
            <div><h3>Une typographie organique</h3><p>Des lettres épaisses et arrondies, légèrement inclinées, qui évoquent le mouvement et le dynamisme du centre-ville tout en restant lisibles. L'objectif : une image accessible, chaleureuse et humaine, inspirée d'identités modernes et expressives comme celles d'Art of Emfitz ou de Studio Undo.</p></div>
            <div><h3>Choix graphiques</h3><p>La composition horizontale s'adapte à tous les supports. Le contraste entre le rouge et le noir attire l'attention en restant clair, et le cœur seul permet une utilisation plus libre sans perdre la reconnaissance.</p></div>
          </div>
        </div>
        <div class="bx-build">
          <figure class="bx-build__art">${logo('normal-empile-grille-sansfond', 'Grille de construction du logo empilé : repères de marges autour du cœur et du texte', prefix)}</figure>
          <div class="bx-build__text">
            <h3>Grille de construction</h3>
            <p>Le logo empilé est posé sur une grille de repères qui fixe l'équilibre entre le cœur et le texte. Une zone de protection, équivalente à la hauteur et à la largeur du logo, est conservée tout autour, avec une marge intérieure de 3 à 5 mm pour garantir sa lisibilité.</p>
            <h3>Règles d'usage</h3>
            <ul class="bx-rules">
              <li class="is-ok">Fond uni, pour un contraste optimal</li>
              <li class="is-ok">Version adaptée à la couleur du fond</li>
              <li class="is-no">Photographie ou texture trop chargée</li>
              <li class="is-no">Rotation, déformation ou étirement</li>
              <li class="is-no">Changement de couleur</li>
            </ul>
          </div>
        </div>
      </section>

      <section class="bx-sec bx-sec--tint" aria-labelledby="bx-decli">
        <div class="wrap">
          <header class="bx-sec__head">
            <p class="eyebrow"><span>Déclinaisons</span></p>
            <h2 class="section__title" id="bx-decli">Un logo pour<br>chaque fond</h2>
            <p class="bx-sec__lead">Plusieurs versions du logo ont été conçues pour s'adapter aux situations : horizontale ou empilée, pour fonds clairs ou foncés, avec ou sans fond.</p>
          </header>
          <div class="bx-tiles">
          ${tiles}
          </div>
        </div>
      </section>

      <section class="bx-sec wrap" aria-labelledby="bx-couleurs">
        <header class="bx-sec__head">
          <p class="eyebrow"><span>Couleurs</span></p>
          <h2 class="section__title" id="bx-couleurs">Quatre couleurs,<br>pas une de plus</h2>
          <p class="bx-sec__lead">Choisies en cohérence avec le positionnement de l'association, pour une identité forte et facilement identifiable.</p>
        </header>
        <ul class="bx-palette">
          ${colors}
        </ul>
        <p class="sr" aria-live="polite" data-copy-status></p>
      </section>

      <section class="bx-sec bx-sec--tint" aria-labelledby="bx-typo">
        <div class="wrap">
          <header class="bx-sec__head">
            <p class="eyebrow"><span>Typographies</span></p>
            <h2 class="section__title" id="bx-typo">Trois voix,<br>trois rôles</h2>
            <p class="bx-sec__lead">Ces typographies appartiennent à l'identité de Lannion Cœur de Ville : elles ne sont utilisées que dans les spécimens ci-dessous.</p>
          </header>
          <div class="bx-fonts">
          ${fontsList}
          </div>
        </div>
      </section>

      <section class="bx-sec wrap" aria-labelledby="bx-univers">
        <header class="bx-sec__head">
          <p class="eyebrow"><span>Univers graphique</span></p>
          <h2 class="section__title" id="bx-univers">Au-delà<br>du logo</h2>
          <p class="bx-sec__lead">Pictogrammes, direction photographique, documents imprimés, web et réseaux sociaux : la charte décline l'identité sur l'ensemble des supports.</p>
          <p class="bx-note">Tous les visuels de cette section sont des propositions de conception issues de la charte graphique, réalisées dans le cadre du projet universitaire. Ils ne présentent pas des supports diffusés par l'association.</p>
        </header>

        <div class="bx-board bx-board--print">
          <div class="bx-board__text">
            <h3>Documents imprimés</h3>
            <p>Papier à en-tête, bulletin d'adhésion et vignette « Adhérent 2026 » : des mises en page types qui reprennent le logo, le rouge et les trois typographies.</p>
            <p class="bx-mini">Coordonnées et informations bancaires masquées.</p>
          </div>
          ${app('lettre', "Proposition de papier à en-tête : logo en haut à gauche, texte de remplissage, adresse en pied de page", 'bx-app--paper bx-app--letter')}
          ${app('bulletin', "Proposition de bulletin d'adhésion 2026 avec la liste des avantages de l'adhésion", 'bx-app--paper bx-app--bulletin')}
          ${app('vignette', 'Proposition de vignette vitrine « Adhérent 2026 » sur fond rose poudré', 'bx-app--sticker')}
        </div>

        <div class="bx-board bx-board--web">
          <div class="bx-board__text">
            <h3>Web et réseaux sociaux</h3>
            <p>Une affiche d'événement, une newsletter de renouvellement d'adhésion et une publication Instagram qui appliquent la direction artistique définie.</p>
          </div>
          ${app('braderie', "Proposition d'affiche « La grande braderie de l'hiver, les 6 et 7 février » sur une photo de maisons à colombages", 'bx-app--poster')}
          ${app('post', "Proposition de publication Instagram « Devenez adhérent ! »", 'bx-app--phone')}
          ${app('newsletter', 'Proposition de newsletter « Renouvelez dès maintenant ! »', 'bx-app--mail')}
        </div>

        <div class="bx-board bx-board--system">
          <div class="bx-board__text">
            <h3>Pictogrammes et photographie</h3>
            <p>Des icônes de 48 px issues d'une même banque (Iconify), 24 px dans les boutons. Côté photo : des images naturelles et immersives, qui jouent avec les reflets, les vitrines et les enseignes.</p>
          </div>
          ${app('pictos', "Exemples d'icônes : Instagram, Facebook, téléchargement, site web, parking, horaires, téléphone, localisation", 'bx-app--icons')}
          ${app('bouton', 'Bouton « Voir tous nos événements » avec son icône calendrier', 'bx-app--button')}
          ${app('photos', 'Page de la charte « Photographies, autorisé » : reflets dans une flaque, vitrine éclairée, prise de vue à travers la végétation', 'bx-app--photos')}
        </div>
      </section>

      <section class="bx-charte" aria-labelledby="bx-charte">
        <div class="wrap">
          <div class="bx-charte__head">
            <div>
              <p class="eyebrow eyebrow--night"><span>Charte graphique</span><span>${CHARTE.length} pages</span></p>
              <h2 class="section__title" id="bx-charte">Le document<br>complet</h2>
              <p class="bx-charte__lead">La charte réunit le logo, les couleurs, les typographies, les pictogrammes, la photographie et les modèles de supports. Les coordonnées personnelles et bancaires des exemples ont été masquées.</p>
            </div>
            <div class="bx-charte__actions">
              <button class="btn btn--light" type="button" data-charte-open="0">Consulter la charte graphique</button>
              <a class="btn btn--ghost-light" href="${prefix}${p.brand.pdf}" download>Télécharger le PDF <span class="bx-size">(${esc(p.brand.pdfSize)})</span></a>
            </div>
          </div>
          <ol class="bx-pages" tabindex="0" aria-label="Pages de la charte, défilement horizontal">
            ${pages}
          </ol>
        </div>
        <dialog class="bx-viewer" data-charte aria-label="Charte graphique de Lannion Cœur de Ville">
          <div class="bx-viewer__bar">
            <p class="bx-viewer__count" aria-live="polite"><span data-charte-n>1</span> / ${CHARTE.length}<span class="bx-viewer__title" data-charte-t>${esc(CHARTE[0])}</span></p>
            <a class="link-light" href="${prefix}${p.brand.pdf}" download>Télécharger</a>
            <button class="bx-viewer__close" type="button" data-charte-close>Fermer</button>
          </div>
          <ol class="bx-viewer__track" data-charte-track>
            ${slides}
          </ol>
          <button class="bx-viewer__nav bx-viewer__nav--prev" type="button" data-charte-prev aria-label="Page précédente">←</button>
          <button class="bx-viewer__nav bx-viewer__nav--next" type="button" data-charte-next aria-label="Page suivante">→</button>
        </dialog>
      </section>
    </div>`;
}

// ---------- Module « film » : la vidéo du projet, lue directement dans la page ----------
// YouTube : façade (miniature locale), rien n'est chargé depuis YouTube avant le clic (youtube-nocookie).
// Fichier : <video> hébergée avec le portfolio, chargée seulement au lancement (preload="none").
function film(p, prefix) {
  const f = p.film;
  const watch = `https://www.youtube.com/watch?v=${f.id}`;
  if (f.type === 'youtube') return `<div class="film" id="video" data-film>
        <div class="yt" data-yt>
          <a class="yt__facade" href="${watch}" target="_blank" rel="noopener" data-yt-play data-id="${f.id}" data-title="${esc(f.title)}">
            ${img(f.thumb, '', { prefix, lazy: false, sizes: '(min-width: 1360px) 1300px, 100vw' })}
            <span class="yt__play"><span class="yt__icon" aria-hidden="true"></span><span class="yt__label">Lire la vidéo<span class="sr"> : ${esc(f.title)} (lecteur YouTube)</span></span></span>
          </a>
        </div>
        <p class="film__meta"><span>${esc(f.caption)}</span><a class="link-light" href="${watch}" target="_blank" rel="noopener">Regarder sur YouTube <span class="sr">(nouvel onglet)</span>↗</a></p>
      </div>`;
  const s = jpegSize(f.poster) || { w: 1920, h: 1080 };
  return `<div class="film" id="video">
        <video class="film__video" controls preload="none" playsinline poster="${prefix}${f.poster}" width="${s.w}" height="${s.h}" aria-label="${esc(f.title)}">
          <source src="${prefix}${f.src}" type="video/mp4">
          <a class="link-light" href="${prefix}${f.src}">Télécharger la vidéo (MP4)</a>
        </video>
        <p class="film__meta"><span>${esc(f.caption)}</span></p>
      </div>`;
}

// ---------- Module « duo » : deux réalisations complémentaires d'un même projet ----------
function duo(p) {
  const d = p.duo;
  const items = d.items.map((it) => `<article class="duo__item">
            <p class="duo__kicker">${esc(it.kicker)}</p>
            <h3 class="duo__title">${esc(it.title)}</h3>
            <p class="duo__text">${esc(it.text)}</p>
            <p class="duo__note">${esc(it.note)}</p>
            <a class="btn${it.link.external ? '' : ' btn--ghost'}" href="${it.link.href}"${it.link.external ? ' target="_blank" rel="noopener"' : ''}>${esc(it.link.label)}${it.link.external ? ' <span class="sr">(nouvel onglet)</span>↗' : ' ↑'}</a>
          </article>`).join('\n          ');
  return `<section class="duo wrap" aria-labelledby="duo-t">
      <header class="bx-sec__head">
        <p class="eyebrow"><span>${esc(d.eyebrow)}</span></p>
        <h2 class="section__title" id="duo-t">${d.title}</h2>
        <p class="bx-sec__lead">${esc(d.lead)}</p>
      </header>
      <div class="duo__grid">
          ${items}
      </div>
    </section>`;
}

// ---------- Projet associé (les deux volets Lannion Cœur de Ville) ----------
function related(p, prefix) {
  const q = projects.find((x) => x.slug === p.related.slug);
  if (!q) throw new Error(`Projet associé introuvable : ${p.related.slug}`);
  return `<section class="related wrap" aria-label="Projet associé">
      <a class="related__card" href="${q.slug}.html">
        <span class="related__media">${img(q.featureImg || still(q.hero), '', { prefix, small: true, sizes: '(min-width: 860px) 40vw, 100vw' })}</span>
        <span class="related__body">
          <span class="eyebrow"><span>Projet associé</span><span>${esc(catText(q))}</span></span>
          <span class="related__text">${esc(p.related.text)}</span>
          <span class="related__title">${esc(q.title)}${q.titleSub ? ` — ${esc(q.titleSub)}` : ''} →</span>
        </span>
      </a>
    </section>`;
}

// ---------- Étude de cas UX/UI : maquettes regroupées par parcours, visionneuse zoomable ----------
const UXD = 'img/projets/lcv-web/';
function uxStudy(p, prefix) {
  const u = p.ux;
  const all = u.groups.flatMap((g) => g.pages);
  const idx = (slug) => all.findIndex((x) => x.slug === slug);
  const shot = (pg, cls = '') => {
    const h = Math.round(pg.h * 800 / pg.w);
    return `<button class="ux-shot${cls}" type="button" data-charte-open="${idx(pg.slug)}" aria-label="Agrandir la maquette : ${esc(pg.title)}" style="--len:${(h / 560).toFixed(2)}">
              <span class="ux-shot__bar" aria-hidden="true"></span>
              <img src="${prefix}${UXD}${pg.slug}-800.webp" width="800" height="${h}" alt="Maquette ${esc(pg.title)} de Lannion Cœur de Ville" loading="lazy" decoding="async">
              <span class="ux-shot__zoom" aria-hidden="true">Agrandir</span>
            </button>`;
  };
  const card = (pg) => `<li class="ux-card${pg.features ? ' ux-card--wide' : ''}">
            ${shot(pg)}
            <div class="ux-card__body">
              <h3 class="ux-card__title">${esc(pg.title)}</h3>
              <p>${esc(pg.text)}</p>
              ${pg.features ? `<ul class="ux-feat">${pg.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
            </div>
          </li>`;
  const groups = u.groups.map((g, k) => `<section class="bx-sec${k % 2 ? ' bx-sec--tint' : ''}" aria-labelledby="ux-${g.id}">
        <div class="wrap">
          <header class="bx-sec__head">
            <p class="eyebrow"><span>${esc(g.eyebrow)}</span><span>${g.pages.length} maquette${g.pages.length > 1 ? 's' : ''}</span></p>
            <h2 class="section__title" id="ux-${g.id}">${g.title}</h2>
            <p class="bx-sec__lead">${esc(g.lead)}</p>
          </header>
          <ul class="ux-cards ux-cards--${g.pages.length}">
          ${g.pages.map(card).join('\n          ')}
          </ul>
        </div>
      </section>`).join('\n      ');
  const strip = all.map((pg, k) => `<li class="bx-page">
              <button type="button" data-charte-open="${k}" aria-label="Ouvrir la maquette ${k + 1} : ${esc(pg.title)}">
                <img src="${prefix}${UXD}${pg.slug}-apercu.webp" width="800" height="560" alt="" loading="lazy" decoding="async">
                <span class="bx-page__n">${pad(k + 1)} · ${esc(pg.title)}</span>
              </button>
            </li>`).join('\n            ');
  const slides = all.map((pg, k) => `<li class="bx-slide" data-title="${esc(pg.title)}"><img data-src="${prefix}${UXD}${pg.slug}-1440.webp" data-full="${prefix}${UXD}${pg.slug}.webp" width="1440" height="${Math.round(pg.h * 1440 / pg.w)}" alt="Maquette complète ${k + 1} sur ${all.length} : ${esc(pg.title)}"></li>`).join('\n            ');

  return `<div class="bx ux" id="conception">
      <section class="bx-sec wrap" aria-labelledby="ux-objectifs">
        <div class="ux-intro">
          <div>
            <p class="eyebrow"><span>Objectifs</span></p>
            <h2 class="section__title" id="ux-objectifs">Ce que le site<br>devait permettre</h2>
          </div>
          <ul class="ux-goals">${u.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
        </div>
        <div class="ux-status" role="note">
          <p class="ux-status__label"><span class="ux-status__dot" aria-hidden="true"></span>En cours de développement</p>
          <p>${esc(u.status)}</p>
        </div>
        <ul class="ux-skills" aria-label="Compétences mobilisées">${u.skills.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </section>

      <section class="bx-sec bx-sec--tint" aria-labelledby="ux-da">
        <div class="wrap">
          <header class="bx-sec__head">
            <p class="eyebrow"><span>Direction artistique</span></p>
            <h2 class="section__title" id="ux-da">De la charte<br>à l'écran</h2>
            <p class="bx-sec__lead">La nouvelle identité de Lannion Cœur de Ville est déclinée dans l'interface : mêmes couleurs, mêmes typographies, et des composants pensés pour le web.</p>
          </header>
          <div class="ux-da">
            <ul class="ux-da__swatches" aria-label="Couleurs de la charte utilisées dans l'interface">
              <li style="--c:#E73B3B">Rouge <span>#E73B3B</span></li><li style="--c:#FBD8D4">Rose poudré <span>#FBD8D4</span></li><li style="--c:#000">Noir <span>#000000</span></li><li style="--c:#fff">Blanc <span>#FFFFFF</span></li>
            </ul>
            <dl class="ux-da__list">
              ${u.da.map((d) => `<div><dt>${esc(d.t)}</dt><dd>${esc(d.x)}</dd></div>`).join('\n              ')}
            </dl>
          </div>
        </div>
      </section>

      ${groups}

      <section class="bx-charte" aria-labelledby="ux-galerie">
        <div class="wrap">
          <div class="bx-charte__head">
            <div>
              <p class="eyebrow eyebrow--night"><span>Galerie complète</span><span>${all.length} maquettes</span></p>
              <h2 class="section__title" id="ux-galerie">Toutes<br>les pages</h2>
              <p class="bx-charte__lead">Chaque maquette s'ouvre en entier : faites défiler la page, zoomez pour lire les détails et passez d'une interface à l'autre. Les coordonnées de l'association ont été masquées.</p>
            </div>
            <div class="bx-charte__actions">
              <button class="btn btn--light" type="button" data-charte-open="0">Consulter les ${all.length} maquettes</button>
            </div>
          </div>
          <ol class="bx-pages ux-pages" tabindex="0" aria-label="Les ${all.length} maquettes, défilement horizontal">
            ${strip}
          </ol>
        </div>
        <dialog class="bx-viewer bx-viewer--tall" data-charte aria-label="Maquettes du site Lannion Cœur de Ville">
          <div class="bx-viewer__bar">
            <p class="bx-viewer__count" aria-live="polite"><span data-charte-n>1</span> / ${all.length}<span class="bx-viewer__title" data-charte-t>${esc(all[0].title)}</span></p>
            <button class="bx-viewer__zoom" type="button" data-charte-zoom aria-pressed="false">Zoom</button>
            <button class="bx-viewer__close" type="button" data-charte-close>Fermer</button>
          </div>
          <ol class="bx-viewer__track" data-charte-track>
            ${slides}
          </ol>
          <button class="bx-viewer__nav bx-viewer__nav--prev" type="button" data-charte-prev aria-label="Maquette précédente">←</button>
          <button class="bx-viewer__nav bx-viewer__nav--next" type="button" data-charte-next aria-label="Maquette suivante">→</button>
        </dialog>
      </section>
    </div>`;
}

// ---------- Page projet ----------
function projectPage(p, i) {
  const prefix = '../';
  const n = projects.length;
  const prev = projects[(i - 1 + n) % n];
  const next = projects[(i + 1) % n];
  const cats = catText(p);
  const heroStill = still(p.hero);
  const description = `${p.title}${p.titleSub ? ` — ${p.titleSub}` : ''} — ${p.summary} Projet ${cats.toLowerCase()} de Lucas Le Calvez, étudiant BUT MMI à Lannion.`;

  const specs = p.specs.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('\n          ');
  const chapters = p.chapters.map((c, k) => `<article class="story__item">
          <p class="story__num">${pad(k + 1)}</p>
          <h2 class="story__title">${esc(c.title.replace(/^(Le|La|L')\s?/, (m) => m))}</h2>
          <p>${c.text}</p>
        </article>`).join('\n        ');
  const gallery = p.gallery.map((m) => `<figure class="gallery__item">
          ${media(m, `${p.title} — ${m.caption || 'vue de travail'}`, prefix, { label: p.title })}
          ${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}
        </figure>`).join('\n        ');
  const stats = p.stats.length ? `<section class="facts wrap" aria-label="En chiffres">
      <dl class="facts__list">
        ${p.stats.map((s) => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('\n        ')}
      </dl>
    </section>` : '';
  const navItem = (q, dir) => `<a class="pnav__item" href="${q.slug}.html">
        ${img(still(q.hero), '', { prefix, small: true, sizes: '50vw' })}
        <span class="pnav__label">${dir}</span>
        <span class="pnav__title">${esc(q.title)}</span>
      </a>`;

  return `<!doctype html>
<html lang="fr">
<head>
  ${head({ title: `${p.title}${p.titleSub ? ` — ${p.titleSub}` : ''} | Lucas Le Calvez`, description, prefix, image: heroStill, extraFonts: p.brand?.fonts })}
</head>
<body class="is-project">
  <!-- Page générée par tools/build.mjs depuis content/projects.json : modifier le JSON puis relancer le script. -->
  ${header(prefix, 'projets')}
  <main id="contenu">
    <section class="p-head wrap" id="top">
      <p class="eyebrow"><a href="../index.html#projets">← Tous les projets</a><span>Projet ${pad(i + 1)} / ${pad(n)}</span><span>${esc(cats)}</span><span>${esc(p.year)}</span></p>
      <h1 class="p-title" data-enter>${esc(p.title)}${p.titleSub ? `<span class="p-title__sub"> — ${esc(p.titleSub)}</span>` : ''}</h1>
      <div class="p-intro">
        <p class="p-tag">${esc(p.tag)}</p>
        ${p.punchline ? `<p class="p-punch">${p.punchline}</p>` : ''}
        ${p.award ? `<p class="award"><span>Prix</span>${esc(p.award)}</p>` : ''}
      </div>
    </section>

    ${p.brand ? brandStage(prefix) : `<section class="viewer" aria-label="${p.episodes ? 'Vidéos montées' : p.feed ? 'Publications Instagram' : p.film ? 'Vidéo du projet' : 'Visuel principal'}">
      <div class="wrap">
        ${p.episodes ? episodes(p, prefix) : p.feed ? feed(p, prefix) : p.film ? film(p, prefix) : media(p.hero, p.title, prefix, { lazy: false, label: p.title, sizes: '(min-width: 1360px) 1300px, 100vw' })}
      </div>
    </section>`}

    <section class="specs wrap" aria-label="Fiche technique">
      <dl class="specs__list">
          ${specs}
      </dl>
    </section>

    <section class="story wrap" aria-label="Le projet en ${p.chapters.length} temps">
      <div class="story__grid">
        ${chapters}
      </div>
    </section>
${p.gallery.length ? `
    <section class="gallery" aria-label="Images du projet">
      <div class="wrap gallery__grid">
        ${gallery}
      </div>
    </section>
` : ''}
    ${p.duo ? duo(p) : ''}
    ${p.brand ? brandStudy(p, prefix) : ''}
    ${p.ux ? uxStudy(p, prefix) : ''}
    ${stats}
    ${p.related ? related(p, prefix) : ''}

    <nav class="pnav" aria-label="Autres projets">
      ${navItem(prev, '← Précédent')}
      ${navItem(next, 'Suivant →')}
    </nav>
  </main>
  ${footer(prefix)}
  <script src="../js/script.js?v=${JS_V}" defer></script>
</body>
</html>
`;
}

// ---------- Liste de l'accueil ----------
function indexRows() {
  return projects.map((p, i) => {
    const cats = catText(p);
    const s = still(p.hero);
    return `<li class="index__row" data-cats="${p.cats.join(' ')}">
            <a href="projects/${p.slug}.html" data-preview="${thumb(s).startsWith('videos/') ? s : thumb(s)}">
              <span class="index__num">${pad(i + 1)}</span>
              ${img(s, '', { small: true, cls: 'index__thumb', sizes: '160px' })}
              <span class="index__title">${esc(p.title)}${p.award ? ' <span class="index__award">Prix</span>' : ''}</span>
              <span class="index__tag">${esc(p.tag)}</span>
              <span class="index__cat">${esc(cats)}</span>
              <span class="index__year">${esc(p.year)}</span>
            </a>
          </li>`;
  }).join('\n          ');
}

function featured() {
  const pick = ['paysage-cotier', 'roze-communications', 'lannion-coeur-de-ville-identite'].map((s) => projects.find((p) => p.slug === s));
  return pick.map((p, k) => `<a class="feature${k === 0 ? ' feature--lead' : ''}" href="projects/${p.slug}.html">
            <span class="feature__media">${img(p.featureImg || still(p.hero), p.title, { sizes: k === 0 ? '(min-width: 1024px) 58vw, 100vw' : '(min-width: 1024px) 38vw, 100vw', small: k !== 0 })}</span>
            <span class="feature__meta"><span class="feature__title">${esc(p.title)}${p.titleSub ? ` — ${esc(p.titleSub)}` : ''}</span><span class="feature__tag">${esc(catText(p))} · ${esc(p.year)}</span></span>
          </a>`).join('\n          ');
}

function counts() {
  const c = { all: projects.length };
  for (const p of projects) for (const k of p.cats) c[k] = (c[k] || 0) + 1;
  return c;
}

function inject(html, name, content) {
  const re = new RegExp(`(<!-- build:${name} -->)[\\s\\S]*?(<!-- /build:${name} -->)`);
  if (!re.test(html)) throw new Error(`Marqueur build:${name} introuvable dans index.html`);
  return html.replace(re, `$1\n          ${content}\n          $2`);
}

projects.forEach((p, i) => writeFileSync(join(ROOT, 'projects', `${p.slug}.html`), projectPage(p, i)));

let index = readFileSync(join(ROOT, 'index.html'), 'utf8');
index = inject(index, 'featured', featured());
index = inject(index, 'projects', indexRows());
const c = counts();
index = index.replace(/(data-filter="(\w+)"[^>]*>[^<]*<sup>)\d+(<\/sup>)/g, (_, a, k, b) => `${a}${c[k] ?? 0}${b}`);
index = inject(index, 'header', header('', ''));
index = inject(index, 'footer', footer(''));
index = index.replace(/css\/style\.css(\?v=\w+)?"/, `css/style.css?v=${CSS_V}"`).replace(/js\/script\.js(\?v=\w+)?"/, `js/script.js?v=${JS_V}"`).replace(/js\/intro\.js(\?v=\w+)?"/, `js/intro.js?v=${INTRO_V}"`);
writeFileSync(join(ROOT, 'index.html'), index);
console.log(`${projects.length} pages projet générées, accueil mis à jour.`);
