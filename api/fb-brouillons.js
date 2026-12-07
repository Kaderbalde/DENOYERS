/* Chaque semaine (voir vercel.json), prépare des brouillons de publications à partir du catalogue.
   Rien n'est publié : l'administrateur valide dans l'espace gestion > Facebook. */
const M = require('./_moteur'), T = require('./_modeles');

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== 'Bearer ' + secret) return res.status(401).json({ erreur: 'Non autorisé' });
  try {
    const depuis = new Date(Date.now() - 5 * 86400000).toISOString();
    const recents = await M.sb('publications?select=id&type=in.(prix_du_jour,produits_semaine)&created_at=gte.' + depuis + '&limit=1');
    if (recents && recents.length) return res.status(200).json({ ok: true, ignore: 'brouillons récents déjà présents' });
    const prods = await M.produits();
    const semaine = Math.floor(Date.now() / (7 * 86400000));
    const lot = [T.prixDuJour(prods), T.produitsDeLaSemaine(prods, semaine)].filter(Boolean);
    if (lot.length) await M.sb('publications', { method: 'POST', body: JSON.stringify(lot) });
    return res.status(200).json({ ok: true, crees: lot.length });
  } catch (e) { console.error(e); return res.status(500).json({ erreur: 'Erreur du serveur' }); }
};
