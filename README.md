# Vélour Store

Vélour est une boutique e-commerce complète construite avec Next.js, React,
Prisma et PostgreSQL. Elle propose un catalogue, des filtres, un panier, une
liste de souhaits, des comptes clients, le suivi des commandes et une interface
d'administration.

## Fonctionnalités

- Catalogue par catégorie avec variantes, avis, promotions et recherche
- Panier pour visiteurs et comptes clients
- Authentification JWT, inscription, connexion et déconnexion
- Adresses, wishlist, historique et détail des commandes
- Paiement simulé avec validation des données de carte
- Interface d'administration pour les produits, catégories, remises, clients et commandes
- Notifications in-app et confirmations envoyées par email lorsqu'un relais est configuré

## Stack

- Next.js 14 / React 18
- TypeScript
- Tailwind CSS
- Prisma 5
- PostgreSQL
- JOSE pour la vérification des sessions dans le middleware
- bcryptjs pour le hachage des mots de passe

## Prérequis

- Node.js 20 ou supérieur
- npm
- PostgreSQL, ou une instance locale compatible

## Installation

```powershell
npm install
```

Créez un fichier `.env` à la racine du projet :

```dotenv
DATABASE_URL="postgresql://utilisateur:mot-de-passe@localhost:5432/velour"
DIRECT_URL="postgresql://utilisateur:mot-de-passe@localhost:5432/velour"
JWT_SECRET="une-cle-secrete-longue-et-aleatoire"

NOCODER_MAIL_URL=""
NOCODER_MAIL_TOKEN=""
NEXT_PUBLIC_SITE_NAME="Vélour"
```

Les variables `NOCODER_MAIL_URL` et `NOCODER_MAIL_TOKEN` sont facultatives :
sans elles, les emails transactionnels sont ignorés.

Initialisez le schéma et chargez les données de démonstration :

```powershell
npx prisma db push
npx tsx prisma/seed.ts
```

Le seed crée six catégories, trente produits, des variantes, des avis, des
codes promotionnels et des comptes de démonstration. Il est déterministe et
peut remplacer les données catalogues existantes ainsi que les commandes,
panier et wishlist ; à utiliser principalement en développement.

## Comptes de démonstration

Après l'exécution du seed :

| Rôle | Email | Mot de passe |
|---|---|---|
| Administrateur | `admin@velour.example` | `Velour2026!` |
| Client | `client@velour.example` | `Velour2026!` |

## Démarrage

Serveur de développement :

```powershell
npm run dev
```

Le serveur écoute sur `http://localhost:8000`.

Build de production :

```powershell
npm run build
npm start
```

La commande de démarrage écoute sur le port `5432`.

## Structure principale

```text
app/          Pages Next.js et routes API
components/   Composants de l'interface
lib/          Auth, Prisma, panier, catalogue, commandes et paiements
prisma/       Schéma et données de démonstration
scripts/      Utilitaires liés au serveur de prévisualisation
```

## Routes utiles

- `/` : accueil
- `/products` : catalogue
- `/cart` : panier
- `/wishlist` : liste de souhaits
- `/account` : compte client
- `/checkout` : paiement
- `/admin` : tableau de bord d'administration
- `/login` et `/register` : authentification

Les pages `/account`, `/checkout`, `/wishlist` et `/admin` sont protégées par
session côté middleware. Les routes API protégées doivent également vérifier
l'utilisateur via les helpers du projet.

## Notes

- Le paiement est simulé ; aucune transaction réelle ni aucune donnée bancaire
  complète n'est enregistrée.
- Une carte se terminant par `0000` est volontairement refusée pour tester le
  parcours d'échec.
- Le comportement de l'authentification est documenté dans [AUTH.md](./AUTH.md).
- La direction visuelle du projet est décrite dans [DESIGN.md](./DESIGN.md).
