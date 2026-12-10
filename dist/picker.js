import { menu } from './content.js?v=20261210photos';

export const moods = {
  any: { label: 'Удиви меня', reason: 'Новый повод попробовать что-то из меню', select: dish => ['pelmeni', 'signature', 'vareniki', 'lunch', 'soup', 'tasting'].includes(dish.category) },
  filling: { label: 'Хочу сытно', reason: 'Пельмени, авторская подача и готовые наборы', select: dish => ['signature', 'lunch', 'pelmeni'].includes(dish.category) },
  unusual: { label: 'Новый вкус', reason: 'Начинки и сочетания за пределами классики', select: dish => ['deer', 'rabbit', 'duck', 'turkey', 'kin-dza', 'italian', 'fish', 'first-taste', 'five-tastes'].includes(dish.id) },
  vegetable: { label: 'Овощное', reason: 'Картофель, томаты и овощи', select: dish => ['potato', 'italian', 'vegetable-salad'].includes(dish.id) },
  warm: { label: 'Согреться', reason: 'Горячие супы и чай', select: dish => ['soup', 'hot'].includes(dish.category) },
  sweet: { label: 'Сладенького', reason: 'Ягодные вареники и десертные наборы', select: dish => dish.category === 'sweet' || ['berry', 'raspberry', 'happy-breakfast', 'morning-charge'].includes(dish.id) },
  company: { label: 'На компанию', reason: 'Наборы, которыми удобно делиться', select: dish => dish.category === 'company' },
};

export function pickerOptions(mood = 'any', budget = 0) {
  const selected = moods[mood] || moods.any;
  return menu.filter(dish => !dish.sideOnly && selected.select(dish) && (!budget || dish.price <= budget));
}

// Колода живёт только в памяти страницы; не повторяем блюда до её исчерпания.
export function createPicker(random = Math.random) {
  const decks = new Map();
  return { draw(mood = 'any', budget = 0) {
    const options = pickerOptions(mood, budget);
    const key = mood + '/' + budget;
    let deck = decks.get(key) || [];
    if (!deck.length) {
      deck = [...options];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
    }
    const result = deck.splice(0, 3);
    decks.set(key, deck);
    return { result, count: options.length };
  } };
}
