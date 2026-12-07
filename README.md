# DENOYERS — Site + Espace gestion des magasins

## Contenu du dossier

| Fichier | Rôle |
|## Mise à jour de décembre 2026 (déjà installé ? lisez ceci)

Si votre base a été créée avec l'ancien `schema.sql`, le plus simple est d'exécuter **une fois** le fichier `supabase/mise-a-jour-decembre.sql`, qui regroupe tout. Vous pouvez aussi lancer les fichiers séparément, dans cet ordre :
1. `supabase/ajout-produits.sql` (nouveaux produits) ;
2. `supabase/fidelite-stats.sql` (fidélité, tickets, statistiques) ;
3. `supabase/ciment-sol.sql` (ciments SOL) ;
4. `supabase/marques.sql` (marques des produits) ;
5. `supabase/topaz.sql` (peintures Topaz) ;
6. `supabase/marques-tuyaux-toles.sql` (tuyauterie Topaz, tôles BF) ;
7. `supabase/usines.sql` (usines partenaires et localités) ;
8. `supabase/pro-alertes.sql` (alertes de stock, prix de gros, espace pro) ;
9. `supabase/tuyauterie-topaz.sql` (32 produits de tuyauterie Topaz) ;
10. `supabase/remise-grand-achat.sql` (remise automatique sur les gros achats) ;
11. `supabase/fin-points.sql` (désactive les points de fidélité : il ne reste que la remise gros achat) ;
12. `supabase/facebook.sql` (agent Facebook : publications à valider et questions à reprendre).

Ces scripts peuvent être relancés sans risque. Pour une nouvelle installation, `schema.sql` suffit (puis `ajout-produits.sql` pour le catalogue complet).

### Remise gros achat (seule remise en vigueur)
Les points de fidélité sont désactivés. Tout ticket dont le montant atteint **10 000 000 GNF** reçoit automatiquement **1 %** de remise, sans carte de fidélité. Elle se cumule avec la remise obtenue par les points. Seuil et pourcentage se règlent dans **Clients & fidélité → Modifier les règles**.

### Alertes de stock
Quand le stock d'un produit descend à son **seuil d'alerte** (réglable dans l'onglet Stock), une alerte orange apparaît chez l'administrateur et chez les vendeurs du magasin concerné : cloche 🔔 avec compteur en haut de l'écran, bandeau, et notification du navigateur (à autoriser au premier clic sur la cloche). À **zéro**, l'alerte passe en rouge « Rupture ». L'alerte disparaît d'elle-même quand le stock remonte au-dessus du seuil. Au comptoir, le vendeur voit le stock disponible et est averti s'il vend plus que ce qu'il reste.

### Gros et détail
Dans **Produits & prix**, chaque produit peut avoir un **prix de gros** à partir d'une **quantité minimale** (ex. 90 000 GNF dès 50 sacs). Ce prix s'applique automatiquement sur le site, dans le panier, dans le message WhatsApp et au comptoir. Le client indique s'il est particulier ou revendeur ; les commandes de revendeurs portent un badge « Revendeur ».

### Espace pro
La page **Espace pro** du site (lien en haut et en bas de page) permet de demander un compte revendeur, un dépôt-vente, ou de proposer ses produits (fournisseurs). Les demandes arrivent dans l'onglet **Demandes pro** de l'administrateur : prise en charge, acceptation ou refus, note interne, contact WhatsApp.

### Marques et usines partenaires
Chaque produit peut avoir une **marque** (ex. SOL), rattachée à une **usine** avec sa localité (SOL : Bawa, Topaz : Matoto, BF : Kagbelen). Pour une nouvelle usine : **Produits & prix → Marques & usines → + Nouvelle marque**, puis créez ses produits en choisissant cette marque. Les usines s'affichent sur la page d'accueil (« Nos usines partenaires ») et sur chaque produit. Dès qu'un rayon contient au moins deux marques, le site affiche un filtre par marque, et le tableau de bord montre les ventes par marque.

### Programme fidélité
- Le client est reconnu par son **numéro de téléphone**, saisi par le vendeur au comptoir ou donné lors d'une commande sur le site.
- Règles par défaut : **1 point par tranche de 10 000 GNF**, et **5 % de remise dès 100 points**. L'administrateur les change dans **Clients & fidélité → Modifier les règles**.
- Comptoir : les points sont crédités immédiatement. Commande du site : ils le sont quand la commande passe à « Livrée », et retirés si elle est rouverte.
- Au moment de la remise, les points utilisés sont déduits du solde. Tout est tracé dans l'historique du client.

### Tableau de bord
Choisissez la période (aujourd'hui, 7 jours, 30 jours, ce mois, mois dernier, année) pour voir : le chiffre d'affaires (comptoir + commandes livrées), l'évolution jour par jour, le meilleur vendeur et le classement, les produits les plus vendus, le CA par magasin, les modes de paiement, les meilleurs clients, la valeur du stock et les alertes. Le bouton **Exporter** télécharge toutes les ventes de la période dans un fichier qui s'ouvre avec Excel.

---|---|
| `index.html` | Le site public (catalogue, panier, commande WhatsApp) |
| `vendeur.html` | L'espace gestion : connexion des vendeurs et de l'administrateur |
| `config.js` | **Vos réglages** : clés Supabase, numéro WhatsApp, adresse… |
| `supabase/schema.sql` | La base de données complète, pour une nouvelle installation |
| `supabase/ajout-produits.sql` | Ajout des produits Topaz, pigments, tôles et brouette (déc. 2026) |
| `supabase/fidelite-stats.sql` | Mise à jour : fidélité clients, tickets de caisse et statistiques (déc. 2026) |
| `supabase/ciment-sol.sql` | Ciments de marque SOL : 42.5R, 32.5R et CPA 42.5 (déc. 2026) |
| `supabase/topaz.sql` | Peintures de l'usine Topaz (correction du nom « Topec ») |
| `supabase/marques-bf-topaz.sql` | Marques : tuyauterie Topaz ; tôles, chapeaux, couvre-bandeau, brouette et pigments BF |
| `supabase/marques-tuyaux-toles.sql` | Tuyauterie Topaz ; tôles, chapeaux, couvre-bandeau, brouette et pigments BF |
| `supabase/usines.sql` | Fiches des usines partenaires et leur localité (SOL : Bawa, Topaz : Matoto, BF : Kagbelen) |
| `supabase/marques.sql` | Marque / usine de chaque produit, filtre par marque et ventes par marque (déc. 2026) |

## Qui peut faire quoi

| | Vendeur | Administrateur (vous) |
|---|---|---|
| Voir et traiter les commandes | Son magasin uniquement | Tous les magasins |
| Enregistrer des ventes comptoir | Son magasin | Tous |
| Réception de marchandise / correction de stock | Son magasin | Tous |
| Seuils d'alerte de stock | — | Oui |
| Stock global de tous les magasins (avec valeur et export Excel) | — | Oui |
| Tableau de bord : chiffre d'affaires, produits les plus vendus | Son magasin | Tous, avec classement des vendeurs |
| Consulter les clients et leurs points | Oui | Oui |
| Appliquer une remise fidélité au comptoir | Oui (si le client a assez de points) | Oui |
| Ajuster les points, changer les règles de fidélité | — | Oui |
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


## Agent Facebook

Fonctions serveur dans `api/` (`fb-webhook.js`, `fb-brouillons.js`, `fb-publier.js`, `_moteur.js`, `_modeles.js`) et `vercel.json` (tâche du lundi). Les réponses utilisent `bot-flows.js`. Variables Vercel : `FB_VERIFY_TOKEN`, `FB_APP_SECRET`, `FB_PAGE_TOKEN`, `FB_PAGE_ID`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_KEY`, `CRON_SECRET`, `DENOYERS_WHATSAPP`, `DENOYERS_TEL`, `DENOYERS_ADRESSE`. Les publications se valident dans l'espace gestion > Facebook.
