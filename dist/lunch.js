import { menu } from './content.js?v=20261210photos';

export const lunchBudgets = [350, 400, 500, 600];
export const defaultLunchRoute = 'lunch/400/combo';
const meals = menu.filter(dish => ['pelmeni', 'signature', 'vareniki', 'soup', 'salad'].includes(dish.category) && !dish.sideOnly);
const drinks = menu.filter(dish => ['drinks', 'hot'].includes(dish.category) && !dish.sideOnly)
  .sort((a, b) => a.price - b.price);
const combos = menu.filter(dish => dish.includesDrink && dish.category !== 'company');

export function lunchChoices(budget, mode) {
  if (mode === 'combo') return combos.filter(dish => dish.price <= budget)
    .sort((a, b) => Number(b.category === 'lunch') - Number(a.category === 'lunch') || b.price - a.price)
    .map(meal => ({ meal, drink: null, total: meal.price, ready: true }));
  const extras = mode === 'drink' ? drinks : [null];
  const groups = meals.map(meal => extras.map(drink => ({ meal, drink, total: meal.price + (drink?.price || 0), ready: false }))
    .filter(plan => plan.total <= budget)).filter(group => group.length)
    .sort((a, b) => b[0].meal.price - a[0].meal.price);
  // Чередуем основные блюда, прежде чем показывать то же блюдо с другим напитком.
  return Array.from({ length: Math.max(0, ...groups.map(group => group.length)) }, (_, index) => groups.map(group => group[index]).filter(Boolean)).flat();
}

export function selectLunch(budgetValue, modeValue, mealId, drinkId) {
  const budget = lunchBudgets.includes(Number(budgetValue)) ? Number(budgetValue) : 400;
  const mode = ['meal', 'drink', 'combo'].includes(modeValue) ? modeValue : 'combo';
  const options = lunchChoices(budget, mode);
  const chosen = options.find(plan => plan.meal.id === mealId && (plan.drink?.id || '') === (drinkId || '')) || options[0];
  return { budget, mode, options, chosen };
}

export function lunchRoute({ budget, mode, chosen }) {
  return ['lunch', budget, mode, chosen?.meal.id, chosen?.drink?.id].filter(Boolean).join('/');
}
