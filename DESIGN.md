# Direction visuelle — Room

## La scène
La room elle-même porte l'identité : nuit bleu-violet, lumière ambre de lampe,
deux néons doux (rose, cyan) utilisés avec parcimonie. Palette unique en tokens
dans `src/lib/pixel/palette.ts`, les thèmes la remappent.

## L'interface autour
- **Accent unique : ambre `#f0a64b`** — c'est la lumière de la lampe, la seule
  chose chaude dans la pièce. Boutons principaux, focus, liens actifs. Rien d'autre
  n'est coloré. Pas de dégradé.
- **Fonds** : quasi-noir bleuté `#0d0b18` (page) et `#16132a` (surfaces), opaques.
- **Texte** : `#efe8f7` (principal, contraste > 14:1), `#a9a1c2` (secondaire, > 7:1).
- **Polices** : *Pixelify Sans* pour les titres et labels courts (on reste dans
  le monde pixel), *IBM Plex Sans* pour le texte courant, *IBM Plex Mono* pour les
  petites données (pseudo, URL, chiffres).
- **Forme** : angles droits partout (rayon 0). Les bordures sont « en escalier »
  (box-shadow 2px décalées) pour rappeler les pixels — une seule façon de faire une
  carte/panneau dans tout le site (`.px-panel`).
- **Espacements** : échelle stricte 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64.
- **Mouvement** : seulement dans la scène. L'interface ne s'anime pas au scroll.
  Boutons : changement de fond + décalage de 2px au `:active`, focus visible ambre.
