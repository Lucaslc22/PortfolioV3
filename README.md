# Portfolio — Lucas Le Calvez (V3)

Nouvelle version de mon portfolio personnel : communication digitale, audiovisuel, graphisme et 3D.
Étudiant en 3e année de BUT MMI à Lannion.

**En ligne :** https://lucaslc22.github.io/PortfolioV3/

> Version en cours de finalisation : les photos du hero et de la section « Parcours » sont provisoires
> (portrait existant) en attendant le shooting. Voir `img/photos/README.md`.

## Technique

- Site statique HTML / CSS / JavaScript, sans framework ni dépendance à installer.
- Polices Archivo et IBM Plex Mono (Google Fonts).
- Hébergement GitHub Pages ; tous les chemins sont relatifs, le site fonctionne depuis le sous-chemin `/PortfolioV3/`.

## Structure

| Dossier | Contenu |
|---|---|
| `index.html` | Accueil (hero, projets, compétences, parcours, contact) |
| `projects/` | Pages projet, **générées** depuis `content/projects.json` |
| `content/projects.json` | Source de vérité des projets (textes, médias, catégories) |
| `tools/build.mjs` | Générateur : pages projet, liste et sélection de l'accueil, versions des fichiers CSS/JS |
| `css/`, `js/` | Styles et scripts (intro, lecteurs, filtres, aperçus, visionneuse) |
| `img/`, `videos/`, `files/` | Médias optimisés pour le web et documents téléchargeables |

## Modifier le site

```bash
# 1. Modifier content/projects.json (projets) ou index.html (autres sections)
# 2. Régénérer les pages
node tools/build.mjs
# 3. Vérifier en local
python3 -m http.server 8000
# 4. Publier
git add -A && git commit -m "…" && git push
```

GitHub Pages republie automatiquement la branche `main` en une à deux minutes.

---

© 2026 Lucas Le Calvez — tous droits réservés sur les contenus (textes, images, vidéos).
Les éléments de l'identité Lannion Cœur de Ville ont été réalisés en groupe dans le cadre d'un projet universitaire.
