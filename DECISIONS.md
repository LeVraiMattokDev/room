# Décisions techniques

Chaque entrée : le choix, pourquoi, et ce qu'on abandonne.

## Produit (décidé avec Mattok)

- **Domaine** : `room.mattok.ch` (en ligne), `room.pincloud.ch` redirige en 301 vers lui (NPM). Le domaine n'apparaît que via `APP_URL`, donc changer de
  domaine = changer une variable.
- **Prix Room+** : 2 €/mois ou 20 €/an (2 mois offerts). Les montants affichés viennent de
  `DISPLAY_PRICE_*`, les vrais prix sont dans Stripe.
- **Pas d'email** : ni lien magique, ni email de réinitialisation. Un mot de passe oublié se
  règle par un lien de réinitialisation à usage unique (48 h) généré depuis l'admin et
  envoyé à la main. Brancher un SMTP plus tard ne demandera qu'un module d'envoi.
- **Langues** : anglais et français. Langue choisie par cookie, sinon `Accept-Language`.
  Pas de préfixe de langue dans l'URL, pour garder `domaine/pseudo` court. Le contenu des
  rooms reste dans la langue de son auteur.

## Pixel art

- **Les sprites sont des données, pas des fichiers.** Chaque objet dessine dans un
  `PixelCanvas` (grille de couleurs), converti en chemins SVG : un `<path>` par couleur,
  segments horizontaux fusionnés, identiques fusionnés verticalement. 1 unité SVG = 1 pixel,
  coordonnées entières, `shape-rendering="crispEdges"`. Une room fait environ 3 000 éléments
  SVG, pas 50 000 `<rect>`.
- **Scène de 320 × 180 pixels** (16:9), agrandie à l'écran. Les mises à l'échelle non entières
  (mobile) restent nettes grâce à `crispEdges`.
- **Palette en tokens** (`src/lib/pixel/palette.ts`). Les objets ne référencent jamais un hex
  directement, ce qui permet aux thèmes de tout remapper (neige, crépuscule, néon).
- **Lumière pixel** : les halos (lampe, écran, néon, bougie) sont des disques en paliers avec
  un tramage de Bayer 4×4, en `mix-blend-mode: screen`. Pas de flou ni de dégradé lisse.
- **Animations** : uniquement en CSS (pas de JS dans la boucle). Animations image par image
  par séquences `@keyframes` générées (queue du chat, vinyle, curseur), défilement en boucle
  pour la pluie et la neige, respiration en opacité pour les lumières. Tout s'arrête avec
  `prefers-reduced-motion`.
- **Parallax** : quatre plans (ville, mur, meubles, premier plan). Le client écrit seulement
  deux variables CSS (`--px`, `--py`) avec un lissage `requestAnimationFrame` qui s'arrête au
  repos. Gyroscope sur mobile (permission demandée au premier toucher sur iOS).
- **Photos dans les cadres** : à l'upload, sharp calcule une miniature de 16 × 12 pixels
  stockée en couleurs hex. Les cadres la redessinent en vrais pixels SVG, teintée vers la
  palette de nuit. L'objet reste du pixel art même avec une photo de vacances dedans.
- **Image de partage** : la même scène, rendue côté serveur en SVG puis rasterisée par sharp
  (librsvg) en 320 × 180, agrandie ×4 au plus proche voisin et recadrée à 1200 × 630.

## Rendu

- **La room publique est rendue côté serveur.** Le SVG arrive complet dans le HTML ; le seul
  JavaScript client gère le parallax, le survol et les panneaux. Les visiteurs ne chargent
  pas le code de dessin.
- **L'éditeur dessine côté client** (il doit réagir au glisser-déposer). Chaque objet est mis
  en cache par identité, donc déplacer un objet ne reconstruit que lui.
- **Accessibilité** : objets focusables au clavier (Entrée/Espace), labels `aria`, liste
  d'objets cachée pour les lecteurs d'écran, panneaux en `role="dialog"` avec piège de focus
  et Échap.

## Stack

- **Next.js 16, App Router** : demandé. Server Actions pour les formulaires (protection
  d'origine intégrée), Route Handlers pour l'upload, les visites et Stripe.
- **Drizzle plutôt que Prisma.**
  - Le schéma est en TypeScript et les migrations sont du SQL lisible dans `drizzle/`.
  - Pas de moteur binaire, donc une image Docker plus petite et un démarrage plus rapide.
  - Les requêtes ressemblent à du SQL, ce qui sert pour les upserts de statistiques et le
    rate limiting.
  - Le même code tourne sur postgres-js (prod) et PGlite (tests en mémoire).
  - En contrepartie : moins d'outils graphiques que Prisma Studio.
- **Migrations au démarrage** (`src/instrumentation.ts`) : un `docker compose up` suffit,
  pas d'étape manuelle.
- **Authentification maison** plutôt qu'Auth.js ou Lucia : email + mot de passe seulement,
  sans OAuth ni email, donc une bibliothèque n'apportait que des contraintes.
  - Mots de passe en argon2id (paramètres OWASP).
  - Sessions en base, cookie `httpOnly`/`SameSite=Lax`. Seul le sha256 du jeton est stocké.
  - Vérification à temps constant quand l'email n'existe pas, pour ne pas révéler les comptes.
  - Changer de mot de passe déconnecte les autres appareils.

## Sécurité et abus

- **Rate limiting dans Postgres** (fenêtres fixes, upsert atomique) : un seul serveur, donc
  pas besoin de Redis. Inscription 5/h/IP, connexion 20/15 min/IP et 8/15 min/email,
  upload 40/h/compte, sauvegarde 60/min, visites 60/min/IP.
- **IP client** : `X-Real-IP` posé par Nginx Proxy Manager, sinon la *dernière* entrée de
  `X-Forwarded-For` (NPM y ajoute l'adresse réelle ; les entrées précédentes viennent du
  client et peuvent être falsifiées). Le port de l'app n'est joignable que depuis le réseau
  local, jamais redirigé sur la box.
- **Uploads** : le format est détecté depuis les octets par sharp (le nom de fichier et le
  type MIME ne comptent pas). Seuls JPEG, PNG, WebP, GIF, AVIF et HEIF passent : SVG et
  autres sont refusés. 10 Mo max, 40 mégapixels max (anti « bombe de décompression »).
  Réencodage en WebP, ce qui retire les métadonnées EXIF (GPS). Quota de 20 photos en
  gratuit, 200 en Room+. Les fichiers non référencés sont supprimés après 1 h.
- **Validation serveur de la room complète** à chaque sauvegarde (schémas Zod) :
  - types et variantes connus, limites par objet ;
  - liens `http(s)` uniquement (pas de `javascript:`) ;
  - photos appartenant au propriétaire ;
  - lecteurs intégrés limités à Spotify, SoundCloud et YouTube (version `nocookie`).
- **Droits d'édition** : seul le propriétaire (ou un admin) peut modifier une room. Sans
  Room+, on peut garder les éléments premium déjà présents (masqués aux visiteurs) mais pas
  en ajouter : c'est vérifié côté serveur.
- **CSP stricte** : seules les iframes des trois lecteurs sont autorisées, et
  `frame-ancestors 'none'`. Les liens sortants sont en `rel="noopener noreferrer nofollow ugc"`.
- **Honeypot** sur l'inscription contre les robots simples.

## Stripe

- **Checkout + Customer Portal** hébergés par Stripe : aucune donnée de carte ne passe par le
  serveur. Les codes promo sont activés (`allow_promotion_codes`).
- **Webhooks idempotents** : l'id de l'événement est inscrit dans la même transaction que ses
  effets. Un renvoi ne fait rien ; un échec (500) laisse Stripe réessayer.
- **Ordre des événements** : Stripe ne garantit pas l'ordre, donc chaque abonnement garde la
  date du dernier événement appliqué et ignore les plus anciens.
- **Lien utilisateur** : `metadata.userId` sur l'abonnement plus `client_reference_id`, pour
  fonctionner même si `subscription.created` arrive avant `checkout.session.completed`.
- **Statuts** : `active`, `trialing` et `past_due` donnent Room+ (`past_due` = délai de grâce
  pendant que Stripe retente la carte, avec bandeau d'avertissement). `unpaid` et `canceled`
  le retirent.
- **Compatibilité API** : la date de fin de période est lue sur l'élément d'abonnement (API
  2025+) avec repli sur l'ancien champ.
- **Room+ offert** : une colonne `plus_until` indépendante de Stripe, posée depuis l'admin.
  Un abonnement Stripe actif reste prioritaire pour l'affichage.

## Statistiques

- Vues et visiteurs uniques par jour, et clics par type d'objet. Un visiteur unique est
  compté par un hash salé (secret + IP + user-agent + jour) gardé deux jours puis supprimé :
  pas de cookie, pas d'IP stockée. Les robots et le propriétaire ne sont pas comptés.
- Les données sont collectées pour tout le monde mais affichées seulement avec Room+.
  Quelqu'un qui passe à Room+ voit donc son historique immédiatement.

## Ce qui n'est pas fait (volontairement)

- Pas de CDN ni de cache d'image distribué : un seul serveur à la maison. Les images de
  partage sont mises en cache 10 min par les navigateurs et les robots.
- Pas d'envoi d'email (voir plus haut).
- Une seule room par compte (prévu par le schéma : `rooms.user_id` unique, facile à lever).
