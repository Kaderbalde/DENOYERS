# DENOYERS — Site + Espace gestion des magasins

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `index.html` | Le site public (catalogue, panier, commande WhatsApp) |
| `vendeur.html` | L'espace gestion : connexion des vendeurs et de l'administrateur |
| `config.js` | **Vos réglages** : clés Supabase, numéro WhatsApp, adresse… |
| `supabase/schema.sql` | La base de données, à installer une seule fois dans Supabase |

## Qui peut faire quoi

| | Vendeur | Administrateur (vous) |
|---|---|---|
| Voir et traiter les commandes | Son magasin uniquement | Tous les magasins |
| Enregistrer des ventes comptoir | Son magasin | Tous |
| Réception de marchandise / correction de stock | Son magasin | Tous |
| Seuils d'alerte de stock | — | Oui |
| Créer / modifier magasins, vendeurs, produits et prix | — | Oui |

Chaque mouvement de stock est enregistré (qui, quand, combien) et ne peut pas être effacé.
Les prix des commandes passées sur le site sont recalculés par la base : un client ne peut pas les modifier.

---

## Installation (environ 20 minutes, une seule fois)

### 1. Créer la base de données (gratuit)
1. Allez sur **supabase.com** → *Start your project* → créez un compte.
2. *New project* : nom `denoyers`, choisissez un mot de passe de base de données (gardez-le), région **West EU (Paris)** ou la plus proche.
3. Attendez 1 à 2 minutes que le projet soit prêt.

### 2. Installer les tables
1. Menu de gauche : **SQL Editor** → *New query*.
2. Ouvrez `supabase/schema.sql`, copiez **tout** le contenu, collez-le, cliquez **Run**.
3. Le message *Success* doit s'afficher.

### 3. Régler la connexion
1. **Authentication → Sign In / Providers → Email** : désactivez **Confirm email**, enregistrez.
   (Sinon chaque vendeur devra d'abord cliquer sur un lien reçu par e-mail.)
2. **Authentication → URL Configuration** : dans *Site URL*, mettez l'adresse de votre site
   (ex. `https://denoyers.vercel.app/vendeur.html`). Sert au lien « Mot de passe oublié ».

### 4. Créer votre compte administrateur
1. **Authentication → Users → Add user → Create new user** : votre e-mail + un mot de passe, cochez *Auto Confirm User*.
2. **SQL Editor → New query**, collez en remplaçant l'e-mail, puis **Run** :
   ```sql
   insert into public.profils (id, nom, email, role)
   select id, 'Balde', email, 'admin' from auth.users where email = 'VOTRE_EMAIL@exemple.com';
   ```

### 5. Relier le site à la base
1. **Project Settings → API** (ou *Data API*) : copiez **Project URL** et la clé **anon public**.
2. Ouvrez `config.js` et collez-les dans `supabaseUrl` et `supabaseAnonKey`.
3. Complétez aussi le numéro WhatsApp, le téléphone, l'adresse et RCCM/NIF.

> La clé *anon public* peut être visible sur le site, c'est prévu : la sécurité est assurée par les règles de la base.
> **Ne mettez jamais la clé `service_role`** dans `config.js`.

### 6. Mettre en ligne
Sur **Vercel** : *Add New → Project*, déposez le dossier contenant `index.html`, `vendeur.html` et `config.js`, puis *Deploy*.
Le site est à l'adresse donnée par Vercel ; l'espace gestion à la même adresse suivie de `/vendeur.html`
(lien « Espace gestion » en bas du site).

---

## Premiers pas dans l'espace gestion

1. Connectez-vous sur `/vendeur.html` avec votre compte administrateur.
2. **Magasins → + Nouveau magasin** : créez chaque magasin avec son numéro WhatsApp
   (les commandes du site choisies pour ce magasin y seront envoyées).
3. **Vendeurs → + Créer un vendeur** : nom, e-mail, magasin. Un mot de passe provisoire est proposé :
   transmettez-le au vendeur avec l'e-mail. Il pourra le changer avec « Mot de passe oublié ».
4. Choisissez un magasin en haut de l'écran, puis **Stock → + Réception de marchandise** pour saisir le stock de départ.
5. **Produits & prix** : modifiez les prix ; ils s'affichent immédiatement sur le site.

Pour retirer l'accès d'un vendeur : **Vendeurs → Modifier → décocher « Accès actif »**. Son historique est conservé.

## Fonctionnement d'une commande du site
1. Le client remplit son panier, choisit éventuellement un magasin et valide.
2. La commande est enregistrée (numéro attribué) et le client l'envoie sur le WhatsApp du magasin.
3. Le vendeur la voit dans **Commandes**, la **confirme**, puis la marque **livrée** : le stock baisse automatiquement.
4. Une commande sans magasin choisi apparaît chez l'administrateur, qui l'attribue à un magasin.
