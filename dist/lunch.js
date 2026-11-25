import { menu } from './content.js';

export const lunchBudgets = [350, 400, 500, 600];
export const defaultLunchRoute = 'lunch/400/drink';

const meals = menu.filter(dish => ['pelmeni', 'vareniki', 'soup'].includes(dish.category));
const drinks = menu.filter(dish => dish.category === 'drinks');

export function lunchChoices(budget, mode) {
  const extras = mode === 'drink' ? drinks : [null];
  return meals.flatMap(meal => extras.map(drink => ({
    meal, drink, total: meal.price + (drink?.price || 0),
  }))).filter(plan => plan.total <= budget)
    .sort((a, b) => b.meal.price - a.meal.price || a.total - b.total);
}

export function selectLunch(budgetValue, modeValue, mealId, drinkId) {
  const budget = lunchBudgets.includes(Number(budgetValue)) ? Number(budgetValue) : 400;
  const mode = modeValue === 'meal' ? 'meal' : 'drink';
  const options = lunchChoices(budget, mode);
  const chosen = options.find(plan => plan.meal.id === mealId && (plan.drink?.id || '') === (drinkId || '')) || options[0];
  return { budget, mode, options, chosen };
}

export function lunchRoute({ budget, mode, chosen }) {
  return ['lunch', budget, mode, chosen?.meal.id, chosen?.drink?.id].filter(Boolean).join('/');
}
