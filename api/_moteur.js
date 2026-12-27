/* Moteur de réponses partagé (Facebook). Lit les dialogues de bot-flows.js, comme le robot du site. */
const fs = require('fs'), path = require('path'), vm = require('vm');

// Adresse Supabase nettoyée : sans espace, sans « / » final, sans « /rest/v1 » collé par erreur.
const SB = () => String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '').replace(/\/(rest|auth)\/v1$/, '').replace(/\/+$/, '');
const KEY = () => String(process.env.SUPABASE_SERVICE_KEY || '').trim();
async function sb(chemin, opts = {}) {
  // Nouvelles clés (sb_secret_...) : elles ne s'envoient que dans l'en-tête apikey. Anciennes clés (JWT) : aussi en Authorization.
  const h = { apikey: KEY(), 'content-type': 'application/json' };
  if (!String(KEY()).startsWith('sb_')) h.Authorization = 'Bearer ' + KEY();
  const r = await fetch(SB() + '/rest/v1/' + chemin, Object.assign({}, opts, { headers: Object.assign(h, opts.headers || {}) }));
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + (await r.text().catch(() => '')));
  const t = await r.text(); return t ? JSON.parse(t) : null;
}

let flows = null;
function chargerFlows() {
  if (flows) return flows;
  const code = fs.readFileSync(path.join(process.cwd(), 'bot-flows.js'), 'utf8');
  const w = {}; vm.runInNewContext(code, { window: w }); flows = w.BOT_FLOWS || { noeuds: {}, mots: [] };
  return flows;
}

let cache = { t: 0, l: [] };
async function produits() {
  if (Date.now() - cache.t < 300000 && cache.l.length) return cache.l;
  const l = await sb('produits?select=id,categorie,marque,nom,prix,prix_gros,gros_min,unite&actif=eq.true&order=rang');
  cache = { t: Date.now(), l }; return l;
}

const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const fmt = n => Number(n).toLocaleString('fr-FR').replace(/[  ]/g, ' ') + ' GNF';
const prixDe = p => p.prix ? fmt(p.prix) + (p.unite ? ' / ' + p.unite : '') : 'prix sur demande';
const env = k => process.env[k] || '';
const lienWa = t => 'https://wa.me/' + env('DENOYERS_WHATSAPP').replace(/\D/g, '') + '?text=' + encodeURIComponent(t);

function jetons(t, prods) {
  return String(t)
    .replace(/\{prix:([^}]+)\}/g, (_, id) => { const p = prods.find(x => x.id === id); return p ? prixDe(p) : 'prix sur demande'; })
    .replace(/\{liste:([^}:]+)(?::([^}]+))?\}/g, (_, c, f) => { const ks = f ? f.split('|').map(norm) : null; const l = prods.filter(x => x.categorie === c && (!ks || ks.some(k => norm(x.nom).includes(k)))); return l.length ? l.map(p => '• ' + p.nom + ' : ' + prixDe(p)).join('\n') : '(bientôt disponible)'; })
    .replace(/\{tel\}/g, env('DENOYERS_TEL')).replace(/\{adresse\}/g, env('DENOYERS_ADRESSE'))
    .replace(/\{whatsapp\}/g, env('DENOYERS_WHATSAPP')).replace(/\{facebook\}/g, env('DENOYERS_FACEBOOK'));
}

function produitProche(q, prods) {
  const mots = q.split(/[^a-z0-9.]+/).filter(w => w.length >= 3 || /\d/.test(w));
  if (!mots.length) return null;
  let best = null, bs = 0;
  prods.forEach(p => { const n = norm(p.nom + ' ' + (p.marque || '')); const sc = mots.filter(w => n.includes(w)).length; if (sc > bs) { bs = sc; best = p; } });
  return best ? { p: best, sc: bs } : null;
}

/* Convertit un noeud en { texte, rapides:[{label,to}] } ; les boutons wa/url deviennent des lignes de texte. */
function rendreNoeud(id, prods) {
  const F = chargerFlows(); const n = F.noeuds[id] || F.noeuds[F.depart || 'accueil']; if (!n) return null;
  return rendreBoutons(jetons(n.texte, prods), n.boutons, prods);
}
function rendreBoutons(texte, boutons, prods) {
  const rapides = []; const lignes = [];
  (boutons || []).forEach(b => {
    if (b.to) rapides.push({ label: b.label, to: b.to });
    else if (b.wa !== undefined && env('DENOYERS_WHATSAPP')) lignes.push(b.label + ' : ' + lienWa(b.wa));
    else if (b.url !== undefined) { const u = jetons(b.url, prods); if (/^https:/.test(u)) lignes.push(b.label + ' : ' + u); }
    else if (b.page) lignes.push(b.label + ' : https://denoyers.vercel.app/#' + b.page);
  });
  return { texte: [texte].concat(lignes).join('\n').slice(0, 1900), rapides: rapides.slice(0, 10) };
}

const MOTS_HUMAIN = ['conseiller', 'humain', 'une personne', 'parler a quelqu', 'responsable', 'reclamation', 'probleme'];

/* Retourne { texte, rapides, escalade } */
async function repondre(texte) {
  const F = chargerFlows(), prods = await produits();
  const q = norm(texte) + ' ';
  if (MOTS_HUMAIN.some(w => q.includes(w))) {
    return { texte: 'Merci, votre message est transmis à un conseiller DENOYERS qui vous répond dès que possible. Vous pouvez aussi nous écrire sur WhatsApp : ' + (env('DENOYERS_WHATSAPP') ? lienWa('Bonjour DENOYERS, ') : '(bientôt)'), rapides: [{ label: 'Menu', to: F.depart || 'accueil' }], escalade: true };
  }
  const m = (F.mots || []).find(r => r.si.some(w => q.includes(w)));
  const pp = produitProche(q, prods), p = pp && pp.p;
  if (p && (pp.sc >= 2 || !m)) {
    const gros = p.prix_gros && p.gros_min ? '\nPrix de gros : ' + fmt(p.prix_gros) + ' dès ' + p.gros_min + '.' : '';
    return Object.assign(rendreBoutons(p.nom + ' : ' + prixDe(p) + gros + '\nPrix valables à Télimélé, autres villes sur demande.\nLa disponibilité est confirmée par l\'équipe.', [{ label: 'Commander', to: 'commande' }, { label: 'Autres produits', to: 'prix' }], prods), { escalade: false });
  }
  if (m) return Object.assign(rendreNoeud(m.to, prods), { escalade: false });
  const r = rendreBoutons((F.repli || 'Je n\'ai pas compris.') + '\nUn conseiller va aussi voir votre message.', F.repliBoutons, prods);
  return Object.assign(r, { escalade: true });
}

function noeud(id) { return produits().then(p => rendreNoeud(id, p)); }

module.exports = { SB, sb, repondre, noeud, produits, norm, prixDe, fmt, env, lienWa };
