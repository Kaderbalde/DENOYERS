/* Publie sur la page Facebook un brouillon validé par l'administrateur (appelé depuis vendeur.html). */
const M = require('./_moteur');
const GRAPH = () => 'https://graph.facebook.com' + (process.env.FB_GRAPH_VERSION ? '/' + process.env.FB_GRAPH_VERSION : '');

async function utilisateur(jeton) {
  const r = await fetch(M.SB() + '/auth/v1/user', { headers: { apikey: String(process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_KEY || '').trim(), Authorization: 'Bearer ' + jeton } });
  if (!r.ok) return null; const u = await r.json(); return u && u.id ? u : null;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' });
  const jeton = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!jeton) return res.status(401).json({ erreur: 'Connexion requise' });
  if (!process.env.FB_PAGE_TOKEN || !process.env.FB_PAGE_ID) return res.status(503).json({ erreur: 'Facebook n\'est pas encore configuré' });
  try {
    const u = await utilisateur(jeton); if (!u) return res.status(401).json({ erreur: 'Session invalide' });
    const adm = await M.sb('profils?select=id&id=eq.' + u.id + '&role=eq.admin&actif=eq.true');
    if (!adm || !adm.length) return res.status(403).json({ erreur: 'Réservé à l\'administrateur' });
    let corps = req.body; if (typeof corps === 'string') { try { corps = JSON.parse(corps); } catch (e) { corps = {}; } }
    const id = Number(corps && corps.id); if (!id) return res.status(400).json({ erreur: 'Publication inconnue' });
    const l = await M.sb('publications?select=*&id=eq.' + id);
    const pub = l && l[0]; if (!pub) return res.status(404).json({ erreur: 'Publication introuvable' });
    if (!['brouillon', 'erreur'].includes(pub.statut)) return res.status(409).json({ erreur: 'Déjà traitée' });

    if (pub.type === 'video') return res.status(400).json({ erreur: 'Les idées de vidéo ne se publient pas ici' });
    const avecImage = !!pub.image_url;
    // Programmation au meilleur moment (au moins 11 minutes dans le futur, au plus 6 mois)
    const quand = corps.programmer && pub.planifie_pour ? Math.floor(new Date(pub.planifie_pour).getTime() / 1000) : 0;
    const prog = quand && quand > Date.now() / 1000 + 660 ? quand : 0;
    const r = await fetch(GRAPH() + '/' + process.env.FB_PAGE_ID + (avecImage ? '/photos' : '/feed') + '?access_token=' + encodeURIComponent(process.env.FB_PAGE_TOKEN), {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.assign(avecImage ? { url: pub.image_url, caption: pub.texte } : { message: pub.texte }, prog ? { published: false, scheduled_publish_time: prog } : {}))
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = String((d.error && d.error.message) || r.status).slice(0, 300);
      await M.sb('publications?id=eq.' + id, { method: 'PATCH', body: JSON.stringify({ statut: 'erreur', erreur: msg }) });
      return res.status(502).json({ erreur: 'Facebook a refusé : ' + msg });
    }
    await M.sb('publications?id=eq.' + id, { method: 'PATCH', body: JSON.stringify({ statut: 'publiee', fb_post_id: d.post_id || d.id || null, publiee_le: prog ? new Date(prog * 1000).toISOString() : new Date().toISOString(), valide_par: u.id, erreur: null }) });
    return res.status(200).json({ ok: true, id: d.post_id || d.id, programmee: !!prog });
  } catch (e) { console.error(e); return res.status(500).json({ erreur: 'Erreur du serveur' }); }
};
