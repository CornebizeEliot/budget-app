// Calcul du budget avec report. Dates = chaînes locales "YYYY-MM-DD".
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5); // b - a
const sum = (xs, f = x => x.amount) => xs.reduce((t, x) => t + Number(f(x)), 0);

// Une ligne (revenu / charge) s'applique à partir de starts_on (inclus) jusqu'à ends_on (exclu). null = tout le mois.
export const activeOn = (row, d) => (!row.starts_on || row.starts_on <= d) && (!row.ends_on || d < row.ends_on);

// Le budget tient déjà compte du pourcentage épargné sur les revenus.
export const monthAvailable = (budget, spent, swept = 0) => budget - spent - swept;

/**
 * Modèle « solde cumulé » : chaque jour ajoute sa limite journalière au solde.
 * La limite d'un jour = (revenus − charges − épargne automatique applicables CE jour-là) / nombre de jours du mois.
 * Modifier ou supprimer une charge (ou une règle d'épargne) à partir d'une date ne change donc JAMAIS les jours déjà passés.
 * Solde du jour = solde reporté + limite du jour + rentrées du jour − dépenses du jour.
 * Règle « sweep » : à la fin de chaque journée terminée, un solde positif part dans les économies (le report repart de 0).
 *
 * month: "YYYY-MM-01", today: "YYYY-MM-DD", income/fixed: [{amount, starts_on?, ends_on?}],
 * expenses: [{spent_on, amount}], extras: rentrées exceptionnelles [{received_on, amount}] ajoutées au solde le jour reçu,
 * rules: [{kind: 'pct'|'sweep', value, starts_on, ends_on}], sel: jour affiché (par défaut aujourd'hui, ou le dernier jour d'un mois passé).
 */
export function compute(month, today, income, fixed, expenses, sel, extras = [], rules = []) {
  const m = parse(month);
  const monthEnd = ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0));
  const nDays = daysBetween(month, monthEnd) + 1;
  const idx = d => daysBetween(month, d) + 1;
  const pctOn = d => { const r = rules.find(x => x.kind === 'pct' && activeOn(x, d)); return r ? Number(r.value) / 100 : 0; };
  const sweepOn = d => rules.some(x => x.kind === 'sweep' && activeOn(x, d));
  const on = d => sum(expenses.filter(e => e.spent_on === d));
  const gOn = d => sum(extras.filter(x => x.received_on === d));

  const current = today >= month && today <= monthEnd;
  const lastDay = current ? today : (today < month ? month : monthEnd); // dernier jour consultable

  // Jour par jour : limite, part épargnée, solde avant / après mise de côté du reste.
  const dates = [null], dailyArr = [0], saveArr = [0], net = [0], pre = [0], post = [0], swept = [0];
  for (let i = 1; i <= nDays; i++) {
    const d = addDays(month, i - 1), inc = sum(income.filter(r => activeOn(r, d)));
    saveArr[i] = pctOn(d) * inc / nDays;
    dailyArr[i] = (inc - sum(fixed.filter(r => activeOn(r, d)))) / nDays - saveArr[i];
    net[i] = dailyArr[i] + gOn(d) - on(d);
    pre[i] = post[i - 1] + net[i];
    swept[i] = d < today && sweepOn(d) && pre[i] > 0 ? pre[i] : 0;    // seulement les journées terminées
    post[i] = pre[i] - swept[i];
    dates[i] = d;
  }
  const range = (a, b, arr) => { let t = 0; for (let k = a; k <= b; k++) t += arr[k]; return t; };
  const extraTotal = sum(extras);
  const budget = range(1, nDays, dailyArr) + extraTotal;
  const spent = sum(expenses);

  const series = [];
  for (let i = 1; i <= idx(lastDay); i++) series.push({ date: dates[i], avail: pre[i], spent: on(dates[i]), swept: swept[i] });

  const day = sel && sel >= month && sel <= lastDay ? sel : lastDay;
  const i = idx(day);
  const carry = post[i - 1];                                    // solde reporté des jours précédents
  const spentDay = on(day), gainDay = gOn(day);
  const availEnd = pre[i];                                      // solde à la fin de ce jour
  const sweptTotal = range(1, nDays, swept);
  const remaining = monthAvailable(budget, spent, sweptTotal);
  const nextDay = d => (d < lastDay ? addDays(d, 1) : null);
  const prevDay = d => (d > month ? addDays(d, -1) : null);

  // Semaine (lundi → dimanche) qui contient le jour affiché, limitée au mois.
  const dow = (parse(day).getDay() + 6) % 7;
  const mon = addDays(day, -dow), sun = addDays(mon, 6);
  const ws = mon < month ? month : mon, we = sun > monthEnd ? monthEnd : sun;
  const weekDays = daysBetween(ws, we) + 1;
  const weekLeft = post[idx(we)];                              // après les restes déjà épargnés
  const weekAllow = range(idx(ws), idx(we), dailyArr) + sum(extras.filter(x => x.received_on >= ws && x.received_on <= we));

  return {
    // revenus / charges applicables le jour affiché
    totalIncome: sum(income.filter(r => activeOn(r, day))), totalFixed: sum(fixed.filter(r => activeOn(r, day))),
    budget, spent, remaining, monthEnd, nDays, daily: dailyArr[i], current, series,
    tomorrow: i < nDays ? post[i] + dailyArr[i + 1] + gOn(dates[i + 1]) : null,   // disponible demain, avant tout achat
    day, carry, spentDay, gainDay, extraTotal, availEnd, prev: prevDay(day), next: nextDay(day),
    daysLeft: current ? daysBetween(today, monthEnd) + 1 : 0,
    weekLeft, weekAllow, weekDays, weekEnd: we,
    // épargne automatique : % des revenus (prévu sur le mois / déjà mis de côté) et restes des journées mis de côté
    pctDay: pctOn(day), saveMonth: range(1, nDays, saveArr), saved: range(1, idx(lastDay), saveArr), swept: sweptTotal,
  };
}
