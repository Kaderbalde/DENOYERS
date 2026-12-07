/* Facebook : reçoit les messages Messenger et les commentaires de la page, et répond.
   Variables Vercel : FB_VERIFY_TOKEN, FB_APP_SECRET, FB_PAGE_TOKEN, FB_PAGE_ID, SUPABASE_URL, SUPABASE_SERVICE_KEY,
   DENOYERS_WHATSAPP, DENOYERS_TEL, DENOYERS_ADRESSE (+ DENOYERS_FACEBOOK en option, FB_GRAPH_VERSION en option) */
const crypto = require('crypto');
const M = require('./_moteur');

const GRAPH = () => 'https://graph.facebook.com' + (process.env.FB_GRAPH_VERSION ? '/' + process.env.FB_GRAPH_VERSION : '');
const vus = new Set();

async function graph(chemin, corps) {
  const r = await fetch(GRAPH() + chemin + '?access_token=' + encodeURIComponent(process.env.FB_PAGE_TOKEN), {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps)
  });
  if (!r.ok) console.error('Graph', chemin, r.status, await r.text().catch(() => ''));
  return r.ok;
}

async function envoyer(psid, rep) {
  const message = { text: rep.texte };
  if (rep.rapides && rep.rapides.length) message.quick_replies = rep.rapides.map(b => ({ content_type: 'text', title: b.label.slice(0, 20), payload: 'NODE:' + b.to }));
  return graph('/me/messages', { recipient: { id: psid }, messaging_type: 'RESPONSE', message });
}

async function escalader(canal, qui, texte) {
  try { await M.sb('fb_escalades', { method: 'POST', body: JSON.stringify({ canal, expediteur: qui, texte: String(texte).slice(0, 1000) }) }); }
  catch (e) { console.error('escalade', e.message); }
}

async function traiterMessage(ev) {
  const psid = ev.sender && ev.sender.id; if (!psid || psid === process.env.FB_PAGE_ID) return;
  const msg = ev.message || {};
  if (msg.is_echo) return;
  const mid = msg.mid || (ev.postback && ev.postback.mid); if (mid) { if (vus.has(mid)) return; vus.add(mid); if (vus.size > 500) vus.clear(); }
  const payload = (msg.quick_reply && msg.quick_reply.payload) || (ev.postback && ev.postback.payload) || '';
  if (payload.startsWith('NODE:')) { const r = await M.noeud(payload.slice(5)); if (r) await envoyer(psid, r); return; }
  const texte = msg.text || (ev.postback && ev.postback.title) || '';
  if (!texte) { await envoyer(psid, { texte: 'Merci ! Pour les photos et les documents, écrivez-nous sur WhatsApp. Sinon, dites-moi ce que vous cherchez.', rapides: [{ label: 'Menu', to: 'accueil' }] }); return; }
  if (/^(get started|demarrer|commencer)$/i.test(texte.trim())) { const r = await M.noeud('accueil'); if (r) await envoyer(psid, r); return; }
  const rep = await M.repondre(texte);
  await envoyer(psid, rep);
  if (rep.escalade) await escalader('message', psid, texte);
}

const QUESTION = /prix|combien|tarif|livr|dispo|stock|adresse|contact|numero|telephone|ou etes|horaire|commande|\?/;
async function traiterCommentaire(v) {
  if (v.item !== 'comment' || v.verb !== 'add' || !v.comment_id) return;
  if (v.from && v.from.id === process.env.FB_PAGE_ID) return;
  if (vus.has(v.comment_id)) return; vus.add(v.comment_id);
  const texte = v.message || ''; const q = M.norm(texte);
  const prods = await M.produits();
  const tel = M.env('DENOYERS_TEL'), wa = M.env('DENOYERS_WHATSAPP') ? ' ou sur WhatsApp : ' + M.lienWa('Bonjour DENOYERS, ') : '';
  const trouve = prods.map(p => ({ p, sc: q.split(/[^a-z0-9.]+/).filter(w => w.length >= 3 || /\d/.test(w)).filter(w => M.norm(p.nom).includes(w)).length })).sort((a, b) => b.sc - a.sc)[0];
  let reponse = '';
  if (trouve && trouve.sc >= 2) reponse = 'Bonjour ! ' + trouve.p.nom + ' : ' + M.prixDe(trouve.p) + '. Pour commander ou confirmer la disponibilité, écrivez-nous en message privé' + wa + '.';
  else if (QUESTION.test(q)) reponse = 'Bonjour et merci ! Écrivez-nous en message privé' + wa + (tel ? ', ou appelez le ' + tel : '') + ' : l\'équipe vous répond avec les prix et la livraison.';
  if (!reponse) return;
  await graph('/' + v.comment_id + '/comments', { message: reponse.slice(0, 900) });
  if (!(trouve && trouve.sc >= 2)) await escalader('commentaire', (v.from && v.from.id) || '', texte);
}

function corpsBrut(req) {
  return new Promise((ok, ko) => { const c = []; req.on('data', d => c.push(d)); req.on('end', () => ok(Buffer.concat(c))); req.on('error', ko); });
}

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    const q = req.query || {};
    if (q['hub.mode'] === 'subscribe' && process.env.FB_VERIFY_TOKEN && q['hub.verify_token'] === process.env.FB_VERIFY_TOKEN) return res.status(200).send(q['hub.challenge']);
    return res.status(403).send('Refusé');
  }
  if (req.method !== 'POST') return res.status(405).end();
  const brut = await corpsBrut(req);
  const sig = String(req.headers['x-hub-signature-256'] || '');
  const attendu = 'sha256=' + crypto.createHmac('sha256', process.env.FB_APP_SECRET || '').update(brut).digest('hex');
  const ok = sig.length === attendu.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(attendu));
  if (!process.env.FB_APP_SECRET || !ok) return res.status(401).send('Signature invalide');
  let corps; try { corps = JSON.parse(brut.toString('utf8')); } catch (e) { return res.status(400).end(); }
  try {
    for (const entree of corps.entry || []) {
      for (const ev of entree.messaging || []) await traiterMessage(ev);
      for (const ch of entree.changes || []) if (ch.field === 'feed') await traiterCommentaire(ch.value || {});
    }
  } catch (e) { console.error(e); }
  return res.status(200).send('EVENT_RECEIVED');
};
module.exports.config = { api: { bodyParser: false } };
