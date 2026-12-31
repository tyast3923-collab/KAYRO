# Boutique Isotherme — Boutique e-commerce mono-produit

Boutique en ligne professionnelle dédiée à la vente d'un seul produit : **la bouteille isotherme**,
pensée pour les clients du **Burkina Faso**.

- **Frontend** : Next.js 16 (App Router) + React 19 + Tailwind CSS 4
- **Backend** : Routes API Next.js
- **Base de données** : PostgreSQL + Prisma ORM
- **Authentification admin** : JWT signé (jose) en cookie httpOnly, mots de passe bcrypt
- **Paiement** : à la livraison uniquement (aucun paiement en ligne)

Un seul lien à partager sur WhatsApp, Facebook, TikTok et Instagram : le client découvre le produit,
commande en moins de 2 minutes, et l'administrateur reçoit la commande dans son tableau de bord.

---

## 1. Sommaire

| Page | URL | Rôle |
| --- | --- | --- |
| Vitrine commerciale | `/` | Page de vente (produit, galerie, avantages, FAQ, témoignages si renseignés) |
| Formulaire de commande | `/commander` | Commande complète + récapitulatif en direct |
| Confirmation de commande | `/commande/[numero]` | Numéro unique, récapitulatif, remerciement |
| Connexion admin | `/admin/login` | Accès protégé par e-mail + mot de passe |
| Tableau de bord | `/admin` | Statistiques, commandes, notifications, export CSV |
| Gestion produit | `/admin/produit` | Prix, description, photos, couleurs, stock, disponibilité |
| Paramètres | `/admin/parametres` | Identité, contact WhatsApp, frais de livraison, témoignages, mot de passe |

---

## 2. Prérequis

- **Node.js 20 ou plus récent** — https://nodejs.org (version LTS conseillée)
- **PostgreSQL 14 ou plus récent** — base locale ou hébergée (Neon, Supabase, etc.)
- Un navigateur moderne (l'interface est optimisée mobile avant tout)

---

## 3. Installation locale

```bash
# 1) Récupérer le code puis installer les dépendances
npm install                # exécute aussi `prisma generate`

# 2) Configurer l'environnement
cp .env.example .env
# → renseigner DATABASE_URL, SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, NEXT_PUBLIC_APP_URL
# (générer le secret : node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))")

# 3) Créer les tables en base
npm run db:push            # développement (sans fichiers de migration)
# ou : npm run db:migrate:dev

# 4) Créer l'administrateur + le produit initial
npm run db:seed

# 5) Démarrer
npm run dev                # http://localhost:3000
```

Connectez-vous sur `/admin` avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` du fichier `.env`.
**Changez ce mot de passe dès la première connexion** (Paramètres → Mot de passe).

### Scripts disponibles

| Commande | Usage |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` + `npm start` | Build et exécution en production |
| `npm run lint` | Vérification ESLint |
| `npm run db:push` | Synchronise le schéma avec la base |
| `npm run db:migrate:dev` | Crée une migration (développement) |
| `npm run db:migrate` | Applique les migrations (production) |
| `npm run db:seed` | Crée/met à jour l'admin + le produit initial |
| `npm run db:studio` | Prisma Studio (exploration visuelle de la base) |

---

## 4. Configuration (.env)

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `DATABASE_URL` | oui | Connexion PostgreSQL : `postgresql://user:pass@host:5432/base?schema=public` |
| `SESSION_SECRET` | oui | Secret de signature des sessions admin (≥ 32 caractères aléatoires) |
| `ADMIN_EMAIL` | oui | E-mail de l'administrateur initial (utilisé par le seed) |
| `ADMIN_PASSWORD` | oui | Mot de passe initial (haché en bcrypt avant stockage) |
| `ADMIN_NAME` | non | Nom affiché de l'administrateur |
| `NEXT_PUBLIC_APP_URL` | oui en prod | URL publique (SEO, Open Graph, robots, sitemap) |

> ⚠ **Ne versionnez jamais le fichier `.env`** (il est exclu par `.gitignore`).
> Le fichier `.env.example` documente chaque variable.

---

## 5. Premier démarrage côté marchand

1. Connectez-vous sur `/admin`.
2. **Paramètres → Mot de passe** : remplacez le mot de passe initial.
3. **Produit** :
   - ajustez le **prix** (FCFA) ;
   - remplacez les photos SVG par défaut par vos vraies photos (URL) ;
   - ajustez les couleurs et le **stock** ;
   - écrivez votre description commerciale.
4. **Paramètres** :
   - nom de boutique et accroche ;
   - **numéro WhatsApp** (format 226XXXXXXXXXX, vide = bouton masqué) ;
   - frais de livraison par ville + frais par défaut, quantité maximale ;
   - témoignages **uniquement réels et vérifiés** (section masquée sinon).
5. Toutes les modifications apparaissent **immédiatement** sur la boutique.

---

## 6. Déploiement

### Option recommandée : Vercel (frontend + API) + Postgres hébergé

1. **Base de données** — créez une base gratuite sur [Neon](https://neon.tech) ou
   [Supabase](https://supabase.com) et récupérez la chaîne de connexion.
2. **Dépôt Git** — poussez le projet sur GitHub.
3. **Vercel** — https://vercel.com :
   - *Add New → Project* → importez le dépôt ;
   - *Environment Variables* : ajoutez `DATABASE_URL`, `SESSION_SECRET`,
     `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, `NEXT_PUBLIC_APP_URL`
     (valeur : l'URL que Vercel attribue, ex. `https://votre-projet.vercel.app`) ;
   - déployez (le build exécute `prisma generate` automatiquement).
4. **Initialisation de la base en production** — depuis votre machine :
   ```bash
   DATABASE_URL="postgresql://…votre-base-neon…" npm run db:migrate   # crée les tables
   DATABASE_URL="postgresql://…votre-base-neon…" npm run db:seed       # admin + produit
   ```
   *(Prisma CLI lit `DATABASE_URL` de l'environnement ; vous pouvez aussi copier `.env` temporairement.)*
5. Rendez-vous sur `https://votre-projet.vercel.app/admin` et changez le mot de passe initial.

Autres hébergeurs compatibles (VPS, Railway, Render…) : tout environnement Node.js capable
d'exécuter `next start` avec accès à votre PostgreSQL convient.

> Les adresses e-mail et mots de passe ne servent qu'à la connexion administrateur :
> le client n'a jamais de compte à créer.

---

## 7. Sécurité mise en œuvre

- **Mots de passe** hachés bcrypt (jamais en clair, jamais renvoyés par l'API).
- **Sessions admin** : JWT signés HS256 (jose), cookie `httpOnly`, `sameSite=lax`,
  `secure` en production, expiration 7 jours.
- **Routes `/admin` protégées** côté serveur (redirection) et toutes les routes API
  administrateur renvoient 401 sans session valide.
- **Validation double** : zod côté client *et* serveur (toute donnée entrante revalidée).
- **Anti-injections SQL** : requêtes exclusivement via Prisma (requêtes paramétrées).
- **Anti-spam commande** : champ leurre (honeypot), délai minimal de saisie,
  limitation de débit par IP et par numéro, détection des doublons (< 10 min).
- **Intégrité du stock** : décrément transactionnel, restitution en cas d'annulation/suppression.
- **Énumération impossible** : message d'erreur identique pour e-mail inconnu ou mot de passe erroné.
- **Connexion admin limitée** : 10 tentatives / 15 minutes par IP.

---

## 8. Fonctionnalités du tableau de bord

- Cartes statistiques : total, nouvelles, confirmées, en préparation, en livraison, livrées,
  annulées, chiffre d'affaires des commandes livrées (cliquer sur une carte filtre la liste).
- Tableau des commandes avec toutes les colonnes demandées, **recherche**, **filtres** (statut,
  dates), **tri** (numéro, date, ville, total, statut) et **pagination**.
- Par commande : détail complet, changement de statut (confirmer / préparer / livrer /
  annuler), note interne, suppression avec double confirmation, **appel direct** du client
  (tel:) et **bouton WhatsApp** (wa.me) pré-rempli.
- **Notifications** : son optionnel, badge visuel, actualisation automatique toutes les 15 s —
  activables/désactivables (préférences conservées par navigateur).
- **Export CSV** (compatible Excel FR : séparateur `;`, UTF-8 BOM) respectant les filtres actifs.

---

## 9. Structure du projet

```
boutique-isotherme/
├── app/
│   ├── page.tsx                      # Vitrine commerciale
│   ├── commander/page.tsx            # Formulaire de commande
│   ├── commande/[numero]/page.tsx    # Confirmation de commande
│   ├── admin/login/page.tsx          # Connexion administrateur
│   ├── admin/(dashboard)/            # Zone protégée (layout + pages)
│   │   ├── page.tsx                  #   Tableau de bord
│   │   ├── produit/page.tsx          #   Gestion produit
│   │   └── parametres/page.tsx       #   Paramètres boutique
│   ├── api/
│   │   ├── config/route.ts           #   Configuration publique
│   │   ├── orders/route.ts           #   Création de commande (POST)
│   │   └── admin/                    #   API protégée : login, logout, me,
│   │                                 #   orders, orders/[id], stats,
│   │                                 #   product, settings, password, export
│   ├── layout.tsx                    # Polices + métadonnées SEO/Open Graph
│   ├── globals.css                   # Design system (palette, boutons, champs)
│   ├── robots.ts / sitemap.ts        # SEO
│   └── icon.svg                      # Favicon
├── components/
│   ├── storefront/                   # Header, ProductPanel, Faq, Footer, CommanderForm
│   ├── admin/                        # AdminShell, DashboardClient, OrderDetailModal,
│   │                                 # ProductForm, SettingsForm, api
│   ├── icons.tsx                     # Jeu d'icônes SVG interne
│   └── Reveal.tsx                    # Animation d'apparition
├── lib/                              # db, auth, settings, validation, format, rate-limit,
│                                     # adminQuery, apiAuth, colorDot, types
├── prisma/
│   ├── schema.prisma                 # Modèles : Administrator, Product, ProductVariant,
│   │                                 # Order, OrderItem, Setting
│   ├── migrations/                   # Migrations SQL versionnées
│   └── seed.cjs                      # Admin + produit initiaux
├── scripts/
│   ├── generate-images.mjs          # Images produit par défaut (SVG)
│   └── generate-og.mjs               # Bannière Open Graph (PNG)
├── public/img/ + public/og.png       # Visuels
└── .env.example                     # Modèle de configuration documenté
```

---

## 10. Tests réalisés avant livraison

- Parcours client complet en navigateur réel (clic, formulaire, confirmation).
- Création de commande via l'API publique (statut 201, stock décrémenté).
- Cycle de vie complet des statuts + restitution du stock à l'annulation.
- Connexion admin (bons/mauvais identifiants), changement de mot de passe, session expirée → 401.
- Validation des entrées (nom court, mauvais téléphone, couleur inconnue, quantité excessive,
  case non cochée, honeypot rempli, soumission instantanée) → refus propres.
- Anti-doublon (même téléphone + adresse < 10 min) → 409 avec redirection vers la commande d'origine.
- Limitation de débit par IP et par téléphone → 429.
- Export CSV conforme (BOM UTF-8, `;`, toutes les colonnes, filtres respectés).
- Persistance des données après arrêt/relance du serveur.
- Build de production, ESLint sans erreur, aucune erreur de console navigateur.

---

## 11. Points d'attention

- Les **photos par défaut sont des visuels vectoriels élégants** : remplacez-les par de vraies
  photos du produit (URL) depuis l'administration — c'est ce qui vend le plus.
- Les **frais de livraison par ville sont indicatifs** : ajustez-les dans Paramètres.
- Les **témoignages** ne s'affichent que si vous en saisissez (réels et vérifiés uniquement) :
  aucune fausse preuve sociale n'est incluse.
- Aucune caractéristique technique invérifiable n'est affichée : les textes restent génériques
  (conservation de température, usage quotidien, transport) — complétez avec vos spécifications
  exactes si vous les avez.
#   K A Y R O  
 