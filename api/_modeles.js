/* Modèles de publications automatiques (brouillons). À modifier librement : le texte reste à valider avant d'être publié. */
const SITE = 'https://denoyers.vercel.app/';
const NOMS = { ciment: 'Ciment', fer: 'Fer à béton', peinture: 'Peinture', tuyauterie: 'Tuyauterie', toiture: 'Tôles et toiture', outillage: 'Outillage' };
const GNF = n => Number(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ') + ' GNF';
const TAGS = '#DENOYERS #Guinée #Télimélé #Construction #Matériaux';
const NOTE_PRIX = 'Prix de Télimélé, autres villes sur demande.';

const CONSEILS = [
  'Stockez vos sacs de ciment au sec, sur des palettes, loin des murs : l\'humidité fait durcir le ciment avant l\'emploi.',
  'Arrosez le béton pendant les premiers jours après le coulage : il sèche mieux et devient plus solide.',
  'Avant de commander, calculez vos besoins : un devis précis évite les achats en trop et les retours de chantier.',
  'Pour la toiture, vérifiez toujours l\'épaisseur des tôles : une tôle trop fine se déforme vite avec la chaleur et la pluie.',
  'Vérifiez le diamètre du fer à béton avant de ferrailler : chaque ouvrage (poteau, semelle, dalle) demande le sien.',
  'Faites livrer à la bonne date : un chantier qui attend ses matériaux coûte plus cher que le transport.',
  'Protégez vos peintures : bien refermer les pots et les ranger à l\'abri du soleil prolonge leur durée de vie.',
  'Mélangez le ciment et le sable à sec avant d\'ajouter l\'eau : le mélange est plus régulier et le mur plus solide.'
];
const QUESTIONS = [
  'Quel est votre chantier du moment : maison, magasin, clôture, toiture ? Racontez-nous en commentaire, nous vous conseillons gratuitement.',
  'Quel matériau vous manque le plus sur votre chantier en ce moment ? Écrivez-le en commentaire, on s\'en occupe.',
  'Vous construisez à Télimélé ou dans les environs ? Dites-nous où, nous organisons la livraison sur votre chantier.'
];

const prod = (prods, id, cat) => prods.find(x => x.id === id && x.prix) || prods.find(x => x.categorie === cat && x.prix);

const A = {
  prix_du_jour: (prods) => { const p = prod(prods, 'cim-sol-325', 'ciment'); if (!p) return null;
    return `📢 Prix du jour chez DENOYERS\n\n${p.nom} : ${GNF(p.prix)} / ${p.unite || 'unité'}\n${NOTE_PRIX}\n\n🚚 Livraison sur chantier avec choix de la date. Paiement à la livraison.\n👉 Commandez en ligne : ${SITE}\n\n${TAGS}`; },
  produits_semaine: (prods, n) => { const cats = Object.keys(NOMS).filter(c => prods.some(p => p.categorie === c && p.prix)); if (!cats.length) return null;
    const c = cats[n % cats.length], l = prods.filter(p => p.categorie === c && p.prix).slice(0, 4);
    return `🧱 À la une chez DENOYERS : ${NOMS[c]}\n\n${l.map(p => `• ${p.nom} : ${GNF(p.prix)} / ${p.unite || 'unité'}`).join('\n')}\n\n${NOTE_PRIX} Prix de gros pour les grosses quantités.\n👉 Devis rapide : ${SITE}\n\n${TAGS}`; },
  conseil: (prods, n) => `💡 Conseil de chantier\n\n${CONSEILS[n % CONSEILS.length]}\n\nUne question sur votre chantier ? Écrivez-nous, l'équipe DENOYERS vous répond.\n👉 ${SITE}\n\n${TAGS}`,
  question: (prods, n) => `🗣️ On vous écoute !\n\n${QUESTIONS[n % QUESTIONS.length]}\n\n${TAGS}`,
  service: () => `🚚 Chez DENOYERS, vous n'avez plus à courir derrière vos matériaux.\n\n✔ Livraison sur votre chantier, à la date de votre choix\n✔ Paiement à la livraison\n✔ Prix de gros pour les grosses quantités\n\nCommandez en quelques clics : ${SITE}\n\n${TAGS}`,
  magasins: () => `🏗️ DENOYERS se rapproche de vous à Télimélé !\n\nDeux magasins pour vous servir : Barkéré, et Leywendou après le pont de l'abattoir. Ciment, tôles, brouettes, peinture.\n\nPassez nous voir ou commandez en ligne : ${SITE}\n\n${TAGS}`
};

/* Idées de vidéos : 3 par semaine. Texte = script prêt à tourner ou à me confier pour montage. */
const VIDEOS = [
  { t: 'Le prix du jour en 20 secondes', v: 'Le prix du jour chez DENOYERS. Ciment SOL trente-deux cinq R, à {prix}. Livraison sur votre chantier, paiement à la livraison. Commandez sur denoyers point vercel point app.', s: ['Gros plan sur un sac de ciment', 'Le prix s\'affiche en grand', 'Camion de livraison sur chantier', 'Logo + adresse du site'] },
  { t: 'Visite du magasin de Télimélé', v: 'Bienvenue chez DENOYERS à Télimélé. Ciment, tôles, brouettes, peinture : tout pour votre chantier, au même endroit. Passez nous voir, ou commandez en ligne.', s: ['Façade du magasin', 'Rayons ciment et tôles', 'Le vendeur accueille un client', 'Logo + adresse du site'] },
  { t: 'Conseil express du chantier', v: '{conseil} Un conseil de l\'équipe DENOYERS. Pour vos matériaux, commandez sur denoyers point vercel point app.', s: ['Le geste montré sur un chantier', 'Texte du conseil à l\'écran', 'Produit concerné en gros plan', 'Logo + adresse du site'] },
  { t: 'Une livraison de A à Z', v: 'Vous commandez, nous livrons. Choisissez votre date, recevez vos matériaux sur le chantier et payez à la livraison. Simple, rapide, sans perte de temps.', s: ['Commande sur téléphone', 'Chargement du camion', 'Arrivée sur le chantier', 'Client satisfait'] },
  { t: 'Quel ciment pour quel ouvrage ?', v: 'Dalle, poteau, mur, enduit : chaque ouvrage a son ciment. Dites-nous votre chantier, nous vous conseillons le bon, au bon prix.', s: ['Deux sacs de ciment côte à côte', 'Un mur, une dalle, un poteau', 'Le conseiller explique', 'Logo + adresse du site'] },
  { t: 'Question du chantier', v: 'Quel est votre chantier du moment ? Dites-le en commentaire, notre équipe vous conseille gratuitement.', s: ['Plan large d\'un chantier', 'Question à l\'écran', 'Logo + adresse du site'] }
];

function video(prods, sem, rang) {
  const m = VIDEOS[(sem * 3 + rang) % VIDEOS.length];
  const p = prod(prods, 'cim-sol-325', 'ciment');
  const voix = m.v.replace('{prix}', p ? GNF(p.prix) : 'prix sur demande').replace('{conseil}', CONSEILS[(sem + rang) % CONSEILS.length]);
  return `🎬 Idée de vidéo : ${m.t}\n\nDurée : 20 à 30 secondes, format vertical.\n\nVoix off :\n« ${voix} »\n\nScènes :\n${m.s.map((x, i) => (i + 1) + '. ' + x).join('\n')}\n\nTexte à publier avec la vidéo :\n${m.t} 👇 ${SITE}\n${TAGS}\n\nDites-moi « fais la vidéo » : je la monte avec voix et musique.`;
}

module.exports = { A, video, NOMS };
