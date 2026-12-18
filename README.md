# thomasriegert.github.io

Site d'architecture de Thomas Riegert : projets, autres travaux et parcours. Construit avec Jekyll et publié par GitHub Pages à l'adresse https://thomasriegert.github.io.

## Où modifier quoi

- `_projets/` : un fichier par projet. L'en-tête (entre les `---`) contient la fiche, les images et leurs légendes ; le texte du projet vient en dessous.
  - `categorie: principal` place le projet sur la page d'accueil, `categorie: annexe` dans « Autres travaux ».
  - `ordre` fixe la position de gauche à droite.
  - `fenetre` est l'image verticale affichée sur la page d'accueil.
- `_data/cv.yml` : études, expériences et engagements de la page « À propos ».
- `assets/img/` : images des projets ; `assets/img/fenetres/` : images de la page d'accueil.
- `assets/css/style.css` : mise en page et couleurs.

Chaque modification envoyée sur la branche `main` est publiée automatiquement en une à deux minutes.
