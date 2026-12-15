/* Chaque matin (voir vercel.json), prépare : 1 publication + (lun, mer, ven) 1 idée de vidéo.
   Chaque proposition vient avec le meilleur moment de publication et la veille marché du jour.
   Rien n'est publié sans validation : l'administrateur valide dans l'espace gestion > Facebook. */
const M = require('./_moteur'), T = require('./_modeles');
const GRAPH = () => 'https://graph.facebook.com' + (process.env.FB_GRAPH_VERSION ? '/' + process.env.FB_GRAPH_VERSION : '');
const ORDRE = ['prix_du_jour', 'conseil', 'service', 'produits_semaine', 'question', 'magasins', 'conseil', 'produits_semaine'];

/* Heures (UTC = heure de Guinée) où vos fans sont le plus connectés. Source : Facebook si disponible, sinon créneaux habituels. */
async function creneaux() {
  const defaut = { h: [12, 19], source: 'créneaux habituels (midi et soir)' };
  try {
    if (!process.env.FB_PAGE_TOKEN || !process.env.FB_PAGE_ID) return defaut;
    const r = await fetch(GRAPH() + '/' + process.env.FB_PAGE_ID + '/insights?metric=page_fans_online&period=day&access_token=' + encodeURIComponent(process.env.FB_PAGE_TOKEN));
    const d = await r.json(); const vals = d && d.data && d.data[0] && d.data[0].values;
    const v = vals && vals[vals.length - 1] && vals[vals.length - 1].value; if (!v) return defaut;
    // Facebook donne les heures en heure du Pacifique : conversion en UTC
    const dec = /PDT/.test(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', timeZoneName: 'short' }).format(new Date())) ? 7 : 8;
    const l = Object.keys(v).map(h => ({ h: (Number(h) + dec) % 24, n: v[h] })).filter(x => x.h >= 6 && x.h <= 22).sort((a, b) => b.n - a.n);
    if (!l.length) return defaut;
    const h1 = l[0].h, h2 = (l.find(x => Math.abs(x.h - h1) >= 4) || { h: h1 < 15 ? 19 : 12 }).h;
    return { h: [h1, h2].sort((a, b) => a - b), source: 'heures où vos fans sont le plus connectés (statistiques de la page)' };
  } catch (e) { return defaut; }
}

/* Veille marché : titres récents sur le ciment et la construction en Guinée (Google Actualités, sans clé). */
async function veille() {
  const req = ['prix ciment Guinée', 'construction BTP Guinée', 'matériaux de construction Afrique de l\'Ouest'];
  const vus = new Set(), sortie = [];
  for (const q of req) {
    try {
      const r = await fetch('https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:14d') + '&hl=fr&gl=GN&ceid=GN:fr');
      const x = await r.text();
      for (const it of (x.match(/<item>[\s\S]*?<\/item>/g) || []).slice(0, 3)) {
        const t = ((it.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, '\'').replace(/&quot;/g, '"').trim();
        if (t && !vus.has(t)) { vus.add(t); sortie.push('• ' + t); }
      }
    } catch (e) {}
  }
  return sortie.slice(0, 5).join('\n') || null;
}

/* Si une clé Anthropic est enregistrée (ANTHROPIC_API_KEY), le texte est reformulé pour susciter l'intérêt. Sinon : modèle d'origine. */
async function reformuler(texte, tendance) {
  const cle = process.env.ANTHROPIC_API_KEY; if (!cle) return texte;
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': cle, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'claude-haiku-5-5', max_tokens: 600, messages: [{ role: 'user', content: 'Tu écris pour la page Facebook de DENOYERS, vendeur de matériaux de construction en Guinée. Réécris cette publication en français simple, chaleureuse, avec une accroche qui donne envie de lire et de commenter. Garde EXACTEMENT les prix, noms de produits, lieux et le lien. N\'invente aucun fait, aucune promotion. Maximum 900 caractères. Réponds uniquement par le texte.\n\nActualité du marché (contexte, à ne citer que si pertinent) :\n' + (tendance || 'aucune') + '\n\nPublication :\n' + texte }] }) });
    const d = await r.json(); const t = d && d.content && d.content[0] && d.content[0].text;
    return t && t.includes('denoyers.vercel.app') ? t.trim() : texte;
  } catch (e) { return texte; }
}

module.exports = async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== 'Bearer ' + secret) return res.status(401).json({ erreur: 'Non autorisé' });
  try {
    const now = new Date(), debut = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const deja = await M.sb('publications?select=id&type=neq.libre&created_at=gte.' + debut.toISOString() + '&limit=1');
    if (deja && deja.length) return res.status(200).json({ ok: true, ignore: 'propositions du jour déjà présentes' });
    const [prods, cr, tendance] = await Promise.all([M.produits(), creneaux(), veille()]);
    const jour = Math.floor(debut.getTime() / 86400000), sem = Math.floor(jour / 7), dow = debut.getUTCDay();
    const lot = [];
    for (let i = 0; i < 1; i++) {
      const type = ORDRE[jour % ORDRE.length];
      let texte = T.A[type](prods, jour); if (!texte) continue;
      texte = await reformuler(texte, tendance);
      const quand = new Date(debut.getTime() + cr.h[1] * 3600000 + 30 * 60000);
      lot.push({ type, texte, planifie_pour: (quand > now ? quand : new Date(quand.getTime() + 86400000)).toISOString(), creneau_source: cr.source, tendance });
    }
    const rang = [1, 3, 5].indexOf(dow);
    if (rang >= 0) lot.push({ type: 'video', texte: T.video(prods, sem, rang), planifie_pour: new Date(debut.getTime() + cr.h[0] * 3600000 + 30 * 60000).toISOString(), creneau_source: cr.source, tendance });
    if (lot.length) await M.sb('publications', { method: 'POST', body: JSON.stringify(lot) });
    return res.status(200).json({ ok: true, crees: lot.length, creneaux: cr.h, veille: !!tendance });
  } catch (e) { console.error(e); return res.status(500).json({ erreur: 'Erreur du serveur' }); }
};
