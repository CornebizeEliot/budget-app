import { createClient } from './vendor/supabase.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { compute, ymd, monthKey, parse, pad, activeOn, monthAvailable } from './calc.js';

const VERSION = 'v30';
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const $app = document.getElementById('app');
const eurX = n => { n = Number(n) || 0; if (Math.abs(n) < 0.005) n = 0; return n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' }); };
// Monnaie locale et monnaie d'affichage (€ ou locale), mémorisées sur le téléphone. Les montants restent stockés en euros.
const LOCS = { EUR: '€', JPY: '¥', CHF: 'CHF', MGA: 'Ar', USD: '$' };
const LOC_NAMES = { EUR: 'Euro', JPY: 'Yen japonais', CHF: 'Franc suisse', MGA: 'Ariary malgache', USD: 'Dollar américain' };
const LOC = () => (LOCS[localStorage.getItem('loc')] ? localStorage.getItem('loc') : 'JPY');
const DEC = { JPY: 0, MGA: 0 };   // yen et ariary sans centimes
const locX = (n, c = LOC()) => { const d = DEC[c] ?? 2; n = Number(n) || 0; n = Math.round(n * 10 ** d) / 10 ** d; if (n === 0) n = 0;
  return `${n.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d })}\u00a0${LOCS[c]}`; };
// Taux affiché « 1 € = … » : assez de décimales pour CHF et $ (≈ 0,93 ; 1,07).
const rateTxt = c => `${(S.fx?.[c] || 0).toLocaleString('fr-FR', { maximumFractionDigits: S.fx?.[c] >= 100 ? 1 : 4 })}\u00a0${LOCS[c]}`;
const yenX = n => locX(n, 'JPY');
const curMode = () => (['JPY', 'LOC'].includes(localStorage.getItem('cur')) && S.fx?.[LOC()] ? LOC() : 'EUR');
const curSym = () => (curMode() === 'EUR' ? '€' : LOCS[curMode()]);
const eur = n => { if (Math.abs(n) < 0.005) n = 0; return curMode() !== 'EUR' ? locX(n * S.fx[curMode()]) : eurX(n); };
const other = n => { if (Math.abs(n) < 0.005) n = 0; return S.fx?.[LOC()] ? (curMode() !== 'EUR' ? eurX(n) : locX(n * S.fx[LOC()])) : ''; };
const ICONS = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h12v3"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M7 7l10 10M17 7 7 17"/>',
  swap: '<path d="M4 9h15l-4-4M20 15H5l4 4"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M4 17l5-4 3 2.5 4-4 5 4.5"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  moneyin: '<path d="M12 3v10M8 9.5l4 4 4-4"/><path d="M4 13v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  // catégories
  courses: '<path d="M3 4h2.2l2.3 11h10.2l2-8H6"/><circle cx="9" cy="19.3" r="1.3"/><circle cx="16.3" cy="19.3" r="1.3"/>',
  resto: '<path d="M3.5 11.5h17a8.5 8.5 0 0 1-5.5 8H9a8.5 8.5 0 0 1-5.5-8z"/><path d="M8 11.5l9-8.5M12.5 11.5 20 4.5"/>',
  transport: '<rect x="5" y="3" width="14" height="13.5" rx="3"/><path d="M5 10.5h14M9 16.5 7 20.5M15 16.5l2 4M8.7 13.5h.1M15.2 13.5h.1"/>',
  sorties: '<path d="M4 7h16v3.2a1.8 1.8 0 0 0 0 3.6V17H4v-3.2a1.8 1.8 0 0 0 0-3.6z"/><path d="M14 9.5v1M14 13.5v1"/>',
  shopping: '<path d="M5.5 8h13l1 12h-15z"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/>',
  maison: '<path d="M6 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/><path d="M4 11a2 2 0 0 1 2 2v1.5h12V13a2 2 0 1 1 4 0v4.5H2V13a2 2 0 0 1 2-2z"/><path d="M5 17.5v2M19 17.5v2"/>',
  sante: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  abonnements: '<path d="M5 11a7 7 0 0 1 12-4l2 2M19 4.5V9h-4.5M19 13a7 7 0 0 1-12 4l-2-2M5 19.5V15h4.5"/>',
  autre: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
  bank: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
};
const ico = (n, sz = 24) => `<svg class="ico" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
// Montant dans sa monnaie, ex. « 800 ¥ » ou « 12,50 € ».
const money = (n, c) => (c === 'EUR' ? eurX(n) : locX(n, c));
// Réduit la taille d'un grand montant pour qu'il tienne sur une ligne (box = largeur disponible en CSS).
const fit = (txt, max, box) => `font-size:min(${max}px, calc(${box} / ${(txt.length * 0.6).toFixed(2)}))`;
const HERO = 'calc(min(100vw, 520px) - 40px)', HALF = 'calc(min(100vw, 520px) / 2 - 38px)';
// Lecture d'un montant selon la monnaie. « 1,200 » = 1 200 en yens / ariary (pas de centimes), 1,20 en euros. NaN si ce n'est pas clair.
function num(v, cur = 'EUR') {
  const t = String(v ?? '').replace(/\s/g, '');
  if (/^\d+$/.test(t)) return +t;
  const thousands = /^\d{1,3}([.,])\d{3}(\1\d{3})*$/;
  if (DEC[cur] === 0) return thousands.test(t) ? +t.replace(/[.,]/g, '') : /^\d+[.,]0{1,2}$/.test(t) ? parseInt(t, 10) : NaN;
  if (/^\d*[.,]\d*$/.test(t)) return parseFloat(t.replace(',', '.'));                      // un seul séparateur = décimales
  if (thousands.test(t)) return +t.replace(/[.,]/g, '');                                   // 1.200.000
  const m = t.match(/^(\d{1,3}(?:([.,])\d{3})(?:\2\d{3})*)([.,])(\d{1,2})$/);              // 1.234,56 ou 1,234.56
  return m && m[2] !== m[3] ? +(m[1].replace(/[.,]/g, '') + '.' + m[4]) : NaN;
}
document.addEventListener('input', e => {
  const t = e.target;
  if (!t.classList?.contains('amt')) return;
  const v = t.value.replace(/[^\d.,\s]/g, '');
  if (v !== t.value) t.value = v;
  // Champs en euros : on montre l'équivalent quand l'app est affichée dans une autre monnaie.
  const eq = document.getElementById(t.id + '-eq');
  if (eq) { const n = num(t.value); eq.textContent = n > 0 && curMode() !== 'EUR' ? `${eurX(n)} ≈ ${eur(n)}` : ''; }
});
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const monthName = k => { const d = parse(k); return `${MOIS[d.getMonth()]} ${d.getFullYear()}`; };
const shiftMonth = (k, n) => { const d = parse(k); return monthKey(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
const dayLabel = s => parse(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

function toast(msg) {
  const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}

// day reste nul tant qu'on suit aujourd'hui. Une date explicite conserve l'historique.
const S = { day: null, dir: 0, fx: (() => { try { return JSON.parse(localStorage.getItem('fx') || 'null'); } catch { return null; } })(), user: null, tab: 'home', month: monthKey(new Date()), income: [], fixed: [], expenses: [], extras: [], rules: [], showMonth: false, recap: [], bankFilter: null, sav: { moves: [], offs: [] } };
const thisMonth = () => monthKey(new Date());

/* ---------- Données ---------- */
// Nouveau mois : on recopie revenus + charges du dernier mois connu.
async function ensureMonth(month) {
  const [{ data: i }, { data: f }] = await Promise.all([
    sb.from('income').select('id').eq('month', month).limit(1),
    sb.from('fixed_expenses').select('id').eq('month', month).limit(1),
  ]);
  if (i?.length || f?.length) return;
  const { data: prev } = await sb.from('income').select('month').lt('month', month).order('month', { ascending: false }).limit(1);
  if (prev?.length) {
    const pm = prev[0].month;
    const [{ data: pi }, { data: pf }] = await Promise.all([
      sb.from('income').select('label,amount').eq('month', pm).is('ends_on', null),
      sb.from('fixed_expenses').select('label,amount').eq('month', pm).is('ends_on', null),
    ]);
    if (pi?.length) await sb.from('income').insert(pi.map(r => ({ ...r, month })));
    if (pf?.length) await sb.from('fixed_expenses').insert(pf.map(r => ({ ...r, month })));
  }
  // Nouveau compte : on part de zéro, chacun saisit ses propres revenus et charges.
}

const fetchMonth = (m, next) => Promise.all([
  sb.from('income').select('*').eq('month', m).order('created_at'),
  sb.from('fixed_expenses').select('*').eq('month', m).order('created_at'),
  sb.from('expenses').select('*').gte('spent_on', m).lt('spent_on', next).order('spent_on', { ascending: false }).order('created_at', { ascending: false }),
  sb.from('extra_income').select('*').gte('received_on', m).lt('received_on', next).order('received_on', { ascending: false }),
  sb.from('save_rules').select('*').order('starts_on'),
]);
// Copie locale des dernières données : l'écran s'affiche tout de suite, puis se met à jour.
const cacheKey = () => 'c:' + S.user?.id;
function saveCache() { try { localStorage.setItem(cacheKey(), JSON.stringify({ m: S.month, income: S.income, fixed: S.fixed, expenses: S.expenses, extras: S.extras, rules: S.rules, sav: S.sav })); } catch {} }
function hydrate() {
  try {
    const c = JSON.parse(localStorage.getItem(cacheKey()) || 'null');
    if (!c || c.m !== S.month) return false;
    S.income = c.income; S.fixed = c.fixed; S.expenses = c.expenses; S.extras = c.extras || []; S.rules = c.rules || []; if (c.sav) S.sav = c.sav; return true;
  } catch { return false; }
}
let loadId = 0;
const initializing = new Map();
async function load(requestedMonth) {
  const id = ++loadId, user = S.user?.id;
  const stale = () => id !== loadId || user !== S.user?.id;
  if (!flushing) flushing = flushQueue().finally(() => { flushing = null; });
  await flushing;
  if (stale()) return;
  const follow = !S.day && !document.getElementById('sheet');
  const m = requestedMonth ?? (follow ? thisMonth() : S.month), next = shiftMonth(m, 1);
  if (requestedMonth === S.month && m === thisMonth()) S.day = null;
  const key = user + ':' + m;
  if (initializing.has(key)) await initializing.get(key);
  if (stale()) return;
  let [i, f, e, x, rl] = await fetchMonth(m, next);
  if (stale()) return;
  // Mois courant vide : on recopie le mois précédent, puis on relit (rare ; évite 2 requêtes à chaque ouverture).
  if (m === thisMonth() && !i.error && !f.error && !i.data.length && !f.data.length) {
    // Un retour au premier plan et une reconnexion peuvent coïncider.
    if (!initializing.has(key)) initializing.set(key, ensureMonth(m).finally(() => initializing.delete(key)));
    await initializing.get(key);
    if (stale()) return;
    [i, f, e, x, rl] = await fetchMonth(m, next);
  }
  if (stale()) return;
  const err = i.error || f.error || e.error;
  if (err) return isNet(err.message) ? undefined : toast('Erreur de chargement : ' + err.message);   // hors connexion : on garde les données en mémoire
  // Attendre les bonnes données avant de changer le mois affiché, y compris hors ligne.
  if (!requestedMonth && m !== S.month && (S.day || document.getElementById('sheet'))) return;
  if (requestedMonth) S.day = m === thisMonth() ? null : addDaysStr(next, -1);
  S.month = m;
  S.income = i.data; S.fixed = f.data; S.expenses = e.data; S.extras = x.error ? [] : x.data; S.rules = rl.error ? S.rules : rl.data;
  if (m === thisMonth()) saveCache();
}

async function loadRecap() {
  const rk = 'r:' + S.user?.id;
  const [i, f, e, x] = await Promise.all([
    sb.from('income').select('month,amount,starts_on,ends_on'), sb.from('fixed_expenses').select('month,amount,starts_on,ends_on'),
    sb.from('expenses').select('spent_on,amount,off_budget'),
    sb.from('extra_income').select('received_on,amount'),
  ]);
  if (i.error || f.error || e.error) { try { S.recap = JSON.parse(localStorage.getItem(rk) || '[]'); } catch {} return; }   // hors connexion : dernière version connue
  const by = {};
  const get = k => (by[k] ??= { month: k, inc: [], fix: [], exp: [], ext: [], off: 0, n: 0 });
  (x.data || []).forEach(r => get(r.received_on.slice(0, 7) + '-01').ext.push(r));
  (i.data || []).forEach(r => get(r.month).inc.push(r));
  (f.data || []).forEach(r => get(r.month).fix.push(r));
  (e.data || []).forEach(r => { const x = get(r.spent_on.slice(0, 7) + '-01'); x.n++; if (r.off_budget) x.off += +r.amount; else x.exp.push(r); });
  const today = ymd(new Date());
  S.recap = Object.values(by).map(x => {
    const c = compute(x.month, today, x.inc, x.fix, x.exp, null, x.ext, S.rules);   // même calcul que l'accueil (charges datées)
    return { month: x.month, budget: c.budget, spent: c.spent, fixed: c.totalFixed, off: x.off, n: x.n, saved: c.saved, swept: c.swept, end: c.series.at(-1)?.date || x.month };
  }).sort((a, b) => b.month.localeCompare(a.month));
  try { localStorage.setItem(rk, JSON.stringify(S.recap)); } catch {}
}

/* ---------- Hors connexion : les dépenses saisies sans réseau attendent sur le téléphone puis partent toutes seules ---------- */
const isNet = m => !navigator.onLine || /fetch|network|load failed|timeout|abort/i.test(m || '');
const qKey = () => 'q:' + S.user?.id;
const getQ = () => { try { return JSON.parse(localStorage.getItem(qKey()) || '[]'); } catch { return []; } };
const setQ = q => localStorage.setItem(qKey(), JSON.stringify(q));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ (Math.random() * 16) >> c / 4).toString(16)));
const pendingRows = () => getQ().filter(r => r.spent_on >= S.month && r.spent_on < shiftMonth(S.month, 1)).map(r => ({ ...r, _pending: true }));
const allExp = () => [...pendingRows(), ...S.expenses].sort((a, b) => b.spent_on.localeCompare(a.spent_on));
let flushing = null;
async function flushQueue() {
  if (!S.user || !navigator.onLine || !getQ().length) return false;
  const user = S.user.id;
  let sent = 0;
  for (const { _photo, ...r } of getQ()) {
    if (_photo && !r.receipt_path) {
      const up = await uploadReceipt(await fetch(_photo).then(x => x.blob()), r.id);
      if (S.user?.id !== user) return false;
      if (up.net) break;                                     // réseau encore coupé : on réessaiera, photo comprise
      r.receipt_path = up.path;
    }
    const { error } = await sb.from('expenses').insert(r);
    if (S.user?.id !== user) return false;
    if (error && error.code !== '23505') { if (!isNet(error.message)) toast('Dépense non envoyée : ' + error.message); break; }   // 23505 = déjà envoyée
    setQ(getQ().filter(x => x.id !== r.id)); sent++;
  }
  if (sent) toast(sent > 1 ? sent + ' dépenses envoyées' : 'Dépense envoyée');
  return sent > 0;
}
const statusChip = () => { const n = getQ().length; return !navigator.onLine || n ? `<p class="note" style="text-align:center;margin:-4px 0 10px">${!navigator.onLine ? 'Hors connexion' : ''}${!navigator.onLine && n ? ' · ' : ''}${n ? ico('clock', 13) + ' ' + n + ' en attente d\'envoi' : ''}</p>` : ''; };

const inBudget = () => allExp().filter(e => !e.off_budget);
const calc = () => compute(S.month, ymd(new Date()), S.income, S.fixed, inBudget(), S.day, S.extras, S.rules);
const signed = n => (n < -0.005 ? '−' : '+') + eur(Math.abs(n));
const addDaysStr = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
function go(dir) { const c = calc(), d = dir < 0 ? c.prev : c.next; if (!d) return; S.day = d === ymd(new Date()) ? null : d; S.dir = dir; render(); }
const dayTitle = d => d === ymd(new Date()) ? "Aujourd'hui" : d === addDaysStr(ymd(new Date()), -1) ? 'Hier' : dayLabel(d);

/* ---------- Rendu ---------- */
function render() {
  if (!S.user) return renderLogin();
  // Réglages d'épargne modifiés mais pas encore enregistrés : on ne les perd pas si l'écran se redessine.
  const g = id => $app.querySelector('#' + id);
  if (S.tab !== 'set') S.setDirty = false;
  const keep = S.setDirty && g('s-range') ? { pct: g('s-range').value, sweep: g('s-sweep').checked, sel: g('bp-sel')?.value, name: g('bp-new').value } : null;
  const body = { home: viewHome, fixed: viewFixed, recap: viewRecap, sav: viewSavings, set: viewSettings }[S.tab]();
  $app.innerHTML = body + `
  <nav><div class="side">
    <button data-tab="home" class="${S.tab === 'home' ? 'on' : ''}">${ico('home')}Accueil</button>
    <button data-tab="fixed" class="${S.tab === 'fixed' ? 'on' : ''}">${ico('receipt')}Charges</button></div>
    <button class="plus" data-act="add" aria-label="Ajouter">${ico('plus', 28)}</button><div class="side">
    <button data-tab="recap" class="${S.tab === 'recap' ? 'on' : ''}">${ico('chart')}Récap</button>
    <button data-tab="sav" class="${S.tab === 'sav' ? 'on' : ''}">${ico('wallet')}Épargne</button>
    <button data-tab="set" class="${S.tab === 'set' ? 'on' : ''}">${ico('gear')}Réglages</button></div>
  </nav>`;
  if (keep) {
    g('s-range').value = keep.pct; g('s-sweep').checked = keep.sweep; g('bp-new').value = keep.name;
    if (g('bp-sel')) { g('bp-sel').value = keep.sel; g('bp-new').style.display = keep.sel === '__new__' ? 'block' : 'none'; }
    g('s-range').dispatchEvent(new Event('input', { bubbles: true }));
  }
  S.dir = 0;
}

const cls = n => (n < 0 ? 'bad' : 'ok');

function monthNav() {
  const cur = S.month === thisMonth();
  return `<div class="months"><button data-act="prev" aria-label="Mois précédent">‹</button><b>${monthName(S.month)}</b>
  <button data-act="next" aria-label="Mois suivant" ${cur ? 'disabled style="opacity:.2"' : ''}>›</button>
  ${LOC() === 'EUR' ? '' : `<button class="sec" data-act="cur" style="padding:6px 12px">${curSym()} ${ico('swap', 15)}</button>`}</div>`;
}

/* ---------- Catégories ---------- */
const CATS = [                                                   // k = nom de l'icône, c = couleur
  { k: 'courses', n: 'Courses', c: '#15803d' }, { k: 'resto', n: 'Resto', c: '#c2410c' }, { k: 'transport', n: 'Transport', c: '#1d4ed8' },
  { k: 'sorties', n: 'Sorties', c: '#a21caf' }, { k: 'shopping', n: 'Shopping', c: '#be185d' }, { k: 'maison', n: 'Maison', c: '#92400e' },
  { k: 'sante', n: 'Santé', c: '#b91c1c' }, { k: 'abonnements', n: 'Abonnements', c: '#0e7490' }, { k: 'autre', n: 'Autre', c: '#4b5563' },
];
const badge = (icon, c) => `<span class="badge" style="color:${c};background:${c}18">${ico(icon, 19)}</span>`;
const catOf = e => CATS.find(c => c.k === e?.category) || CATS.at(-1);
// Devine la catégorie d'après la référence / le magasin (on peut toujours la changer).
const CAT_WORDS = {
  courses: /course|supermarch|super|march[ée]|aliment|lawson|family ?mart|7.?eleven|seven|konbini|conbini|aeon|aoki|carrefour|lidl|leclerc|auchan|monoprix|franprix|intermarch|épicerie|epicerie/i,
  resto: /resto|restaurant|mcdo|mcdonald|burger|kfc|sushi|ramen|caf[ée]|starbucks|bar\b|pizza|kebab|cantine|caf[ée]t[ée]ria|d[ée]jeuner|d[îi]ner|boulang|udon|soba|izakaya|bento/i,
  transport: /m[ée]tro|train|bus|taxi|uber|essence|carburant|shinkansen|suica|pasmo|navigo|sncf|ticket de transport|v[ée]lo|parking|p[ée]age|avion|vol\b/i,
  sorties: /cin[ée]|concert|soir[ée]e|f[êe]te|karaok|mus[ée]e|bowling|club|th[ée][âa]tre|parc|expo|jeu/i,
  shopping: /v[êe]tement|habit|chaussure|uniqlo|zara|h&m|shein|amazon|cadeau|sticker|livre|daiso|don quijote|donki|muji|cosm[ée]tique|maquillage/i,
  maison: /maison|m[ée]nage|lessive|meuble|ikea|nitori|d[ée]co|vaisselle|ampoule|bricol/i,
  sante: /pharma|m[ée]decin|docteur|dentiste|sant[ée]|m[ée]dicament|h[ôo]pital|opticien|lunette/i,
  abonnements: /abonnement|netflix|spotify|disney|deezer|forfait|t[ée]l[ée]phone|internet|icloud|youtube|prime/i,
};
const guessCat = (...t) => { const s = t.filter(Boolean).join(' '); return Object.keys(CAT_WORDS).find(k => CAT_WORDS[k].test(s)) || null; };

const allItems = () => [...S.extras.map(x => ({ ...x, _extra: true, spent_on: x.received_on })), ...allExp()].sort((a, b) => b.spent_on.localeCompare(a.spent_on));
function expenseRows(list, showDate = true) {
  if (!list.length) return '<p class="note">Rien pour le moment.</p>';
  return list.map(e => {
    if (e._extra) return `<div class="row">${badge('moneyin', '#15803d')}
    <div class="t"><b>${esc(e.label)}</b><small>${showDate ? dayLabel(e.spent_on) + ' · ' : ''}rentrée${+e.saved ? ` · ${eur(+e.saved)} mis de côté` : ''}</small></div>
    <div class="a ok">+${eur(+e.amount)}</div><button class="del" data-delextra="${e.id}" aria-label="Supprimer">${ico('close', 18)}</button></div>`;
    const info = [showDate && dayLabel(e.spent_on), e.store && esc(e.store), e.off_budget && 'hors budget', e._pending && ico('clock', 13) + ' en attente',
      e.original_currency && e.original_currency !== curMode() && `${Number(e.original_amount).toLocaleString('fr-FR')} ${e.original_currency}`].filter(Boolean).join(' · ');
    return `<div class="row" data-exp="${e.id}" style="cursor:pointer">${badge(catOf(e).k, catOf(e).c)}
    <div class="t"><b>${esc(e.label)}</b>${info ? `<small>${info}</small>` : ''}</div>
    <div class="a" ${e.off_budget ? 'style="color:var(--mute)"' : ''}>−${curMode() !== 'EUR' && e.original_currency === curMode() ? locX(e.original_amount) : eur(e.amount)}</div>
    ${e.receipt_path ? `<button class="lnk" data-receipt="${esc(e.receipt_path)}" aria-label="Voir le ticket">${ico('receipt', 20)}</button>` : ''}
    <button class="del" data-delexp="${e.id}" aria-label="Supprimer">${ico('close', 18)}</button></div>`;
  }).join('');
}

function viewHome() {
  const c = calc();
  const isToday = c.day === ymd(new Date());
  const anim = S.dir ? (S.dir < 0 ? 'inL' : 'inR') : '';
  const items = allItems(), dayItems = items.filter(e => e.spent_on === c.day);
  const detail = [`report ${signed(c.carry)}`, `prévu ${signed(c.daily)}`, c.gainDay ? `reçu ${signed(c.gainDay)}` : '', `dépensé ${eur(c.spentDay)}`].filter(Boolean).join(' · ');
  // Compte créé en cours de mois, rien de dépensé : le report vient de jours jamais remplis.
  const fresh = isToday && c.carry > 0.5 && !items.length && (S.user.created_at || '') >= S.month && !localStorage.getItem('start:' + S.user.id);
  const big = eur(c.availEnd), wk = eur(c.weekLeft), mo = eur(c.remaining);
  return `<div class="daynav">
    <button data-act="dprev" ${c.prev ? '' : 'disabled style="opacity:.2"'} aria-label="Jour précédent">‹</button>
    <div><b>${dayTitle(c.day)}</b><small>${dayLabel(c.day)}</small></div>
    <button data-act="dnext" ${c.next ? '' : 'disabled style="opacity:.2"'} aria-label="Jour suivant">›</button>
  </div>
  ${statusChip()}
  ${!S.income.length && !S.fixed.length ? `<div class="card"><b>Bienvenue !</b>
    <p class="note" style="margin:6px 0 12px">Ajoute d'abord tes revenus et tes charges fixes.</p>
    <div class="btns"><button data-tab="fixed">Configurer mon budget</button></div></div>` : ''}
  ${fresh ? `<div class="card"><b>Tu commences aujourd'hui ?</b>
    <p class="note" style="margin:6px 0 12px">Ton budget compte depuis le 1er : ${eur(c.carry)} viennent des jours d'avant. Si tu as déjà dépensé cet argent, repars d'aujourd'hui.</p>
    <div class="btns"><button class="sec" data-act="keepstart">Garder</button><button data-act="restart">Partir d'aujourd'hui</button></div></div>` : ''}
  <div class="${anim}">
  <div class="card hero" style="position:relative">
    ${LOC() === 'EUR' ? '' : `<button class="curbtn" data-act="cur" aria-label="Changer de monnaie">${curSym()} ${ico('swap', 15)}</button>`}
    <div class="sub">${isToday ? "Reste aujourd'hui" : 'Solde en fin de journée'}</div>
    <div class="big ${cls(c.availEnd)}" style="${fit(big, 60, HERO)}">${big}</div>
    ${isToday && c.availEnd < -0.005 && c.tomorrow !== null ? `<div class="sub"><b>Dépassement du jour · demain : ${eur(c.tomorrow)}</b></div>` : ''}
    ${S.fx?.[LOC()] ? `<div class="sub">≈ ${other(c.availEnd)} · 1 € = ${rateTxt(LOC())}</div>` : ''}
    <div class="sub">${detail}</div>
  </div>
  <div class="grid">
    <div class="card"><div class="sub">${parse(c.weekEnd).getDay() === 0 ? "D'ici dimanche" : "Jusqu’au " + dayLabel(c.weekEnd)}</div><div class="big ${cls(c.weekLeft)}" style="${fit(wk, 26, HALF)}">${wk}</div></div>
    <div class="card"><div class="sub">Reste ce mois</div><div class="big ${cls(c.remaining)}" style="${fit(mo, 26, HALF)}">${mo}</div><div class="sub">${c.current ? c.daysLeft + ' j restants' : 'mois terminé'}</div></div>
  </div>
  </div>
  ${!isToday ? `<div class="btns"><button class="sec" data-act="today">Revenir à aujourd'hui</button></div>` : ''}
  ${S.showMonth ? `<h2>Tout le mois <button class="lnk" data-act="togglemonth">voir le jour</button></h2><div class="card">${expenseRows(items)}</div>`
    : `<h2>${isToday ? "Aujourd'hui" : dayLabel(c.day)}</h2><div class="card">${expenseRows(dayItems, false)}</div>
  ${items.length > dayItems.length ? `<div class="btns"><button class="sec" data-act="togglemonth">Voir tout le mois (${items.length})</button></div>` : ''}`}`;
}

function viewFixed() {
  const c = calc();
  const period = r => r.ends_on ? `jusqu'au ${dayLabel(addDaysStr(r.ends_on, -1))}` : r.starts_on ? `depuis le ${dayLabel(r.starts_on)}` : '';
  const days = Array.from({ length: c.nDays }, (_, i) => addDaysStr(S.month, i));
  const counted = r => +r.amount * days.filter(d => activeOn(r, d)).length / c.nDays;      // part du mois où la ligne s'applique
  const tot = list => list.reduce((t, r) => t + counted(r), 0);
  const part = r => Math.abs(counted(r) - r.amount) > 0.005 ? `compté ce mois : ${eur(counted(r))}` : '';
  const rows = (list, tbl) => list.map(r => `<div class="row" data-edit="${tbl}:${r.id}" style="cursor:pointer;${activeOn(r, c.day) ? '' : 'opacity:.5'}">
    <div class="t"><b>${esc(r.label)}</b>${period(r) || part(r) ? `<small>${[period(r), part(r)].filter(Boolean).join(' · ')}</small>` : ''}</div><div class="a">${eur(r.amount)}</div>
    ${r.receipt_path ? `<button class="lnk" data-receipt="${esc(r.receipt_path)}" aria-label="Voir la facture">${ico('receipt', 20)}</button>` : ''}
    <button class="del" data-del="${tbl}:${r.id}" aria-label="Supprimer">${ico('close', 18)}</button></div>`).join('') || '<p class="note">Rien pour ce mois.</p>';
  return `${monthNav()}
  <div class="card">
    <div class="row" style="padding-top:0"><div class="t"><small>Revenus</small></div><div class="a">${eur(tot(S.income))}</div></div>
    ${c.extraTotal > 0.004 ? `<div class="row"><div class="t"><small>Rentrées d'argent</small></div><div class="a">+${eur(c.extraTotal)}</div></div>` : ''}
    <div class="row"><div class="t"><small>Charges</small></div><div class="a">−${eur(tot(S.fixed))}</div></div>
    ${c.saveMonth > 0.004 ? `<div class="row"><div class="t"><small>Épargne auto (${Math.round(c.pctDay * 100)} %)</small></div><div class="a">−${eur(c.saveMonth)}</div></div>` : ''}
    <div class="row" style="border:0"><div class="t"><b>Budget du mois</b><small>${eur(c.daily)} / jour en ce moment</small></div><div class="a"><b>${eur(c.budget)}</b></div></div>
  </div>
  <h2>Revenus</h2><div class="card">${rows(S.income, 'income')}
    <div class="btns" style="margin-top:10px"><button class="sec" data-act="addincome">+ Revenu</button></div></div>
  <h2>Charges fixes</h2><div class="card">${rows(S.fixed, 'fixed_expenses')}
    <div class="btns" style="margin-top:10px"><button class="sec" data-act="addfixed">+ Charge</button></div></div>
`;
}

// Axe vertical « propre » : graduations rondes, qui s'adaptent aux valeurs du mois (jamais plus large que nécessaire).
function niceAxis(lo, hi) {
  const span = Math.max(hi - lo, 10);
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
  const step = steps.find(st => span * 1.1 / st <= 5) || 10000;
  return { step, min: Math.floor((lo * 1.05) / step) * step, max: Math.ceil((hi * 1.05) / step) * step };
}
const axisLabel = v => {
  const n = curMode() !== 'EUR' ? Math.round(v * S.fx[curMode()]) : v;
  const t = Math.abs(n).toLocaleString('fr-FR') + ' ' + curSym();
  return n < 0 ? '−' + t : t;
};

// Graphique : une barre par jour = solde disponible en fin de journée (vert au-dessus de 0, rouge en dessous).
function chart(c) {
  const W = 340, H = 180, top = 10, bot = 22, padL = curMode() === 'MGA' ? 66 : curMode() === 'JPY' ? 58 : 46, plotW = W - padL, plotH = H - top - bot, n = c.nDays;
  const vals = c.series.map(x => x.avail);
  const ax = niceAxis(Math.min(0, ...vals), Math.max(0, ...vals));
  const Y = v => top + plotH * (ax.max - v) / (ax.max - ax.min);
  const y0 = Y(0), bw = plotW / n;
  let grid = '';
  for (let v = ax.min; v <= ax.max + 1e-9; v += ax.step) {
    grid += `<line x1="${padL}" x2="${W}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-width="${v === 0 ? 1.5 : 0.6}"/>
      <text x="${padL - 5}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end" style="font-size:10px;fill:var(--mute)">${axisLabel(v)}</text>`;
  }
  const bars = c.series.map((x, i) => {
    const h = Math.max(1.5, Math.abs(Y(x.avail) - y0));
    const y = x.avail >= 0 ? y0 - h : y0;
    return `<rect data-b="${x.date}" class="${i === c.series.length - 1 ? 'sel' : ''}" x="${(padL + i * bw + bw * 0.15).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${Math.abs(x.avail) < 0.5 ? 'var(--line)' : x.avail >= 0 ? 'var(--ok)' : 'var(--bad)'}"/>
      <rect data-bar="${x.date}" x="${(padL + i * bw).toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H - bot}" fill="transparent"/>`;
  }).join('');
  const ticks = [...new Set([1, 5, 10, 15, 20, 25, n])].filter(d => d <= n)
    .map(d => `<text x="${(padL + (d - 0.5) * bw).toFixed(1)}" y="${H - 6}" text-anchor="middle" style="font-size:10px;fill:var(--mute)">${d}</text>`).join('');
  const last = c.series[c.series.length - 1];
  return `<div class="card"><svg id="chart" tabindex="0" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Solde disponible en fin de journée, jour par jour. Flèches gauche et droite pour changer de jour.">${grid}${bars}${ticks}</svg>
    <p class="note" id="barinfo" aria-live="polite" style="text-align:center;margin:6px 0 0">${last ? `${dayLabel(last.date)} : <b class="${cls(last.avail)}">${signed(last.avail)}</b> en fin de journée` : 'Pas encore de jour écoulé.'}</p></div>`;
}

// Où part l'argent : total par catégorie sur le mois affiché (dépenses du budget).
function catBreakdown() {
  const list = allExp().filter(e => !e.off_budget && e.spent_on >= S.month && e.spent_on < shiftMonth(S.month, 1));
  if (!list.length) return '';
  const tot = list.reduce((t, e) => t + +e.amount, 0), by = new Map();
  list.forEach(e => { const c = catOf(e); by.set(c, (by.get(c) || 0) + +e.amount); });
  const rows = [...by].sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="catrow">
    <div class="row" style="border:0;padding:6px 0 4px">${badge(c.k, c.c)}<div class="t"><b>${c.n}</b></div><div class="a">${eur(v)} <small style="color:var(--mute)">${Math.round(v / tot * 100)} %</small></div></div>
    <div class="bar" style="margin:0 0 6px"><i style="width:${(v / tot * 100).toFixed(1)}%;background:${c.c}"></i></div></div>`).join('');
  const off = allExp().filter(e => e.off_budget).reduce((t, e) => t + +e.amount, 0);
  return `<h2>Par catégorie</h2><div class="card">${rows}${off > 0.004 ? `<p class="note" style="margin:8px 0 0">${eur(off)} payés avec ton épargne, non comptés ici.</p>` : ''}</div>`;
}

function viewRecap() {
  const c = calc();
  // Le mois affiché inclut aussi les dépenses en attente de synchronisation.
  const rows = S.recap.slice();
  if (!rows.some(r => r.month === S.month) && (S.income.length || S.fixed.length || allExp().length || S.extras.length)) {
    rows.push({ month: S.month });
    rows.sort((a, b) => b.month.localeCompare(a.month));
  }
  const card = r => {
    const { budget, spent, swept } = r.month === S.month ? c : r;
    const left = monthAvailable(budget, spent, swept);
    return `<div class="card" data-openmonth="${r.month}" style="cursor:pointer">
      <div class="row" style="padding:0;border:0"><div class="t"><b style="text-transform:capitalize">${r.month === S.month ? 'Bilan' : monthName(r.month)}</b><small>${eur(spent)} dépensés sur ${eur(budget)}</small>
        ${swept > 0.004 ? `<br><small>Restes épargnés · ${eur(swept)}</small>` : ''}</div>
      <div style="text-align:right"><small>Disponible</small><div class="a ${cls(left)}">${eur(left)}</div></div></div></div>`;
  };
  const here = rows.find(r => r.month === S.month), others = rows.filter(r => r.month !== S.month);
  return `${monthNav()}
  ${here ? card(here) : '<p class="note">Pas encore de données.</p>'}
  <h2>Solde en fin de journée</h2>${chart(c)}
  ${catBreakdown()}
  ${others.length ? `<h2>Autres mois</h2>${others.map(card).join('')}` : ''}`;
}

function viewSettings() {
  const today = ymd(new Date());
  const pctRule = S.rules.find(r => r.kind === 'pct' && activeOn(r, today));
  const sweep = S.rules.some(r => r.kind === 'sweep' && activeOn(r, today));
  const pct = pctRule ? +pctRule.value : 0;
  const inc = S.income.filter(r => activeOn(r, today)).reduce((t, r) => t + +r.amount, 0);
  return `<h1>Réglages</h1>
  <h2>Épargne automatique</h2>
  <div class="card">
    <label style="margin-top:0">Mettre de côté chaque mois : <b id="s-pct">${pct} %</b> <small id="s-pcte" style="color:var(--mute)">${inc ? '≈ ' + eur(inc * pct / 100) : ''}</small></label>
    <input id="s-range" type="range" min="0" max="100" step="1" value="${pct}" style="width:100%;accent-color:var(--acc)">
    <div id="s-pbank" style="display:${pct ? 'block' : 'none'}">${bankPicker(ruleBank('pct'))}</div>
    <label style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:15px;margin:14px 0 4px">
      <input type="checkbox" id="s-sweep" ${sweep ? 'checked' : ''} style="width:22px;height:22px;margin:0"> Mettre le reste de chaque journée de côté</label>
    <p class="note" style="margin:0 0 10px">Chaque soir, ce qui reste du jour part dans « ${SWEEP_POT} ».</p>
    <div class="btns"><button data-act="saverules">Enregistrer</button></div>
  </div>
  <h2>Rappel du soir</h2>
  <div class="card" id="push-card">${pushCard()}</div>
  <h2>Affichage</h2>
  <div class="card"><div class="row" style="padding:0;border:0"><div class="t"><b>Monnaie</b></div>
    ${LOC() === 'EUR' ? '<div class="a">€</div>' : `<div class="seg" style="margin:0;width:130px"><button data-act="setcur" data-cur="EUR" class="${curMode() === 'EUR' ? 'on' : ''}">€</button><button data-act="setcur" data-cur="LOC" class="${curMode() !== 'EUR' ? 'on' : ''}">${LOCS[LOC()]}</button></div>`}</div>
    <label for="s-loc" style="margin-top:14px">Monnaie locale, affichée à côté des euros</label>
    <select id="s-loc" style="margin:0">${Object.keys(LOCS).map(c => `<option value="${c}" ${LOC() === c ? 'selected' : ''}>${LOCS[c]} ${LOC_NAMES[c]}</option>`).join('')}</select>
    ${LOC() !== 'EUR' && S.fx?.[LOC()] ? `<p class="note" style="margin:10px 0 0">1 € = ${rateTxt(LOC())} · ${LOC() === 'MGA' ? 'taux du marché' : 'taux officiel BCE'} du ${new Date(S.fx.date || Date.now()).toLocaleDateString('fr-FR')}</p>` : ''}</div>
  <h2>Compte</h2>
  <div class="card">
    <div class="row" style="padding-top:0"><div class="t"><small>Connecté avec</small><b>${esc(S.user.email || '')}</b></div></div>
    <div class="btns" style="flex-direction:column;margin-top:10px"><button class="sec" data-act="password">Changer le mot de passe</button><button class="sec" data-act="logout">Se déconnecter</button></div>
  </div>
  <p class="note" style="text-align:center">${VERSION}</p>`;
}

/* ---------- Rappel du soir (notifications) ---------- */
const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function pushCard() {
  if (!pushOk()) return `<p class="note" style="margin:0">${standalone() ? 'Ton téléphone ne gère pas les notifications (iOS 16.4 minimum).'
    : "Pour recevoir un rappel, ajoute d'abord l'app à l'écran d'accueil : Safari → Partager → « Sur l'écran d'accueil », puis ouvre-la depuis l'icône."}</p>`;
  const p = S.push, on = !!p?.enabled;
  return `<label style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:15px;margin:0 0 8px">
      <input type="checkbox" id="p-on" ${on ? 'checked' : ''} style="width:22px;height:22px;margin:0"> Me rappeler de noter mes dépenses</label>
    <div style="display:${on ? 'flex' : 'none'};gap:8px;align-items:center" id="p-more">
      <input id="p-time" type="time" value="${(p?.remind_at || '21:00').slice(0, 5)}" style="margin:0;flex:1">
      <button class="sec" data-act="pushtest" style="flex:0 0 auto;padding:10px 14px">Tester</button></div>`;
}
async function loadPush() {
  S.push = null;
  if (!pushOk()) return;
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (!sub) return;
  const { data } = await sb.from('push_subs').select('*').eq('endpoint', sub.endpoint).maybeSingle();
  S.push = data;
}
const b64 = s => { const b = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushToggle(on) {
  const reg = await navigator.serviceWorker.ready;
  if (!on) {
    const sub = await reg.pushManager.getSubscription();
    if (sub) { await sb.from('push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
    S.push = null; toast('Rappel désactivé'); return render();
  }
  if (await Notification.requestPermission() !== 'granted') { toast('Notifications refusées : autorise-les dans Réglages iPhone → Notifications → Budget'); return render(); }
  try {
    const { publicKey } = await fetch(`${SUPABASE_URL}/functions/v1/reminders`).then(r => r.json());
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) });
    const k = sub.toJSON().keys;
    const { data, error } = await sb.from('push_subs').upsert({ endpoint: sub.endpoint, p256dh: k.p256dh, auth: k.auth, enabled: true,
      remind_at: document.getElementById('p-time')?.value || '21:00', tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tokyo' }, { onConflict: 'endpoint' }).select().single();
    if (error) throw error;
    S.push = data; toast('Rappel activé');
  } catch (e) { toast('Impossible d\'activer : ' + (e.message || e)); }
  render();
}
async function pushTest() {
  const r = await fetch(`${SUPABASE_URL}/functions/v1/reminders`, { method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' }, body: '{"test":true}' });
  const j = await r.json().catch(() => ({}));
  toast(r.ok ? 'Notification envoyée' : 'Échec : ' + (j.error || r.status));
}
document.addEventListener('input', e => { if (['s-range', 's-sweep', 'bp-sel', 'bp-new'].includes(e.target.id) && !e.target.closest('#sheet')) S.setDirty = true; });
document.addEventListener('change', e => { if (e.target.id === 's-loc') { localStorage.setItem('loc', e.target.value); render(); } });
document.addEventListener('change', async e => {
  if (e.target.id === 'p-on') return pushToggle(e.target.checked);
  if (e.target.id === 'p-time' && S.push) {
    const v = e.target.value || '21:00';
    const { error } = await sb.from('push_subs').update({ remind_at: v, last_sent_on: null }).eq('id', S.push.id);
    if (!error) { S.push.remind_at = v; toast('Rappel à ' + v); }
  }
});

// Enregistre les règles d'épargne : effet à partir d'aujourd'hui, les jours passés ne bougent pas.
async function saveRules() {
  const today = ymd(new Date());
  const pct = +document.getElementById('s-range').value;
  const sweep = document.getElementById('s-sweep').checked;
  const b = pct ? readBankPicker() : { bank: null };
  if (b.err) { toast(b.err); return document.getElementById('bp-new').focus(); }
  const apply = async (kind, value, bank) => {
    const cur = S.rules.find(r => r.kind === kind && activeOn(r, today));
    if (cur && +cur.value === value) return cur.bank === bank ? null : sb.from('save_rules').update({ bank }).eq('id', cur.id);
    if (cur) {
      const r = cur.starts_on >= today ? await sb.from('save_rules').delete().eq('id', cur.id) : await sb.from('save_rules').update({ ends_on: today }).eq('id', cur.id);
      if (r.error) return r;
    }
    return value ? sb.from('save_rules').insert({ kind, value, bank, starts_on: today }) : null;
  };
  const r1 = await apply('pct', pct, b.bank), r2 = await apply('sweep', sweep ? 1 : 0, SWEEP_POT);
  const err = r1?.error || r2?.error; if (err) return toast('Erreur : ' + err.message);
  S.setDirty = false; toast('Réglages enregistrés'); await refresh();
}

function passwordForm() {
  const el = sheet(`<h3>Nouveau mot de passe</h3>
    <input id="np" type="password" autocomplete="new-password" placeholder="8 caractères minimum">
    <p class="err" id="np-err"></p>
    <div class="btns"><button class="sec" data-a="cancel">Annuler</button><button data-a="save">Enregistrer</button></div>`);
  el.onclick = async e => {
    const a = e.target.dataset.a;
    if (e.target === el || a === 'cancel') return closeSheet();
    if (a !== 'save') return;
    const pw = document.getElementById('np').value;
    if (pw.length < 8) return (document.getElementById('np-err').textContent = '8 caractères minimum.');
    e.target.disabled = true;
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) { e.target.disabled = false; return (document.getElementById('np-err').textContent = error.message); }
    closeSheet(); toast('Mot de passe changé');
  };
}

function renderLogin(msg = '') {
  $app.innerHTML = `<form class="login" id="lf"><h1>${ico('wallet', 30)} Budget</h1>
  <label for="em">Email</label><input id="em" type="email" autocomplete="email">
  <label for="pw">Mot de passe (8 caractères min.)</label><input id="pw" type="password" autocomplete="current-password">
  <p class="err" id="err" role="alert">${esc(msg)}</p>
  <div class="btns"><button id="li">Connexion</button><button type="button" class="sec" id="su">Créer le compte</button></div></form>`;
  const say = m => { const el = document.getElementById('err'); if (el) el.textContent = m; };
  const go = async signup => {
    const email = document.getElementById('em').value.trim(), password = document.getElementById('pw').value;
    if (!email || !password) return say('Indique ton email et ton mot de passe.');
    say('');
    const { data, error } = signup ? await sb.auth.signUp({ email, password }) : await sb.auth.signInWithPassword({ email, password });
    if (error) return say(authMsg(error.message));
    if (signup && !data.session) say('Compte créé : confirme ton email puis connecte-toi.');
  };
  document.getElementById('lf').onsubmit = e => { e.preventDefault(); go(false); };
  document.getElementById('su').onclick = () => go(true);
}
const authMsg = m => isNet(m) ? 'Pas de connexion internet : réessaie.'
  : /invalid login/i.test(m) ? 'Email ou mot de passe incorrect.'
  : /already registered/i.test(m) ? 'Un compte existe déjà avec cet email : appuie sur « Connexion ».'
  : /not confirmed/i.test(m) ? 'Email pas encore confirmé : ouvre le lien reçu par email.'
  : /password/i.test(m) ? 'Mot de passe trop court ou trop simple (8 caractères minimum).'
  : /email/i.test(m) && /invalid|valid/i.test(m) ? 'Adresse email invalide.'
  : /rate|too many|seconds/i.test(m) ? 'Trop de tentatives : attends une minute.' : m;

/* ---------- Économies ---------- */
async function loadSavings() {
  const [m, o] = await Promise.all([
    sb.from('savings_moves').select('*').order('moved_on', { ascending: false }).order('created_at', { ascending: false }),
    sb.from('expenses').select('id,spent_on,amount,label,bank').eq('off_budget', true),
  ]);
  if (m.error || o.error) return isNet((m.error || o.error).message) ? undefined : toast('Erreur de chargement : ' + (m.error || o.error).message);
  S.sav = { moves: m.data, offs: o.data };
  if (S.rules.length) await loadRecap();          // l'épargne automatique se calcule mois par mois
  if (S.month === thisMonth()) saveCache();
}

const bankKey = b => String(b || '').trim().toLowerCase();
const SWEEP_POT = 'Restes du quotidien';
const ruleBank = kind => (S.rules.filter(r => r.kind === kind).at(-1)?.bank || '').trim();
// Épargne automatique (calculée, pas saisie) : une ligne par mois pour le %, une pour les restes des journées.
function autoLines() {
  if (!S.rules.length) return [];
  const pb = ruleBank('pct'), sb_ = ruleBank('sweep') || SWEEP_POT;
  return S.recap.flatMap(r => [
    r.saved > 0.004 && { date: r.end, label: 'Épargne auto · ' + monthName(r.month).split(' ')[0], amount: r.saved, auto: true, at: '', key: bankKey(pb), kind: 'auto' },
    r.swept > 0.004 && { date: r.end, label: 'Restes des journées · ' + monthName(r.month).split(' ')[0], amount: r.swept, auto: true, at: '', key: bankKey(sb_), kind: 'auto' },
  ].filter(Boolean));
}
// Banques déjà utilisées (casse du dernier usage), pour les proposer dans les listes.
function bankNames() {
  const m = new Map();
  [...S.sav.moves, ...S.sav.offs, ...S.rules].forEach(x => { const k = bankKey(x.bank); if (k && !m.has(k)) m.set(k, String(x.bank).trim()); });
  return m;
}
const bankList = () => [...bankNames().values()].sort((a, b) => a.localeCompare(b, 'fr'));

function viewSavings() {
  const { moves } = S.sav;
  const offs = [...S.sav.offs, ...getQ().filter(r => r.off_budget).map(r => ({ spent_on: r.spent_on, amount: r.amount, label: r.label, bank: r.bank }))];
  const names = bankNames();
  const added = moves.filter(x => x.amount > 0).reduce((t, x) => t + +x.amount, 0);
  const taken = -moves.filter(x => x.amount < 0).reduce((t, x) => t + +x.amount, 0);
  const auto = offs.reduce((t, x) => t + +x.amount, 0);          // dépenses « hors budget » = retraits automatiques
  const total = added - taken - auto + autoLines().reduce((t, l) => t + l.amount, 0);

  const all = [
    ...moves.map(x => ({ id: x.id, date: x.moved_on, label: x.label, amount: +x.amount, auto: false, at: x.created_at, key: bankKey(x.bank) })),
    ...offs.map(x => ({ date: x.spent_on, label: x.label, amount: -x.amount, auto: true, at: '', key: bankKey(x.bank) })),
    ...autoLines(),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at));

  // Solde par banque
  const bal = new Map();
  all.forEach(l => bal.set(l.key, (bal.get(l.key) || 0) + l.amount));
  const keys = [...names.keys()].sort((a, b) => names.get(a).localeCompare(names.get(b), 'fr'));
  if (bal.has('')) keys.push('');
  for (let n = keys.length - 1; n >= 0; n--) if (Math.abs(bal.get(keys[n]) || 0) < 0.005 && S.bankFilter !== keys[n]) keys.splice(n, 1);   // banques vides masquées
  const f = S.bankFilter;                                          // null = tout, sinon clé de banque ('' = non précisée)
  const bankRows = keys.map(k => `<div class="row" data-bank="${esc(k === '' ? '__none__' : k)}" style="cursor:pointer;${f === k ? 'background:var(--soft);box-shadow:-8px 0 0 var(--soft),8px 0 0 var(--soft)' : ''}">
    <div class="t"><b style="display:flex;align-items:center;gap:8px"><span style="color:var(--acc);display:flex">${ico('bank', 18)}</span>${k === '' ? 'Non précisée' : esc(names.get(k))}</b>${k === bankKey(SWEEP_POT) ? "<small>calculé par l'app, pas viré à la banque</small>" : ''}</div><div class="a ${bal.get(k) < 0 ? 'bad' : ''}">${eur(bal.get(k) || 0)}</div></div>`).join('');

  const shown = f === null ? all : all.filter(l => l.key === f);
  const rows = shown.map(l => `<div class="row" ${l.auto ? '' : `data-editbank="${l.id}" style="cursor:pointer"`}>
    <div class="t"><b>${esc(l.label)}</b><small>${dayLabel(l.date)}${l.key && keys.length > 1 ? ' · ' + esc(names.get(l.key)) : ''}${l.kind === 'auto' ? ' · automatique' : l.auto ? ' · hors budget' : ''}</small></div>
    <div class="a ${l.amount > 0 ? 'ok' : ''}">${l.amount > 0 ? '+' : '−'}${eur(Math.abs(l.amount))}</div>
    ${l.auto ? '' : `<button class="del" data-delsav="${l.id}" aria-label="Supprimer">${ico('close', 18)}</button>`}</div>`).join('') || '<p class="note">Aucun mouvement pour le moment. Commence par ajouter ton épargne actuelle.</p>';
  return `<div class="months"><h1 style="margin:0">Épargne</h1>
    ${LOC() === 'EUR' ? '' : `<button class="sec" data-act="cur" style="padding:6px 12px">${curSym()} ${ico('swap', 15)}</button>`}</div>
  <div class="card hero"><div class="sub">Total de l'épargne</div><div class="big ${cls(total)}" style="${fit(eur(total), 60, HERO)}">${eur(total)}</div>
    ${other(total) ? `<div class="sub">≈ ${other(total)}</div>` : ''}</div>
  <div class="btns"><button data-act="savin">+ Ajouter</button><button class="sec" data-act="savout">− Retirer</button></div>
  ${keys.length > 1 ? `<h2>Par banque</h2><div class="card">${bankRows}</div>` : ''}
  <h2>Historique${f === null ? '' : ' · ' + (f === '' ? 'non précisée' : esc(names.get(f)))} ${f === null ? '' : '<button class="lnk" data-act="bankclear">tout voir</button>'}</h2><div class="card">${rows}</div>`;
}

const BANK_SUGGEST = ['Boursorama', 'Revolut', 'N26', 'BNP Paribas', 'Société Générale', 'Crédit Agricole', 'LCL', 'Caisse d\'Épargne', 'Banque Populaire', 'Crédit Mutuel', 'La Banque Postale', 'CIC', 'MUFG', 'Mizuho', 'SMBC', 'Japan Post Bank', 'Wise', 'Liquide'];

// Sélecteur de banque : liste des banques déjà saisies + « nouvelle banque » (avec suggestions de noms).
function bankPicker(selected = '') {
  const bs = bankList(), none = !bs.length;
  return `<label>Banque où se trouve l'argent</label>
    ${none ? '' : `<select id="bp-sel"><option value="">Non précisée</option>${bs.map(b => `<option value="${esc(b)}" ${bankKey(b) === bankKey(selected) ? 'selected' : ''}>${esc(b)}</option>`).join('')}<option value="__new__">+ Nouvelle banque…</option></select>`}
    <input id="bp-new" aria-label="Nom de la banque" list="bank-suggest" placeholder="${none ? 'Choisis ou tape le nom de ta banque' : 'Nom de la nouvelle banque'}" style="display:${none ? 'block' : 'none'}">
    <datalist id="bank-suggest">${BANK_SUGGEST.map(b => `<option value="${esc(b)}">`).join('')}</datalist>`;
}
document.addEventListener('change', e => {
  if (e.target.id !== 'bp-sel') return;
  const inp = e.target.parentElement.querySelector('#bp-new'), nw = e.target.value === '__new__';
  inp.style.display = nw ? 'block' : 'none'; if (nw) inp.focus();
});
function readBankPicker() {
  const root = document.getElementById('sheet') || document;      // le formulaire ouvert passe avant l'onglet Réglages derrière
  const sel = root.querySelector('#bp-sel'), inp = root.querySelector('#bp-new');
  const typed = !sel || sel.value === '__new__';
  let bank = typed ? inp.value.trim() : sel.value;
  if (sel && sel.value === '__new__' && !bank) return { err: 'Indique le nom de la banque.' };
  return { bank: bankNames().get(bankKey(bank)) || bank || null };     // réutilise l'orthographe d'une banque déjà saisie
}

function savForm(sign) {
  const inn = sign > 0, last = (S.sav.moves[0]?.bank || '').trim();
  const el = sheet(`<h3>${inn ? 'Ajouter de l\'argent' : 'Retirer de l\'argent'}</h3>
    <label>Montant (€)</label><input id="s-amount" type="text" class="amt" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00"><p class="note" id="s-amount-eq" style="margin:-4px 0 8px"></p>
    <label>${inn ? 'D\'où vient cet argent ? *' : 'Pour quelle raison ? *'}</label>
    <input id="s-label" placeholder="${inn ? 'ex : bourse, job en Suisse, cadeau' : 'ex : nouveau téléphone, voyage'}">
    ${bankPicker(last)}
    <label>Date</label><input id="s-date" type="date" value="${ymd(new Date())}">
    <p class="err" id="s-err"></p>
    <div class="btns"><button class="sec" data-a="cancel">Annuler</button><button data-a="save">Enregistrer</button></div>`);
  el.onclick = async e => {
    const a = e.target.dataset.a;
    if (e.target === el || a === 'cancel') return closeSheet();
    if (a !== 'save') return;
    const amt = num(document.getElementById('s-amount').value);
    const label = document.getElementById('s-label').value.trim();
    const err = document.getElementById('s-err');
    if (!(amt > 0)) return (err.textContent = 'Indique un montant.');
    if (!label) return (err.textContent = inn ? "Indique d'où vient l'argent." : 'Indique la raison.');
    const b = readBankPicker(); if (b.err) return (err.textContent = b.err);
    e.target.disabled = true;
    const { error } = await sb.from('savings_moves').insert({ amount: sign * amt, label, bank: b.bank, moved_on: document.getElementById('s-date').value || ymd(new Date()) });
    if (error) { e.target.disabled = false; return (err.textContent = error.message); }
    closeSheet(); toast(inn ? 'Argent ajouté' : 'Argent retiré'); await refresh();
  };
}

// Changer la banque d'un mouvement déjà saisi.
function editBank(id) {
  const mv = S.sav.moves.find(x => x.id === id); if (!mv) return;
  const el = sheet(`<h3>Banque de « ${esc(mv.label)} »</h3>${bankPicker(mv.bank || '')}
    <p class="err" id="s-err"></p>
    <div class="btns"><button class="sec" data-a="cancel">Annuler</button><button data-a="save">Enregistrer</button></div>`);
  el.onclick = async e => {
    const a = e.target.dataset.a;
    if (e.target === el || a === 'cancel') return closeSheet();
    if (a !== 'save') return;
    const b = readBankPicker(); if (b.err) return (document.getElementById('s-err').textContent = b.err);
    e.target.disabled = true;
    const { error } = await sb.from('savings_moves').update({ bank: b.bank }).eq('id', id);
    if (error) { e.target.disabled = false; return (document.getElementById('s-err').textContent = error.message); }
    closeSheet(); toast('Banque mise à jour'); await refresh();
  };
}

/* ---------- Feuille de saisie ---------- */
function sheet(html, dirty = false) {
  closeSheet();
  const el = document.createElement('div'); el.className = 'sheet'; el.id = 'sheet';
  el.innerHTML = `<div role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  const box = el.firstElementChild, h = box.querySelector('h3');
  if (h) { h.id = 'sheet-t'; box.setAttribute('aria-labelledby', 'sheet-t'); }
  // Relie chaque texte à son champ (lecteurs d'écran, et toucher le texte place le curseur).
  box.querySelectorAll('label').forEach(l => {
    if (l.htmlFor || l.querySelector('input')) return;
    const n = l.nextElementSibling, f = n?.matches('input,select') ? n : n?.querySelector('input,select');
    if (f?.id) l.htmlFor = f.id;
  });
  // Erreur + boutons toujours visibles en bas de la fenêtre.
  const btns = [...box.children].filter(x => x.classList.contains('btns')).at(-1);
  if (btns) {
    const foot = document.createElement('div'), err = btns.previousElementSibling; foot.className = 'foot'; btns.before(foot);
    if (err?.classList.contains('err')) { err.setAttribute('role', 'alert'); foot.append(err); }
    foot.append(btns);
  }
  el.dirty = dirty; el.opener = document.activeElement;
  el.addEventListener('input', () => { el.dirty = true; });
  el.addEventListener('click', e => { if (e.target === el || e.target.dataset.a === 'cancel') { e.stopImmediatePropagation(); askClose(); } });
  document.body.appendChild(el); $app.inert = true; box.focus({ preventScroll: true });
  return el;
}
function closeSheet() {
  const el = document.getElementById('sheet'); if (!el) return;
  el.done?.(); el.remove(); $app.inert = false;
  if (el.opener?.isConnected) el.opener.focus({ preventScroll: true });
}
// Fermeture demandée par l'utilisateur : on ne perd pas une saisie sans prévenir.
function askClose() { const el = document.getElementById('sheet'); if (el && (!el.dirty || confirm('Abandonner cette saisie ?'))) closeSheet(); }

const withTimeout = (p, ms, msg) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(msg)), ms))]);

function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image illisible')); };
    img.src = url;
  });
}

// Réduit la photo (max 1600 px) en JPEG. Repli sur <img> si createImageBitmap échoue (HEIC, iOS).
async function receiptToJpeg(file, max = 1280) {
  let src;
  try { src = await withTimeout(createImageBitmap(file), 8000, 'bitmap'); }
  catch { src = await withTimeout(loadImage(file), 8000, 'image'); }
  const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
  const k = Math.min(1, max / Math.max(w, h));
  const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  const blob = await withTimeout(new Promise(r => cv.toBlob(r, 'image/jpeg', 0.7)), 8000, 'jpeg');
  if (!blob) throw new Error('jpeg');
  return blob;
}
const blobB64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); });

// Renvoie { path } si la photo est en ligne, { net: true } si le réseau a coupé.
async function uploadReceipt(blob, name = Date.now()) {
  const path = `${S.user.id}/${name}.jpg`;
  const { error } = await sb.storage.from('receipts').upload(path, blob, { contentType: 'image/jpeg' });
  if (!error || /exists|duplicate/i.test(error.message)) return { path };
  if (isNet(error.message)) return { path: null, net: true };
  toast('Photo non enregistrée : ' + error.message); return { path: null };
}

// Jeton de l'utilisateur : getSession() avec délai max, sinon lecture directe du stockage local.
async function accessToken() {
  try {
    const r = await withTimeout(sb.auth.getSession(), 4000, 'session');
    if (r.data.session) return r.data.session.access_token;
  } catch { /* repli ci-dessous */ }
  try { return JSON.parse(localStorage.getItem(`sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`)).access_token; }
  catch { return null; }
}

async function scan(blob) {
  const t0 = Date.now(); let step = 'jeton';
  try {
    const token = await accessToken();
    if (!token) return { error: 'session introuvable, reconnecte-toi' };
    step = 'encodage';
    const image = await withTimeout(blobB64(blob), 10000, 'encodage');
    step = `envoi ${Math.round(image.length / 1024)} Ko`;
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 40000);
    const r = await fetch(`${SUPABASE_URL}/functions/v1/scan-receipt`, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ image, mediaType: 'image/jpeg' }),
    });
    clearTimeout(t);
    const data = await r.json();
    return r.ok && !data.error ? data : { error: data.error || ('HTTP ' + r.status) };
  } catch (e) { return { error: `${e.name === 'AbortError' ? 'délai dépassé' : e.message} — étape : ${step}, ${Math.round((Date.now() - t0) / 1000)} s` }; }
}

// Sur l'accueil, on ajoute au jour affiché ; ailleurs, à aujourd'hui.
const addDate = () => (S.tab === 'home' && S.day) || ymd(new Date());
function pickAddType() {
  const el = sheet(`<h3>Ajouter</h3>
    <div class="btns" style="flex-direction:column">
      <button data-a="cam">${ico('camera', 20)} Photographier un ticket</button>
      <button class="sec" data-a="manual">${ico('pencil', 20)} Saisir une dépense</button>
      <button class="sec" data-a="extra">${ico('moneyin', 20)} Rentrée d'argent</button>
      <button class="sec" data-a="pick">${ico('image', 20)} Choisir une photo de ticket</button></div>`);
  el.onclick = e => {
    if (e.target === el) return closeSheet();
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'manual') return expenseForm({ date: addDate() });
    if (a === 'extra') return extraForm();
    document.getElementById(a === 'cam' ? 'cam' : 'pick').click();
  };
}

// Rentrée d'argent exceptionnelle (cadeau, remboursement, prime…) : une part va dans le budget, le reste dans les économies.
function extraForm() {
  const el = sheet(`<h3>Rentrée d'argent</h3>
    <label>Montant reçu (€)</label><input id="x-amount" type="text" class="amt" inputmode="decimal" autocomplete="off" placeholder="0,00"><p class="note" id="x-amount-eq" style="margin:-4px 0 8px"></p>
    <label>D'où vient cet argent ? *</label><input id="x-label" placeholder="ex : anniversaire, remboursement, prime">
    <label>Part mise de côté : <b id="x-pct">0 %</b></label>
    <input id="x-range" type="range" min="0" max="100" step="1" value="0" style="width:100%;accent-color:var(--acc);margin:4px 0 8px">
    <input id="x-saved" type="text" class="amt" inputmode="decimal" autocomplete="off" placeholder="ou un montant en €">
    <p class="note" id="x-split" style="margin:-4px 0 10px"></p>
    <div id="x-bank" style="display:none">${bankPicker((S.sav.moves[0]?.bank || '').trim())}</div>
    <label>Date</label><input id="x-date" type="date" value="${addDate()}">
    <p class="err" id="x-err"></p>
    <div class="btns"><button class="sec" data-a="cancel">Annuler</button><button data-a="save">Enregistrer</button></div>`);
  const $ = id => document.getElementById(id);
  const upd = () => {
    const t = num($('x-amount').value) || 0, sv = Math.min(t, num($('x-saved').value) || 0);
    $('x-split').textContent = t > 0 ? `${eur(t - sv)} dans ton budget · ${eur(sv)} dans ton épargne` : '';
    $('x-bank').style.display = sv > 0 ? 'block' : 'none';
  };
  // Curseur (pourcentage) et montant restent liés : modifier l'un met l'autre à jour.
  const fromPct = () => { const t = num($('x-amount').value) || 0, p = +$('x-range').value;
    $('x-pct').textContent = p + ' %'; $('x-saved').value = t > 0 && p ? String(Math.round(t * p) / 100).replace('.', ',') : ''; upd(); };
  $('x-range').addEventListener('input', fromPct);
  $('x-amount').addEventListener('input', fromPct);
  $('x-saved').addEventListener('input', () => {
    const t = num($('x-amount').value) || 0, sv = num($('x-saved').value) || 0, p = t > 0 ? Math.min(100, Math.round(sv / t * 100)) : 0;
    $('x-range').value = p; $('x-pct').textContent = p + ' %'; upd();
  });
  el.onclick = async e => {
    const a = e.target.dataset.a;
    if (e.target === el || a === 'cancel') return closeSheet();
    if (a !== 'save') return;
    const err = $('x-err'), total = num($('x-amount').value), label = $('x-label').value.trim();
    const saved = Math.round(Math.min(total || 0, num($('x-saved').value) || 0) * 100) / 100;
    if (!(total > 0)) return (err.textContent = 'Indique un montant.');
    if (!label) return (err.textContent = "Indique d'où vient l'argent.");
    if (!navigator.onLine) return (err.textContent = 'Pas de connexion : réessaie quand le réseau revient.');
    let bank = null;
    if (saved > 0) { const b = readBankPicker(); if (b.err) return (err.textContent = b.err); bank = b.bank; }
    e.target.disabled = true;
    const date = $('x-date').value || ymd(new Date());
    let moveId = null;
    if (saved > 0) {
      const r = await sb.from('savings_moves').insert({ amount: saved, label, bank, moved_on: date }).select('id').single();
      if (r.error) { e.target.disabled = false; return (err.textContent = r.error.message); }
      moveId = r.data.id;
    }
    const { error } = await sb.from('extra_income').insert({ amount: Math.round((total - saved) * 100) / 100, saved, label, received_on: date, savings_move_id: moveId });
    if (error) { if (moveId) await sb.from('savings_moves').delete().eq('id', moveId); e.target.disabled = false; return (err.textContent = error.message); }
    closeSheet(); toast('Rentrée ajoutée'); await refresh(); loadSavings();
  };
}

// Formulaire de dépense : la référence (à quoi ça a servi) est obligatoire.
const rateCache = {};
// Taux du jour affiché en « 1 € = X ¥ », rafraîchi à chaque lancement / retour dans l'app.
async function loadFx() {
  try {
    const [j, m] = await Promise.all([
      fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=JPY,USD,CHF').then(r => r.json()),
      fetch(MGA_URL('latest')).then(r => r.json()).catch(() => null),          // l'ariary n'est pas publié par la BCE
    ]);
    S.fx = { ...S.fx, date: j.date, ...j.rates, ...(m?.eur?.mga ? { MGA: m.eur.mga } : {}) }; localStorage.setItem('fx', JSON.stringify(S.fx));
    if (S.user && S.loaded && S.tab === 'home' && !document.getElementById('sheet')) render();
  } catch { /* hors-ligne : on garde le dernier taux connu */ }
}
const SYM = { JPY: '¥', USD: '$', CHF: 'CHF', MGA: 'Ar' };
const MGA_URL = d => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${d}/v1/currencies/eur.min.json`;
// Taux de change vers l'euro (BCE via frankfurter), au jour du ticket.
async function rateToEur(cur, date) {
  if (cur === 'EUR') return 1;
  const k = cur + date;
  if (rateCache[k]) return rateCache[k];
  if (cur === 'MGA') {                                   // ariary : taux du jour si publié, sinon le dernier
    for (const d of [date, 'latest']) {
      try { const j = await fetch(MGA_URL(d)).then(r => r.json()); if (j?.eur?.mga) return (rateCache[k] = 1 / j.eur.mga); } catch {}
    }
    return null;
  }
  try {
    const r = await fetch(`https://api.frankfurter.dev/v1/${date}?base=${cur}&symbols=EUR`);
    const j = await r.json();
    return (rateCache[k] = j.rates.EUR);
  } catch { return null; }
}

const badAmount = cur => (DEC[cur] === 0 ? `Montant pas clair : écris-le sans virgule, ex. 1200 ${LOCS[cur]}` : 'Montant pas clair : écris par exemple 1200,50');
// Taux du jour, ou à défaut le dernier connu (approx = date de ce taux).
async function bestRate(cur, date) {
  const r = await rateToEur(cur, date);
  return r ? { rate: r } : S.fx?.[cur] ? { rate: 1 / S.fx[cur], approx: S.fx.date } : null;
}

function expenseForm({ amount = '', currency = curMode(), label = '', store = '', date = ymd(new Date()), blob = null, source = 'manual', note = '', category = null, edit = null }) {
  const off0 = !!edit?.off_budget, bank0 = edit?.bank || '';
  let cat = category || guessCat(label, store), picked = !!category;
  const el = sheet(`<h3>${edit ? 'Modifier la dépense' : source === 'ticket' ? 'Vérifie le ticket' : 'Dépense'}</h3>
    ${note ? `<p class="note">${esc(note)}</p>` : ''}
    <label>Montant</label>
    <div style="display:flex;gap:8px"><input id="f-amount" type="text" class="amt" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00" value="${esc(amount)}">
    <select id="f-cur" aria-label="Monnaie" style="width:100px">${['EUR', 'JPY', 'MGA', 'USD', 'CHF'].map(c => `<option ${c === currency ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    <p class="note" id="f-conv" style="margin:-4px 0 10px"></p>
    <label>Référence — à quoi ça a servi ? *</label><input id="f-label" placeholder="ex : courses, métro, resto avec Léa" value="${esc(label)}">
    <label>Catégorie</label><div class="cats" id="f-cats" role="group" aria-label="Catégorie">${CATS.map(c => `<button type="button" data-cat="${c.k}" aria-pressed="${c.k === cat}" class="${c.k === cat ? 'on' : ''}">${ico(c.k, 17)} ${c.n}</button>`).join('')}</div>
    ${source === 'ticket' || store ? `<label>Magasin</label>` : ''}<input id="f-store" value="${esc(store)}" ${source === 'ticket' || store ? '' : 'type="hidden"'}>
    <label for="f-date">Date${date !== ymd(new Date()) && !edit ? ` · ${dayLabel(date)}, pas aujourd'hui` : ''}</label><input id="f-date" type="date" value="${esc(date)}">
    <label style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:15px;margin:2px 0 10px"><input type="checkbox" id="f-off" ${off0 ? 'checked' : ''} style="width:22px;height:22px;margin:0"> Hors budget (payé avec mon épargne)</label>
    ${bankList().length ? `<div id="f-bankbox" style="display:${off0 ? 'block' : 'none'}"><label>Quelle banque ?</label><select id="f-bank"><option value="">Non précisée</option>${bankList().map(b => `<option value="${esc(b)}" ${bankKey(b) === bankKey(bank0) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></div>` : ''}
    <p class="err" id="f-err"></p>
    <div class="btns"><button class="sec" data-a="cancel">Annuler</button><button data-a="save">Enregistrer</button></div>`, !!blob);
  const val = id => document.getElementById(id).value;
  const showCat = () => document.querySelectorAll('#f-cats button').forEach(b => { const on = b.dataset.cat === cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const updConv = async () => {
    const cur = val('f-cur'), a = num(val('f-amount'), cur), box = document.getElementById('f-conv');
    // Le bouton répète le montant compris par l'app : on voit tout de suite une erreur de monnaie ou de virgule.
    el.querySelector('[data-a="save"]').textContent = a > 0 ? 'Enregistrer ' + money(a, cur) : 'Enregistrer';
    if (cur === 'EUR' || !(a > 0)) return (box.textContent = val('f-amount') && isNaN(a) ? badAmount(cur) : '');
    const r = await bestRate(cur, val('f-date') || ymd(new Date()));
    if (!el.isConnected || cur !== val('f-cur') || a !== num(val('f-amount'), cur)) return;      // la saisie a changé entre-temps
    box.textContent = r ? `≈ ${eurX(a * r.rate)} · 1 € = ${(1 / r.rate).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${SYM[cur] || cur}${r.approx ? ` · dernier taux connu (${dayLabel(r.approx)})` : ''}` : 'Taux indisponible';
  };
  ['f-amount', 'f-cur', 'f-date'].forEach(id => document.getElementById(id).addEventListener('input', updConv));
  document.getElementById('f-label').addEventListener('input', () => { if (!picked) { cat = guessCat(val('f-label'), val('f-store')); showCat(); } });
  document.getElementById('f-off').addEventListener('change', e => { const b = document.getElementById('f-bankbox'); if (b) b.style.display = e.target.checked ? 'block' : 'none'; });
  updConv();
  el.onclick = async e => {
    if (e.target.dataset.cat) { cat = cat === e.target.dataset.cat ? null : e.target.dataset.cat; picked = true; return showCat(); }
    if (e.target === el || e.target.dataset.a === 'cancel') return closeSheet();
    if (e.target.dataset.a !== 'save') return;
    const cur = val('f-cur');
    const orig = num(val('f-amount'), cur);
    const lbl = val('f-label').trim();
    const err = document.getElementById('f-err');
    const bad = (id, m) => { err.textContent = m; document.getElementById(id).focus(); };
    if (!(orig > 0)) return bad('f-amount', val('f-amount') && isNaN(orig) ? badAmount(cur) : 'Indique un montant.');
    if (!lbl) return bad('f-label', 'La référence est obligatoire.');
    e.target.disabled = true;
    const spent_on = val('f-date') || ymd(new Date());
    let amt;
    // Modification sans changer montant / monnaie / date : on garde le montant en € déjà enregistré.
    if (edit && orig === +(edit.original_amount ?? edit.amount) && cur === (edit.original_currency || 'EUR') && spent_on === edit.spent_on) amt = +edit.amount;
    else {
      const rate = (await bestRate(cur, spent_on))?.rate;
      if (!rate) { e.target.disabled = false; return (err.textContent = 'Taux de change indisponible, réessaie ou saisis en €.'); }
      amt = Math.round(orig * rate * 100) / 100;
    }
    if (!(amt > 0)) { e.target.disabled = false; return (err.textContent = 'Montant trop petit.'); }
    const fields = {
      amount: amt, label: lbl, store: val('f-store').trim() || null, spent_on, category: cat,
      original_amount: cur === 'EUR' ? null : orig, original_currency: cur === 'EUR' ? null : cur,
      off_budget: document.getElementById('f-off').checked,
      bank: (document.getElementById('f-off').checked && document.getElementById('f-bank')?.value) || null,
    };
    if (edit) {
      if (getQ().some(x => x.id === edit.id)) { setQ(getQ().map(x => x.id === edit.id ? { ...x, ...fields } : x)); closeSheet(); toast('Dépense modifiée'); return render(); }
      if (!navigator.onLine) { e.target.disabled = false; return (err.textContent = 'Pas de connexion : réessaie quand le réseau revient.'); }
      const { error } = await sb.from('expenses').update(fields).eq('id', edit.id);
      if (error) { e.target.disabled = false; return (err.textContent = error.message); }
      closeSheet(); toast('Dépense modifiée'); return refresh();
    }
    const rec = { id: uid(), source, ...fields };
    const queue = async () => {
      const item = { ...rec, receipt_path: rec.receipt_path || null };
      let photo = '';
      if (blob && !item.receipt_path) {
        // La photo attend aussi sur le téléphone ; si la place manque, on le dit.
        try { setQ([...getQ(), { ...item, _photo: 'data:image/jpeg;base64,' + await blobB64(blob) }]); photo = ' avec sa photo'; }
        catch { setQ([...getQ(), item]); photo = ' sans la photo, garde ton ticket'; }
      } else setQ([...getQ(), item]);
      closeSheet(); toast(`En attente de réseau${photo}`); render();
    };
    if (!navigator.onLine) return queue();
    if (blob) { const up = await uploadReceipt(blob, rec.id); if (up.net) return queue(); rec.receipt_path = up.path; }
    else rec.receipt_path = null;
    const { error } = await sb.from('expenses').insert(rec);
    if (error) { if (isNet(error.message)) return queue(); e.target.disabled = false; return (err.textContent = error.message); }
    closeSheet(); toast(spent_on === ymd(new Date()) ? 'Dépense ajoutée' : 'Dépense ajoutée au ' + dayLabel(spent_on)); await refresh();
  };
}
const editExpense = id => {
  const e = allExp().find(x => x.id === id); if (!e) return;
  expenseForm({ amount: String(e.original_amount ?? e.amount).replace('.', ','), currency: e.original_currency || 'EUR', label: e.label, store: e.store || '',
    date: e.spent_on, source: e.source, category: e.category, edit: e });
};

async function handlePhoto(file) {
  if (!file) return;
  const el = sheet('<h3>Lecture du ticket…</h3><p class="note">Quelques secondes.</p><div class="btns"><button class="sec" data-a="cancel">Annuler</button><button class="sec" data-a="hand">Saisir à la main</button></div>');
  let blob = null;
  el.onclick = e => { if (e.target.dataset.a === 'hand') expenseForm({ blob, source: blob ? 'ticket' : 'manual' }); };
  try {
    blob = await receiptToJpeg(file);
    const r = await scan(blob);
    if (!el.isConnected) return;                              // lecture abandonnée : on ne remplace pas ce qui est à l'écran
    if (r && r.total) {
      const known = !!LOCS[r.currency];
      expenseForm({ amount: String(r.total).replace('.', ','), ...(known ? { currency: r.currency } : { note: 'Monnaie non reconnue : vérifie-la.' }), label: r.label || '', store: r.store || '', category: r.category || null, date: r.date && r.date <= ymd(new Date()) ? r.date : ymd(new Date()), blob, source: 'ticket' });
    } else {
      expenseForm({ blob, source: 'ticket', note: `Lecture automatique impossible (${r?.error || 'ticket illisible'}) : saisis le montant à la main.` });
    }
  } catch (e) { if (el.isConnected) expenseForm({ source: 'manual', note: `Photo non lue (${e.message}) : saisis la dépense à la main.` }); }
}

// Charges fixes / revenus. Chaque changement s'applique « à partir d'une date » : le passé ne bouge pas.
const defaultFrom = () => (S.month === thisMonth() ? ymd(new Date()) : S.month);
const monthEndOf = () => { const m = parse(S.month); return ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0)); };
const dateField = (id, val, label) => `<label>${label}</label><input id="${id}" type="date" value="${val}" min="${S.month}" max="${monthEndOf()}">`;

function lineForm(tbl, row = {}) {
  const isFixed = tbl === 'fixed_expenses';
  const el = sheet(`<h3>${row.id ? 'Modifier' : isFixed ? 'Nouvelle charge / facture' : 'Nouveau revenu'}</h3>
    <label>Nom</label><input id="l-label" value="${esc(row.label || '')}" placeholder="${isFixed ? 'ex : Internet, Assurance' : 'ex : Job, Aide'}">
    <label>Montant (€)</label><input id="l-amount" type="text" class="amt" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="0,00" value="${esc(row.amount ?? '')}"><p class="note" id="l-amount-eq" style="margin:-4px 0 8px"></p>
    ${dateField('l-from', row.id ? defaultFrom() : S.month, row.id ? 'Nouveau montant à partir du' : 'À partir du')}
    ${isFixed && !row.id ? `<button class="sec" data-a="photo" style="width:100%;margin-bottom:10px">${ico('camera', 20)} Photographier la facture (lit le montant)</button><p class="note" id="l-ph"></p>` : ''}
    <p class="err" id="l-err"></p>
    <div class="btns"><button class="sec" data-a="cancel">Annuler</button><button data-a="save">Enregistrer</button></div>`);
  let blob = null;
  const input = document.getElementById('pick');
  const onFile = async () => {
    const f = input.files[0]; input.value = ''; input.onchange = null; if (!f) return;
    const ph = document.getElementById('l-ph'), am = document.getElementById('l-amount'), nm = document.getElementById('l-label');
    ph.textContent = 'Lecture…'; el.dirty = true;
    try { blob = await receiptToJpeg(f); } catch { ph.textContent = 'Photo non lue, saisis le montant.'; return; }
    const r = await scan(blob);
    if (!el.isConnected) return;
    if (!r?.total) ph.textContent = 'Photo jointe, saisis le montant.';
    else {
      // Le champ est en euros : sans conversion sûre, on le laisse vide plutôt que d'y mettre des yens.
      const known = !!LOCS[r.currency], c = known && await bestRate(r.currency, r.date || ymd(new Date()));
      if (!el.isConnected) return;
      const read = known ? money(r.total, r.currency) : r.total + ' (monnaie non reconnue)';
      am.value = c ? String(Math.round(r.total * c.rate * 100) / 100).replace('.', ',') : '';
      am.dispatchEvent(new Event('input', { bubbles: true }));
      ph.textContent = !c ? `${read} lus, conversion indisponible : saisis le montant en euros.`
        : `${read} lus${r.currency === 'EUR' ? '' : ' ≈ ' + eurX(r.total * c.rate)}${c.approx ? ' (dernier taux connu)' : ''} : vérifie le montant.`;
    }
    if (r && !nm.value) nm.value = r.store || r.label || '';
  };
  el.done = () => { input.onchange = null; };
  el.onclick = async e => {
    const a = e.target.dataset.a;
    if (e.target === el || a === 'cancel') { input.onchange = null; return closeSheet(); }
    if (a === 'photo') { input.onchange = onFile; return input.click(); }
    if (a !== 'save') return;
    input.onchange = null;
    const label = document.getElementById('l-label').value.trim();
    const amount = num(document.getElementById('l-amount').value);
    const from = document.getElementById('l-from').value || (row.id ? defaultFrom() : S.month);
    if (!label || !(amount >= 0)) return (document.getElementById('l-err').textContent = 'Nom et montant requis.');
    e.target.disabled = true;
    let res;
    if (row.id) {
      const own = row.starts_on || S.month;                       // début réel de cette ligne
      if (Number(row.amount) === amount || from <= own) res = await sb.from(tbl).update({ label, amount }).eq('id', row.id);
      else {                                                        // on clôt l'ancienne ligne et on en ouvre une nouvelle
        res = await sb.from(tbl).update({ ends_on: from }).eq('id', row.id);
        if (!res.error) res = await sb.from(tbl).insert({ label, amount, month: S.month, starts_on: from, ends_on: row.ends_on });
      }
    } else {
      const rec = { label, amount, month: S.month, starts_on: from > S.month ? from : null };
      if (isFixed && blob) rec.receipt_path = (await uploadReceipt(blob)).path;
      res = await sb.from(tbl).insert(rec);
    }
    if (res.error) { e.target.disabled = false; return (document.getElementById('l-err').textContent = res.error.message); }
    closeSheet(); await refresh();
  };
}

function deleteLine(tbl, row) {
  const el = sheet(`<h3>Supprimer « ${esc(row.label)} »</h3>
    ${dateField('d-from', defaultFrom(), 'Tu ne l\'as plus à partir du')}
    <div class="btns"><button class="sec" data-a="cancel">Annuler</button><button data-a="ok">Supprimer</button></div>`);
  el.onclick = async e => {
    const a = e.target.dataset.a;
    if (e.target === el || a === 'cancel') return closeSheet();
    if (a !== 'ok') return;
    const from = document.getElementById('d-from').value || defaultFrom();
    e.target.disabled = true;
    const res = from <= (row.starts_on || S.month)
      ? await sb.from(tbl).delete().eq('id', row.id)
      : await sb.from(tbl).update({ ends_on: from }).eq('id', row.id);
    if (res.error) { e.target.disabled = false; return toast('Erreur : ' + res.error.message); }
    closeSheet(); toast('Supprimé'); await refresh();
  };
}

/* ---------- Actions ---------- */
async function refresh(month) { await load(month); if (S.tab === 'recap') await loadRecap(); if (S.tab === 'sav') await loadSavings(); render(); }

// Graphique : jour choisi au toucher, en glissant le doigt, ou avec les flèches du clavier.
function showBar(x) {
  document.querySelectorAll('#chart [data-b]').forEach(r => r.classList.toggle('sel', r.dataset.b === x.date));
  document.getElementById('barinfo').innerHTML = `${dayLabel(x.date)} : <b class="${cls(x.avail)}">${signed(x.avail)}</b> en fin de journée · dépensé ${eur(x.spent)}`;
}
document.addEventListener('touchmove', e => {
  const ch = e.target.closest?.('#chart'); if (!ch) return;
  const px = e.touches[0].clientX, hit = [...ch.querySelectorAll('[data-bar]')].find(r => { const b = r.getBoundingClientRect(); return px >= b.left && px < b.right; });
  const x = hit && !ch.querySelector(`[data-b="${hit.dataset.bar}"].sel`) && calc().series.find(z => z.date === hit.dataset.bar);
  if (x) showBar(x);
}, { passive: true });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('sheet')) return askClose();
  if (e.target.id !== 'chart' || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const ser = calc().series, i = ser.findIndex(z => z.date === document.querySelector('#chart .sel')?.dataset.b), x = ser[i + (e.key === 'ArrowLeft' ? -1 : 1)];
  if (x) { e.preventDefault(); showBar(x); }
});

// Suppression : on n'annonce « supprimé » que si le serveur l'a confirmé.
async function remove(tbl, id) {
  const { error } = navigator.onLine ? await sb.from(tbl).delete().eq('id', id) : { error: { message: 'network' } };
  if (error) toast(isNet(error.message) ? "Pas de connexion : rien n'a été supprimé" : 'Suppression impossible : ' + error.message);
  return !error;
}
// Nouveau compte en cours de mois : revenus et charges ne comptent qu'à partir d'aujourd'hui.
async function restartToday() {
  const today = ymd(new Date());
  for (const tbl of ['income', 'fixed_expenses']) {
    const { error } = await sb.from(tbl).update({ starts_on: today }).eq('month', S.month).or('starts_on.is.null,starts_on.lt.' + today);
    if (error) { toast('Erreur : ' + error.message); return refresh(); }
  }
  toast("Budget compté à partir d'aujourd'hui"); return refresh();
}

document.addEventListener('click', async e => {
  const bar = e.target.closest('[data-bar]');
  if (bar && S.user) {
    const x = calc().series.find(z => z.date === bar.dataset.bar);
    if (x) showBar(x);
    return;
  }
  const t = e.target.closest('button,[data-openmonth],[data-bank],[data-edit],[data-editbank],[data-exp]'); if (!t || !S.user) return;
  const d = t.dataset;
  if (d.tab) {
    S.tab = d.tab; render();                                   // affichage immédiat avec les données déjà en mémoire
    if (d.tab === 'recap') await loadRecap(); else if (d.tab === 'sav') await loadSavings(); else if (d.tab === 'set') await loadPush(); else return;
    if (S.tab === d.tab && !document.getElementById('sheet')) render();
    return;
  }
  if (d.bank !== undefined) { const k = d.bank === '__none__' ? '' : d.bank; S.bankFilter = S.bankFilter === k ? null : k; return render(); }
  if (d.act === 'bankclear') { S.bankFilter = null; return render(); }
  if (d.exp && t.tagName !== 'BUTTON') return editExpense(d.exp);
  if (d.act === 'saverules') return saveRules();
  if (d.act === 'setcur') { localStorage.setItem('cur', d.cur); return render(); }
  if (d.act === 'password') return passwordForm();
  if (d.act === 'pushtest') return pushTest();
  if (d.act === 'togglemonth') { S.showMonth = !S.showMonth; return render(); }
  if (d.act === 'today') return refresh(thisMonth());
  if (d.act === 'keepstart') { localStorage.setItem('start:' + S.user.id, '1'); return render(); }
  if (d.act === 'restart') { t.disabled = true; return restartToday(); }
  if (d.delextra && confirm('Supprimer cette rentrée ? La part mise de côté sera aussi retirée de l\'épargne.')) {
    const x = S.extras.find(r => r.id === d.delextra);
    if (!await remove('extra_income', d.delextra)) return;
    if (!x?.savings_move_id || await remove('savings_moves', x.savings_move_id)) toast('Supprimée');
    else toast("Rentrée supprimée, mais pas la part mise de côté : retire-la dans Épargne");
    await refresh(); return loadSavings();
  }
  if (d.editbank) return editBank(d.editbank);
  if (d.act === 'savin') return savForm(1);
  if (d.act === 'savout') return savForm(-1);
  if (d.delsav && confirm('Supprimer ce mouvement ?')) { if (!await remove('savings_moves', d.delsav)) return; toast('Supprimé'); return refresh(); }
  if (d.act === 'add') return pickAddType();
  if (d.act === 'cur') { localStorage.setItem('cur', curMode() === 'EUR' ? 'LOC' : 'EUR'); return render(); }
  if (d.act === 'logout') return sb.auth.signOut();
  if (d.act === 'prev' || d.act === 'next') return refresh(shiftMonth(S.month, d.act === 'prev' ? -1 : 1));
  if (d.act === 'dprev') return go(-1);
  if (d.act === 'dnext') return go(1);
  if (d.act === 'addfixed') return lineForm('fixed_expenses');
  if (d.act === 'addincome') return lineForm('income');
  if (d.openmonth) return refresh(d.openmonth);
  if (d.delexp && confirm('Supprimer cette dépense ?')) {
    if (getQ().some(x => x.id === d.delexp)) { setQ(getQ().filter(x => x.id !== d.delexp)); toast('Supprimée'); return render(); }
    if (!await remove('expenses', d.delexp)) return;
    toast('Supprimée'); return refresh(); }
  if (d.del) { const [tbl, id] = d.del.split(':'); const row = (tbl === 'income' ? S.income : S.fixed).find(r => r.id === id); return row && deleteLine(tbl, row); }
  if (d.edit) { const [tbl, id] = d.edit.split(':'); const row = (tbl === 'income' ? S.income : S.fixed).find(r => r.id === id); return lineForm(tbl, row); }
  if (d.receipt) {
    const { data, error } = await sb.storage.from('receipts').createSignedUrl(d.receipt, 120);
    if (error) return toast('Photo introuvable');
    const el = sheet(`<img src="${data.signedUrl}" style="width:100%;border-radius:12px"><div class="btns" style="margin-top:12px"><button class="sec" data-a="x">Fermer</button></div>`);
    el.onclick = ev => { if (ev.target === el || ev.target.dataset.a) closeSheet(); };
  }
});

document.getElementById('cam').onchange = ev => { const f = ev.target.files[0]; ev.target.value = ''; closeSheet(); handlePhoto(f); };
document.getElementById('pick').addEventListener('change', ev => {
  if (ev.target.onchange) return; // utilisé par le formulaire de facture
  const f = ev.target.files[0]; ev.target.value = ''; closeSheet(); handlePhoto(f);
});

/* ---------- Démarrage ---------- */
// Important : ne jamais appeler la base (await) directement dans ce callback, sinon supabase-js se bloque.
sb.auth.onAuthStateChange((_ev, session) => {
  const was = S.user?.id, first = !S.ready; S.ready = true; S.user = session?.user ?? null;
  if (!first && S.user?.id === was) return;
  setTimeout(async () => {
    S.loaded = false;
    if (S.user) {
      S.month = thisMonth(); S.day = null; loadFx();
      if (hydrate()) { S.loaded = true; render(); }          // affichage instantané des dernières données
      const sv = loadSavings(); await load(); S.loaded = true; render(); sv.then(() => { if (S.tab === 'sav') render(); });
      return;
    }
    for (const k of Object.keys(localStorage)) if (k.startsWith('c:')) localStorage.removeItem(k);
    render();
  }, 0);
});
document.addEventListener('input', e => {
  if (e.target.id !== 's-range') return;
  const p = +e.target.value, inc = S.income.filter(r => activeOn(r, ymd(new Date()))).reduce((t, r) => t + +r.amount, 0);
  document.getElementById('s-pct').textContent = p + ' %';
  document.getElementById('s-pcte').textContent = inc ? '≈ ' + eur(inc * p / 100) : '';
  document.getElementById('s-pbank').style.display = p ? 'block' : 'none';
});
// Balayage : de gauche à droite = jour précédent, de droite à gauche = jour suivant.
let tx = 0, ty = 0;
$app.addEventListener('touchstart', e => { const t = e.changedTouches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
$app.addEventListener('touchend', e => {
  if (S.tab !== 'home' || !S.user || document.getElementById('sheet')) return;
  const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? -1 : 1);
}, { passive: true });

window.addEventListener('online', () => { if (S.user) refresh(); });
window.addEventListener('offline', () => { if (S.user && !document.getElementById('sheet')) render(); });
// Au retour dans l'app (ex : changement de jour), on recalcule.
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.user) { loadFx(); refresh(); } });
// Mise à jour automatique : on vérifie à chaque lancement et on recharge dès qu'une nouvelle version prend la main.
// Mise à jour : écran « Mise à jour » avec barre de progression, puis rechargement automatique (une seule fois).
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;      // false = toute première installation : rien à afficher
  let overlay = null, reloading = false;
  const showUpdate = () => {
    if (overlay || !had) return;
    overlay = document.createElement('div'); overlay.id = 'upd';
    overlay.innerHTML = '<div class="updbox"><b>Mise à jour…</b><div class="bar"><i id="updbar" style="width:6%"></i></div><small>Ne ferme pas l\'app</small></div>';
    document.body.appendChild(overlay);
    setTimeout(() => { if (!reloading) { overlay?.remove(); overlay = null; } }, 25000);   // sécurité si le réseau coupe
  };
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data?.type !== 'progress') return;
    showUpdate();
    const b = document.getElementById('updbar'); if (b) b.style.width = Math.max(6, Math.round(100 * e.data.done / e.data.total)) + '%';
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; const b = document.getElementById('updbar'); if (b) b.style.width = '100%'; setTimeout(() => location.reload(), 150); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    r.addEventListener('updatefound', showUpdate);
    r.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
}
