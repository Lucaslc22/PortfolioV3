# Photos du portfolio

Chaque photo a un **emplacement fixe** dans le site. Pour la remplacer après le shooting,
il suffit d'enregistrer la nouvelle photo **sous le même nom de fichier** : aucun HTML à modifier.

| Fichier | Où | Format livré | Statut |
|---|---|---|---|
| `hero-portrait.png` | Accueil : silhouette détourée entre le nom et le showreel | PNG transparent, ~1500 px de haut, rogné au ras de la silhouette | **Provisoire (image IA)** |
| `parcours-action.jpg` | « Parcours et expériences » : photo en activité | JPEG vertical 3:4, 1500 × 2000 px | **Provisoire (image IA)** |

## Statut actuel (choix de Lucas)

Les visuels IA restent volontairement en place comme **solution provisoire** pour la mise en page et la
direction artistique, en attendant un shooting plus propre et plus à jour. Le portrait actuel de Lucas
n'est pas utilisé comme image principale. L'étiquette « Image provisoire » reste affichée sur les deux images.

## Avant toute publication

Les deux fichiers ci-dessus sont des **images de référence générées par IA** : la personne
représentée n'est pas Lucas. Elles ne doivent pas être publiées. Tant qu'elles sont en place,
le site affiche une étiquette « Image provisoire » (attribut `data-placeholder` dans `index.html`).

## Après le shooting

1. Détourer la photo en pied, l'exporter en PNG transparent et l'enregistrer en `hero-portrait.png`.
2. Exporter la photo en activité en JPEG 3:4 et l'enregistrer en `parcours-action.jpg`.
3. Dans `index.html`, retirer les deux attributs `data-placeholder="Image provisoire"` et mettre à jour
   `width`/`height` de la balise `<img>` du hero avec les dimensions du nouveau PNG.
4. Retirer les deux lignes `img/photos/...` du fichier `.gitignore` : les images IA n'y sont jamais versionnées,
   les vraies photos doivent l'être.
5. Lancer `node tools/build.mjs`, puis vérifier l'accueil à 1440, 768 et 375 px.

---

# Brief du shooting

Deux photos sont utilisées par le design. Pour chacune, faire **3 à 5 variantes** (pose, regard,
expression) afin de choisir sur le site lui-même. Shooter en RAW.

## Photo 1 — Portrait éditorial détouré (accueil)

| | |
|---|---|
| **Emplacement** | Accueil, au centre de la composition : « LUCAS » passe derrière toi, « LE CALVEZ » passe devant ton buste (ordinateur) ou devant tes jambes (mobile). Ta silhouette chevauche légèrement le bord gauche du showreel. |
| **Cadrage** | En pied : de la tête aux chaussures, sans rien couper. Garder environ 5 % de marge au-dessus des cheveux et sous les pieds (on rognera après détourage). |
| **Orientation / ratio** | Verticale. Prise en 2:3. Après détourage, la silhouette doit rester **étroite** (environ 1 de large pour 3,3 de haut). |
| **Posture** | Debout, de trois-quarts face, poids sur une jambe, mains dans les poches ou une main qui tient la veste. **Bras près du corps** : la silhouette passe entre le nom et le showreel, les bras écartés la rendraient trop large. Regard caméra, sourire léger et naturel. Rien d'extravagant. |
| **Tenue** | Simple et soignée, comme la référence (sur-chemise ou veste + t-shirt uni + pantalon droit + baskets claires). Pas de logo ni de texte sur le haut : le nom passe devant. Éviter le bleu de la charte (#3F639A), qui se confondrait avec le nom, et les rayures fines (effet de moiré à l'écran). |
| **Arrière-plan** | Fond uni clair (papier gris clair ou blanc cassé), **bien distinct** des vêtements et des cheveux, sans ombre portée marquée : le détourage sera net, surtout sur les boucles. |
| **Lumière** | Douce et maîtrisée : une grande source (softbox ou fenêtre) à 45°, un réflecteur de l'autre côté, et si possible une petite lumière dans le dos pour détacher les cheveux du fond. **Le visage doit être bien exposé** : c'est ce qui rendait le portrait actuel trop sombre. |
| **Position dans le cadre** | Sujet centré, appareil à hauteur de poitrine (pour éviter les déformations), objectif 50 à 85 mm, f/5.6 à f/8 pour que tout soit net de la tête aux pieds. |
| **Espace pour le texte** | Pas besoin d'espace vide : la photo est détourée. Laisser le **buste dégagé** (pas d'objet tenu devant), car « LE CALVEZ » passe devant. |
| **Détourage** | **Oui** : PNG transparent, rogné au ras de la silhouette avec une petite marge, environ 1500 px de haut. |

## Photo 2 — En activité (« Parcours et expériences »)

| | |
|---|---|
| **Emplacement** | Section « Parcours et expériences », colonne de gauche, à côté de ton parcours. Elle montre ce que tu fais, alors que le portrait de l'accueil montre qui tu es. |
| **Cadrage** | Plan taille ou plan poitrine, avec l'outil dans le cadre : caméra sur trépied (comme la référence), ou épaule-caméra en tournage. |
| **Orientation / ratio** | Verticale, 3:4, livrée en 1500 × 2000 px. |
| **Action** | Une vraie action : régler la caméra, cadrer, vérifier le moniteur. Le regard va vers l'outil, pas vers l'objectif. Esprit reportage et coulisses. |
| **Arrière-plan** | Un vrai lieu de travail (plateau de l'IUT, salle de tournage), plutôt sombre et peu chargé. Des projecteurs flous en arrière-plan sont un plus. |
| **Lumière** | Ambiance plateau : une source principale latérale chaude, des contrastes présents mais un visage lisible. |
| **Position dans le cadre** | Tête dans le tiers supérieur, sujet au centre ou légèrement à gauche, caméra dans la moitié droite. Le site centre l'image autour de 60 % de la largeur et 35 % de la hauteur. |
| **Espace pour le texte** | Aucun : aucun texte n'est posé sur cette photo. |
| **Détourage** | Non. |

## Variantes utiles (facultatives)

Si le temps le permet, les mêmes conditions en activité, pour remplacer la photo du Parcours plus tard ou pour
tes réseaux : au montage (écran de montage visible), en train de maquetter (Figma ou papier) et en
modélisation 3D (Blender à l'écran). Même format : vertical 3:4.
