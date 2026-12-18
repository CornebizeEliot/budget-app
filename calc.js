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

/**
 * Modèle « solde cumulé » : chaque jour ajoute sa limite journalière au solde.
 * La limite d'un jour = (revenus − charges applicables CE jour-là) / nombre de jours du mois.
 * Modifier ou supprimer une charge à partir d'une date ne change donc JAMAIS les jours déjà passés.
 * Solde du jour = somme des limites jusqu'à ce jour − tout ce qui a été dépensé jusqu'à ce jour.
 *
 * month: "YYYY-MM-01", today: "YYYY-MM-DD", income/fixed: [{amount, starts_on?, ends_on?}],
 * expenses: [{spent_on, amount}], extras: rentrées exceptionnelles [{received_on, amount}] ajoutées au solde le jour reçu,
 * sel: jour affiché (par défaut aujourd'hui, ou le dernier jour d'un mois passé).
 */
export function compute(month, today, income, fixed, expenses, sel, extras = []) {
  const m = parse(month);
  const monthEnd = ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0));
  const nDays = daysBetween(month, monthEnd) + 1;
  const idx = d => daysBetween(month, d) + 1;

  // Limite de chaque jour et cumul (cum[i] = somme des limites des i premiers jours).
  const dailyArr = [0], cum = [0];
  for (let i = 1; i <= nDays; i++) {
    const d = addDays(month, i - 1);
    const dl = (sum(income.filter(r => activeOn(r, d))) - sum(fixed.filter(r => activeOn(r, d)))) / nDays;
    dailyArr[i] = dl; cum[i] = cum[i - 1] + dl;
  }
  const gThrough = d => sum(extras.filter(x => x.received_on <= d));
  const gBefore = d => sum(extras.filter(x => x.received_on < d));
  const extraTotal = sum(extras);
  const budget = cum[nDays] + extraTotal;
  const spent = sum(expenses);
  const remaining = budget - spent;

  const current = today >= month && today <= monthEnd;
  const lastDay = current ? today : (today < month ? month : monthEnd); // dernier jour consultable
  const through = d => sum(expenses.filter(e => e.spent_on <= d));
  const before = d => sum(expenses.filter(e => e.spent_on < d));
  const on = d => sum(expenses.filter(e => e.spent_on === d));

  // Solde de fin de journée pour chaque jour déjà vécu (sert au graphique).
  const series = [];
  for (let i = 1, d = month; d <= lastDay; i++, d = addDays(d, 1)) series.push({ date: d, avail: cum[i] + gThrough(d) - through(d), spent: on(d) });

  const day = sel && sel >= month && sel <= lastDay ? sel : lastDay;
  const i = idx(day);
  const carry = cum[i - 1] + gBefore(day) - before(day);                       // solde reporté des jours précédents
  const spentDay = on(day);
  const gainDay = gThrough(day) - gBefore(day);
  const availEnd = carry + dailyArr[i] + gainDay - spentDay;              // solde à la fin de ce jour
  const nextDay = d => (d < lastDay ? addDays(d, 1) : null);
  const prevDay = d => (d > month ? addDays(d, -1) : null);

  // Semaine (lundi → dimanche) qui contient le jour affiché, limitée au mois.
  const dow = (parse(day).getDay() + 6) % 7;
  const mon = addDays(day, -dow), sun = addDays(mon, 6);
  const ws = mon < month ? month : mon, we = sun > monthEnd ? monthEnd : sun;
  const weekDays = daysBetween(ws, we) + 1;
  const weekLeft = cum[idx(we)] + gThrough(we) - through(day);                 // disponible d'ici dimanche
  const weekAllow = cum[idx(we)] - cum[idx(ws) - 1] + gThrough(we) - gBefore(ws);

  return {
    // revenus / charges applicables le jour affiché
    totalIncome: sum(income.filter(r => activeOn(r, day))), totalFixed: sum(fixed.filter(r => activeOn(r, day))),
    budget, spent, remaining, monthEnd, nDays, daily: dailyArr[i], current, series,
    day, carry, spentDay, gainDay, extraTotal, availEnd, prev: prevDay(day), next: nextDay(day),
    daysLeft: current ? daysBetween(today, monthEnd) + 1 : 0,
    weekLeft, weekAllow, weekDays,
  };
}
