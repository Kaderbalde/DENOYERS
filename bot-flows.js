/* =========================================================
   DENOYERS · DIALOGUES DE L'ASSISTANT — à modifier librement
   Chaque « noeud » est un message du robot avec des boutons.
   Règles :
   - texte : le message. Mots magiques remplacés automatiquement :
       {prix:cim-sol-325}  prix actuel du produit (identifiant du produit)
       {liste:ciment}      liste des produits d'une catégorie avec leurs prix
                           (catégories : ciment, fer, peinture, tuyauterie, toiture, outillage)
       {liste:peinture:vernis|huile}  même chose, mais seulement les produits dont le nom contient
                           l'un de ces mots (séparés par |, sans tenir compte des accents)
       {tel} {adresse} {whatsapp}  coordonnées du fichier config.js
   - boutons : { label: 'Texte du bouton', to: 'nom_du_noeud' }
               { label: '...', wa: 'Message prérempli pour WhatsApp' }
               { label: '...', page: 'catalogue' }   ouvre une page du site
               { label: '...', url: 'https://...' }    ouvre un lien externe ({facebook} = page Facebook de config.js)
   - mots : si le client écrit l'un de ces mots, le robot va au noeud indiqué.
   - ia : true  = si le robot ne comprend pas, il demande à l'IA (api/chat.js).
   ========================================================= */
window.BOT_FLOWS = {
  ia: false,
  depart: 'accueil',
  repli: "Je n'ai pas bien compris. Choisissez un sujet ci-dessous ou écrivez-nous sur WhatsApp, l'équipe vous répond.",
  repliBoutons: [
    { label: 'Voir le menu', to: 'accueil' },
    { label: 'Écrire sur WhatsApp', wa: 'Bonjour DENOYERS, j\'ai une question.' }
  ],

  noeuds: {
    accueil: {
      texte: "Bonjour et bienvenue chez DENOYERS ! Que puis-je faire pour vous ?",
      boutons: [
        { label: 'Prix des produits', to: 'prix' },
        { label: 'Livraison', to: 'livraison' },
        { label: 'Passer une commande', to: 'commande' },
        { label: 'Gros achats et revendeurs', to: 'pro' },
        { label: 'Nos magasins', to: 'magasins' },
        { label: 'Adresse et contact', to: 'contact' }
      ]
    },

    prix: {
      texte: "Les prix affichés sont ceux de Télimélé ; pour les autres villes, ils sont donnés sur demande.\nDe quel produit voulez-vous le prix ? Vous pouvez aussi écrire son nom (par exemple « ciment 32.5 »).",
      boutons: [
        { label: 'Ciment', to: 'p_ciment' },
        { label: 'Fer à béton', to: 'p_fer' },
        { label: 'Peinture', to: 'p_peinture' },
        { label: 'Tuyauterie', to: 'p_tuyauterie' },
        { label: 'Tôles et toiture', to: 'p_toiture' },
        { label: 'Outillage', to: 'p_outillage' }
      ]
    },
    p_ciment:     { texte: "Nos ciments :\n{liste:ciment}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autres produits', to: 'prix' }] },
    p_fer:        { texte: "Fer à béton :\n{liste:fer}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autres produits', to: 'prix' }] },
    p_peinture: {
      texte: "Peinture : quel type de produit cherchez-vous ?",
      boutons: [
        { label: 'Peinture à huile et vernis', to: 'p_huile' },
        { label: 'Mastiques', to: 'p_mastique' },
        { label: 'Fom et peinture lavable', to: 'p_fom' },
        { label: 'Colorants, diluant, ocre', to: 'p_colorant' },
        { label: 'Autres produits', to: 'prix' }
      ]
    },
    p_huile:    { texte: "Peinture à huile et vernis :\n{liste:peinture:huile|vernis}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autre type de peinture', to: 'p_peinture' }] },
    p_mastique: { texte: "Mastiques :\n{liste:peinture:mastique}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autre type de peinture', to: 'p_peinture' }] },
    p_fom:      { texte: "Fom intérieur et peinture lavable :\n{liste:peinture:fom|lavable}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autre type de peinture', to: 'p_peinture' }] },
    p_colorant: { texte: "Colorants, diluant et ocre :\n{liste:peinture:colorant|diluant|ocre}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autre type de peinture', to: 'p_peinture' }] },
    p_tuyauterie: { texte: "Tuyauterie :\n{liste:tuyauterie}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autres produits', to: 'prix' }] },
    p_toiture:    { texte: "Tôles et toiture :\n{liste:toiture}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autres produits', to: 'prix' }] },
    p_outillage:  { texte: "Outillage :\n{liste:outillage}", boutons: [{ label: 'Commander', to: 'commande' }, { label: 'Autres produits', to: 'prix' }] },

    livraison: {
      texte: "Nous livrons sur votre chantier. Vous choisissez la date de livraison au moment de la commande et vous payez à la livraison. Les frais de livraison sont à la charge du client et dépendent de votre zone : l'équipe vous les confirme avant l'envoi.",
      boutons: [
        { label: 'Passer une commande', to: 'commande' },
        { label: 'Demander les frais de livraison', wa: 'Bonjour DENOYERS, quels sont les frais et le délai de livraison pour ma zone : ' },
        { label: 'Retour au menu', to: 'accueil' }
      ]
    },

    magasins: {
      texte: "DENOYERS est présent à Télimélé avec deux magasins :\n• Leywendou, après le pont de l'abattoir : ciment, tôles, brouettes, peinture.\n• Barkéré.\nPassez nous voir, ou commandez en ligne.",
      boutons: [
        { label: 'Écrire sur WhatsApp', wa: 'Bonjour DENOYERS, j\'ai une question sur vos magasins.' },
        { label: 'Passer une commande', to: 'commande' },
        { label: 'Retour au menu', to: 'accueil' }
      ]
    },

    commande: {
      texte: "Pour commander : ajoutez vos produits au panier sur le site, choisissez votre zone et la date de livraison, puis validez. Vous pouvez aussi nous envoyer votre liste sur WhatsApp.",
      boutons: [
        { label: 'Voir le catalogue', page: 'catalogue' },
        { label: 'Envoyer ma liste sur WhatsApp', wa: 'Bonjour DENOYERS, je souhaite commander : ' },
        { label: 'Retour au menu', to: 'accueil' }
      ]
    },

    pro: {
      texte: "Vous êtes revendeur, boutique en dépôt-vente ou fournisseur ? Des prix de gros existent sur certains produits à partir d'une quantité minimale (indiquée sur la fiche du produit). Pour un gros besoin, parlez directement à l'équipe.",
      boutons: [
        { label: 'Espace pro', page: 'pro' },
        { label: 'Parler à l\'équipe', wa: 'Bonjour DENOYERS, je suis intéressé par un achat en gros / un partenariat.' },
        { label: 'Retour au menu', to: 'accueil' }
      ]
    },

    contact: {
      texte: "Adresse : {adresse}\nTéléphone : {tel}\nVous pouvez aussi nous écrire sur WhatsApp.",
      boutons: [
        { label: 'Écrire sur WhatsApp', wa: 'Bonjour DENOYERS, j\'ai une question.' },
        { label: 'Notre page Facebook', url: '{facebook}' },
        { label: 'Retour au menu', to: 'accueil' }
      ]
    },

    merci: { texte: "Avec plaisir ! N'hésitez pas si vous avez d'autres questions.", boutons: [{ label: 'Retour au menu', to: 'accueil' }] },
    stock: {
      texte: "Le stock change chaque jour. Dites-nous le produit et la quantité sur WhatsApp : l'équipe confirme tout de suite la disponibilité.",
      boutons: [{ label: 'Vérifier le stock', wa: 'Bonjour DENOYERS, avez-vous en stock : ' }, { label: 'Retour au menu', to: 'accueil' }]
    }
  },

  /* Mots que le client peut écrire → noeud. Écrivez-les sans accents, en minuscules. */
  mots: [
    { si: ['bonjour', 'salut', 'bonsoir', 'hello', 'salam'], to: 'accueil' },
    { si: ['merci'], to: 'merci' },
    { si: ['ciment'], to: 'p_ciment' },
    { si: ['fer ', 'fer a beton', 'beton'], to: 'p_fer' },
    { si: ['vernis', 'huile'], to: 'p_huile' },
    { si: ['mastique', 'enduit'], to: 'p_mastique' },
    { si: ['fom', 'lavable'], to: 'p_fom' },
    { si: ['colorant', 'diluant', 'ocre', 'pigment'], to: 'p_colorant' },
    { si: ['peinture'], to: 'p_peinture' },
    { si: ['tuyau', 'plomberie', 'topaz', 'robinet'], to: 'p_tuyauterie' },
    { si: ['tole', 'toiture'], to: 'p_toiture' },
    { si: ['outil', 'marteau', 'pelle'], to: 'p_outillage' },
    { si: ['livr', 'transport'], to: 'livraison' },
    { si: ['command', 'acheter', 'panier'], to: 'commande' },
    { si: ['gros', 'revend', 'depot-vente', 'depot vente', 'fournisseur', 'partenaire'], to: 'pro' },
    { si: ['magasin', 'boutique', 'telimele', 'barkere', 'leywendou'], to: 'magasins' },
    { si: ['adresse', 'ou etes', 'localisation', 'telephone', 'numero', 'contact', 'horaire', 'ouvert'], to: 'contact' },
    { si: ['stock', 'disponible', 'dispo'], to: 'stock' },
    { si: ['prix', 'combien', 'tarif', 'cout'], to: 'prix' }
  ]
};
