/* Supprime définitivement le compte d'un vendeur (réservé à l'administrateur). L'historique de ventes est conservé. */
const M = require('./_moteur');
const CLE = () => String(process.env.SUPABASE_SERVICE_KEY || '').trim();

async function utilisateur(jeton) {
  const r = await fetch(M.SB() + '/auth/v1/user', { headers: { apikey: String(process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_KEY || '').trim(), Authorization: 'Bearer ' + jeton } });
  if (!r.ok) return null; const u = await r.json(); return u && u.id ? u : null;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erreur: 'Méthode non autorisée' });
  const jeton = String(req.headers.authorization || '').replace(/^Bearer /, '');
  if (!jeton) return res.status(401).json({ erreur: 'Connexion requise' });
  try {
    const u = await utilisateur(jeton); if (!u) return res.status(401).json({ erreur: 'Session invalide' });
    const adm = await M.sb('profils?select=id&id=eq.' + u.id + '&role=eq.admin&actif=eq.true');
    if (!adm || !adm.length) return res.status(403).json({ erreur: 'Réservé à l\'administrateur' });
    let corps = req.body; if (typeof corps === 'string') { try { corps = JSON.parse(corps); } catch (e) { corps = {}; } }
    const id = String((corps && corps.id) || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ erreur: 'Compte inconnu' });
    if (id === u.id) return res.status(400).json({ erreur: 'Vous ne pouvez pas supprimer votre propre compte' });
    const cible = await M.sb('profils?select=id,role,actif&id=eq.' + id);
    if (cible && cible[0] && cible[0].role === 'admin' && cible[0].actif) {
      const admins = await M.sb('profils?select=id&role=eq.admin&actif=eq.true');
      if (!admins || admins.length < 2) return res.status(409).json({ erreur: 'Impossible : c\'est le dernier administrateur' });
    }
    const h = { apikey: CLE() }; if (!CLE().startsWith('sb_')) h.Authorization = 'Bearer ' + CLE();
    const r = await fetch(M.SB() + '/auth/v1/admin/users/' + id, { method: 'DELETE', headers: h });
    if (!r.ok && r.status !== 404) return res.status(502).json({ erreur: 'Suppression refusée : ' + (await r.text().catch(() => r.status)).slice(0, 200) });
    await M.sb('profils?id=eq.' + id, { method: 'DELETE' }).catch(() => {});
    return res.status(200).json({ ok: true });
  } catch (e) { console.error(e); return res.status(500).json({ erreur: 'Erreur du serveur' }); }
};
