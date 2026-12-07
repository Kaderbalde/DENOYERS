/* Modèles de publications automatiques (brouillons). À modifier librement : le texte reste à valider avant d'être publié. */
const SITE = 'https://denoyers.vercel.app/';
const NOMS = { ciment: 'Ciment', fer: 'Fer à béton', peinture: 'Peinture', tuyauterie: 'Tuyauterie', toiture: 'Tôles et toiture', outillage: 'Outillage' };
const GNF = n => Number(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ') + ' GNF';
const TAGS = '#DENOYERS #Conakry #Guinée #Construction #Matériaux';

function prixDuJour(prods) {
  const p = prods.find(x => x.id === 'cim-sol-325' && x.prix) || prods.find(x => x.categorie === 'ciment' && x.prix);
  if (!p) return null;
  return { type: 'prix_du_jour', texte: `📢 Prix du jour chez DENOYERS\n\n${p.nom} : ${GNF(p.prix)} / ${p.unite || 'unité'}\n\n🚚 Livraison sur chantier à Conakry et dans tout le pays, avec choix de la date.\n👉 Commandez en ligne : ${SITE}\n\n${TAGS}` };
}

function produitsDeLaSemaine(prods, semaine) {
  const cats = Object.keys(NOMS).filter(c => prods.some(p => p.categorie === c && p.prix));
  if (!cats.length) return null;
  const c = cats[semaine % cats.length];
  const l = prods.filter(p => p.categorie === c && p.prix).slice(0, 4);
  return { type: 'produits_semaine', texte: `🧱 Cette semaine chez DENOYERS : ${NOMS[c]}\n\n${l.map(p => `• ${p.nom} : ${GNF(p.prix)} / ${p.unite || 'unité'}`).join('\n')}\n\nPrix de gros pour les grosses quantités. Écrivez-nous pour un devis.\n👉 ${SITE}\n\n${TAGS}` };
}

module.exports = { prixDuJour, produitsDeLaSemaine };
