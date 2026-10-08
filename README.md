# Room

Une petite chambre en pixel art à la place d'un Linktree. Chaque objet de la pièce
ouvre quelque chose : la platine joue ta musique, les cadres montrent tes photos,
l'ordinateur liste tes projets, le téléphone donne tes réseaux.

- Room publique : `https://<domaine>/<pseudo>`, image de partage générée (Open Graph)
- Éditeur par glisser-déposer, aperçu en direct
- Comptes email + mot de passe
- Abonnement **Room+** (Stripe) : thèmes et objets animés premium, pas de badge, statistiques
- Page admin : offrir Room+ jusqu'à une date, générer un lien de réinitialisation de mot de passe
- Interface en anglais et en français

Stack : Next.js 16 (App Router, TypeScript), PostgreSQL + Drizzle, sharp, Stripe.
Tout tourne sur un seul serveur avec Docker. Choix détaillés dans [DECISIONS.md](DECISIONS.md),
direction visuelle dans [DESIGN.md](DESIGN.md).

---

## Lancer en local

Prérequis : Node.js 22+, npm, Docker.

```bash
npm install
cp .env.example .env
```

Dans `.env`, pour le développement :

```
APP_URL=http://localhost:3100
DATABASE_URL=postgres://room:room@127.0.0.1:55440/room
SESSION_SECRET=n-importe-quoi-de-long
UPLOAD_DIR=./data/uploads
ADMIN_EMAILS=toi@example.com
SEED_PASSWORD=un-mot-de-passe-de-dev
```

Puis :

```bash
docker compose -f docker-compose.dev.yml up -d   # Postgres de dev sur 127.0.0.1:55440
npm run db:migrate                                # crée les tables
npm run db:seed                                   # compte de démo @mila (optionnel)
npx next dev -p 3100
```

Ouvre <http://localhost:3100>. La room de démo est sur `/demo`, l'éditeur sur `/edit`
après inscription. Le compte `ADMIN_EMAILS` voit le lien **Admin** dans l'en-tête.

Sans clés Stripe, tout fonctionne sauf le paiement (les boutons sont désactivés).

### Tests

```bash
npm test          # Postgres en mémoire (PGlite), aucune dépendance
npm run test:pg   # même suite sur le Postgres de dev (base room_test, vidée à chaque run)
```

Pour `test:pg`, crée la base une fois :
`docker exec room-db-1 psql -U room -c "create database room_test"`.

Ce qui est couvert : unicité du pseudo (casse, concurrence, noms réservés), droits
d'édition (propriétaire, autre utilisateur, anonyme, admin), validation des rooms
(liens `javascript:`, photos d'un autre compte, limites), verrouillage premium, webhooks
Stripe (création, renouvellement, échec de paiement, annulation, doublons, événements
dans le désordre, signature), attribution manuelle de Room+, uploads (vrai type,
taille, quota), rate limiting.

### Outils de dev

```bash
npx tsx scripts/preview.ts lofi-night out.png 4   # rend la room d'exemple en PNG
npx tsx scripts/showcase.ts ./out                 # tous les thèmes avec les objets premium
npx tsx scripts/demo-assets.ts                    # régénère les photos de la room de démo
```

---

## Déploiement sur ton serveur

### 1. Préparer

Sur le serveur (Docker + Docker Compose installés) :

```bash
git clone <ce dépôt> room && cd room
cp .env.example .env
nano .env        # APP_URL, POSTGRES_PASSWORD, SESSION_SECRET, ADMIN_EMAILS, Stripe…
```

Génère les secrets avec `openssl rand -hex 32`.

### 2. Le réseau partagé avec Nginx Proxy Manager

L'app et Nginx Proxy Manager (NPM) doivent partager un réseau Docker pour que NPM
joigne `room-app:3000` sans exposer l'app.

```bash
docker network create proxy
docker network connect proxy <nom-du-conteneur-npm>   # ex. nginx-proxy-manager-app-1
```

Si ton réseau porte un autre nom, mets `PROXY_NETWORK=<nom>` dans `.env`.

### 3. Lancer

```bash
docker compose up -d --build
docker compose logs -f app      # « database migrations applied » puis « Ready »
```

Les migrations s'appliquent automatiquement au démarrage. Les photos sont dans le
volume `room_uploads`, la base dans `room_db`.

### 4. Nginx Proxy Manager

*Hosts → Proxy Hosts → Add Proxy Host* :

| Champ | Valeur |
|---|---|
| Domain Names | `cozyroom.page` (ton domaine) |
| Scheme | `http` |
| Forward Hostname / IP | `room-app` |
| Forward Port | `3000` |
| Block Common Exploits | activé |
| Websockets Support | indifférent |

Onglet **SSL** : *Request a new SSL Certificate* (Let's Encrypt), *Force SSL*, *HTTP/2*.

Onglet **Advanced**, pour accepter les photos jusqu'à 10 Mo et transmettre l'IP réelle :

```nginx
client_max_body_size 12m;
proxy_set_header X-Forwarded-For $remote_addr;
proxy_set_header X-Real-IP $remote_addr;
```

> Le rate limiting se base sur `X-Forwarded-For`. L'app n'est publiée que sur
> `127.0.0.1` ; ne la rends jamais accessible directement depuis le réseau.

### 5. Stripe

1. *Produits* → créer « Room+ » avec deux prix récurrents : **2 € / mois** et **20 € / an**.
   Copier les deux `price_…` dans `STRIPE_PRICE_MONTHLY` et `STRIPE_PRICE_YEARLY`.
2. *Développeurs → Clés API* → `STRIPE_SECRET_KEY`.
3. *Développeurs → Webhooks* → endpoint `https://<domaine>/api/stripe/webhook` avec les
   événements `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`,
   `invoice.payment_failed`. Copier le secret de signature dans `STRIPE_WEBHOOK_SECRET`.
4. *Paramètres → Billing → Customer portal* : activer l'annulation et la mise à jour
   de la carte (le bouton « Gérer l'abonnement » y mène).
5. **Codes promo** (mois offerts) : *Produits → Coupons* → créer un coupon (ex. 100 %
   pendant 3 mois) puis un code promo. Le champ code promo apparaît sur la page de
   paiement.

Après modification de `.env` : `docker compose up -d` (recrée le conteneur).

Pour tester en local : `stripe listen --forward-to localhost:3100/api/stripe/webhook`
(Stripe CLI) et les clés `sk_test_…`.

### 6. Offrir Room+ sans Stripe

Connecte-toi avec un email listé dans `ADMIN_EMAILS` → **Admin** → choisis une date →
*Give Room+*. Room+ s'arrête tout seul à cette date. *Revoke gift* l'annule.

Mot de passe oublié (il n'y a pas d'envoi d'email) : dans Admin, *Reset link* génère
un lien valable 48 h à envoyer à la personne.

### 7. Sauvegardes

```bash
./scripts/backup.sh      # → backups/db_<date>.dump + backups/uploads_<date>.tar.gz (14 derniers gardés)
```

Cron quotidien conseillé : `30 3 * * * cd /chemin/vers/room && ./scripts/backup.sh`.
Copie ensuite `backups/` ailleurs que sur le serveur.

Restaurer :

```bash
docker compose exec -T db pg_restore -U room -d room --clean < backups/db_<date>.dump
docker run --rm -v room_uploads:/data -v "$PWD/backups":/in alpine tar xzf /in/uploads_<date>.tar.gz -C /data
```

### Mettre à jour

```bash
git pull && docker compose up -d --build
```

---

## Ajouter un objet ou un thème

- **Objet** : créer sa définition dans `src/lib/room/objects/` (fonction `draw` qui dessine
  dans un `PixelCanvas`, variantes, catégorie, calque) puis l'ajouter à
  `src/lib/room/registry.ts`. La catégorie décide du formulaire dans l'éditeur et du panneau
  public (`music`, `photos`, `projects`, `links`, `about`, `social`, `decor`).
- **Thème** : ajouter une entrée dans `src/lib/room/themes.ts` (palette remappée, météo,
  papier peint). Tous les objets suivent automatiquement.
- Mettre `premium: true` sur un objet, une variante ou un thème le réserve à Room+.

## Structure

```
src/lib/pixel/        moteur pixel art (canevas → chemins SVG), palette, police pixel
src/lib/room/         scène, décor, objets, thèmes, schémas de contenu
src/lib/services/     comptes, rooms, facturation, uploads, visites (testés)
src/app/              pages et routes (App Router)
src/components/       room (vue publique), éditeur, compte, admin
drizzle/              migrations SQL
tests/                Vitest
```
