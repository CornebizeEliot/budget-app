// Calcul du budget avec report. Dates = chaînes locales "YYYY-MM-DD".
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5); // b - a
const sum = (xs, f = x => x.amount) => xs.reduce((t, x) => t + Number(f(x)), 0);

/**
 * Modèle « solde cumulé » : chaque jour du mois ajoute la limite journalière (budget / nb de jours).
 * Le solde du jour = limite × (n° du jour) − tout ce qui a été dépensé jusqu'à ce jour.
 * Une dette d'hier reste donc sur aujourd'hui, et ce qui n'est pas dépensé s'ajoute aux jours suivants.
 *
 * month: "YYYY-MM-01", today: "YYYY-MM-DD", income/fixed: [{amount}], expenses: [{spent_on, amount}]
 * sel: jour affiché (par défaut aujourd'hui, ou le dernier jour pour un mois passé).
 */
export function compute(month, today, income, fixed, expenses, sel) {
  const m = parse(month);
  const monthEnd = ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0));
  const nDays = daysBetween(month, monthEnd) + 1;
  const totalIncome = sum(income), totalFixed = sum(fixed);
  const budget = totalIncome - totalFixed;
  const spent = sum(expenses);
  const remaining = budget - spent;
  const daily = budget / nDays;

  const current = today >= month && today <= monthEnd;
  const lastDay = current ? today : (today < month ? month : monthEnd); // dernier jour consultable
  const idx = d => daysBetween(month, d) + 1;
  const through = d => sum(expenses.filter(e => e.spent_on <= d));
  const before = d => sum(expenses.filter(e => e.spent_on < d));
  const on = d => sum(expenses.filter(e => e.spent_on === d));

  // Solde de fin de journée pour chaque jour déjà vécu (sert au graphique).
  const series = [];
  for (let i = 1, d = month; d <= lastDay; i++, d = addDays(d, 1)) series.push({ date: d, avail: daily * i - through(d), spent: on(d) });

  const day = sel && sel >= month && sel <= lastDay ? sel : lastDay;
  const carry = daily * (idx(day) - 1) - before(day);          // solde reporté des jours précédents
  const spentDay = on(day);
  const availEnd = carry + daily - spentDay;                    // solde à la fin de ce jour
  const nextDay = d => (d < lastDay ? addDays(d, 1) : null);
  const prevDay = d => (d > month ? addDays(d, -1) : null);

  // Semaine (lundi → dimanche) qui contient le jour affiché, limitée au mois.
  const dow = (parse(day).getDay() + 6) % 7;
  const mon = addDays(day, -dow), sun = addDays(mon, 6);
  const ws = mon < month ? month : mon, we = sun > monthEnd ? monthEnd : sun;
  const weekDays = daysBetween(ws, we) + 1;
  const weekLeft = daily * idx(we) - through(day);              // disponible d'ici dimanche
  const weekAllow = daily * weekDays;

  return {
    totalIncome, totalFixed, budget, spent, remaining, monthEnd, nDays, daily, current, series,
    day, carry, spentDay, availEnd, prev: prevDay(day), next: nextDay(day),
    daysLeft: current ? daysBetween(today, monthEnd) + 1 : 0,
    weekLeft, weekAllow, weekDays,
  };
}
