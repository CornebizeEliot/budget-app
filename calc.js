// Calcul du budget dynamique. Dates = chaînes locales "YYYY-MM-DD".
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const monthKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5); // b - a
const sum = (xs, f = x => x.amount) => xs.reduce((t, x) => t + Number(f(x)), 0);

/**
 * month: "YYYY-MM-01", today: "YYYY-MM-DD", income/fixed: [{amount}], expenses: [{spent_on, amount}]
 * Budget dynamique : ce qui reste est réparti sur les jours restants ; si on dépense moins, les jours suivants gagnent.
 */
export function compute(month, today, income, fixed, expenses) {
  const m = parse(month);
  const monthEnd = ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0));
  const totalIncome = sum(income), totalFixed = sum(fixed);
  const budget = totalIncome - totalFixed;
  const spent = sum(expenses);
  const remaining = budget - spent;
  const out = { totalIncome, totalFixed, budget, spent, remaining, monthEnd };

  // Mois passé ou futur : pas de calcul jour/semaine.
  if (today < month || today > monthEnd) return { ...out, current: false };

  const before = d => sum(expenses.filter(e => e.spent_on < d));
  const between = (a, b) => sum(expenses.filter(e => e.spent_on >= a && e.spent_on <= b));
  const daysLeft = d => daysBetween(d, monthEnd) + 1;

  const dayAllow = (budget - before(today)) / daysLeft(today);
  const spentToday = between(today, today);

  const dow = (parse(today).getDay() + 6) % 7; // lundi = 0
  const mon = addDays(today, -dow), sun = addDays(mon, 6);
  const ws = mon < month ? month : mon, we = sun > monthEnd ? monthEnd : sun;
  const weekDays = daysBetween(ws, we) + 1;
  const weekAllow = ((budget - before(ws)) / daysLeft(ws)) * weekDays;
  const spentWeek = between(ws, we);

  return {
    ...out, current: true, daysLeft: daysLeft(today),
    dayAllow, spentToday, todayLeft: dayAllow - spentToday,
    weekAllow, spentWeek, weekLeft: weekAllow - spentWeek, weekDays,
    avgDay: remaining / daysLeft(today),
  };
}
