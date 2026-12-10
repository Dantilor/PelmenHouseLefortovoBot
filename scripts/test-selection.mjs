import { test } from 'node:test';
import assert from 'node:assert/strict';
import { menu } from '../dist/content.js';
import { lunchChoices, lunchBudgets, lunchRoute, selectLunch } from '../dist/lunch.js';
import { createPicker, pickerOptions, moods } from '../dist/picker.js';
import { startRoute } from '../dist/core.js';

test('у каждой позиции уникальный id, корректная категория и цена', () => {
  assert.equal(new Set(menu.map(d => d.id)).size, menu.length);
  for (const dish of menu) {
    assert.ok(Number.isSafeInteger(dish.price) && dish.price > 0);
    if (dish.prices?.length) assert.equal(dish.price, Math.min(...dish.prices));
  }
});
for (const budget of lunchBudgets) for (const mode of ['combo', 'drink', 'meal']) {
  test(`${budget} ₽ / ${mode}: состав и сумма соответствуют бюджету`, () => {
    const options = lunchChoices(budget, mode);
    assert.ok(options.length >= 3);
    for (const option of options) {
      assert.equal(option.total, option.meal.price + (option.drink?.price || 0));
      assert.ok(option.total <= budget);
      assert.ok(!option.meal.sideOnly);
      if (mode === 'combo') { assert.ok(option.meal.includesDrink); assert.equal(option.drink, null); }
      if (mode === 'drink') assert.ok(option.drink && !option.meal.includesDrink);
    }
    const uniqueMeals = new Set(options.map(p => p.meal.id)).size;
    assert.equal(new Set(options.slice(0, uniqueMeals).map(p => p.meal.id)).size, uniqueMeals);
  });
  test(`${budget} ₽ / ${mode}: ссылка восстанавливает выбранный состав`, () => {
    const selected = selectLunch(budget, mode);
    selected.chosen = selected.options.at(-1);
    const route = lunchRoute(selected);
    const [, sum, kind, meal, drink] = route.split('/');
    const restored = selectLunch(sum, kind, meal, drink);
    assert.deepEqual(restored.chosen, selected.chosen);
    assert.equal(startRoute(route.replaceAll('/', '_')), route);
  });
}
test('готовые наборы используют актуальные цены и не получают второй платный напиток', () => {
  assert.ok(lunchChoices(350, 'combo').some(p => p.meal.id === 'value-combo' && p.total === 349));
  assert.ok(lunchChoices(500, 'combo').some(p => p.meal.id === 'lunch' && p.total === 449));
  assert.ok(lunchChoices(600, 'combo').some(p => p.meal.id === 'bright-combo' && p.total === 599));
  assert.equal(selectLunch(-1, 'bad', 'missing', 'missing').budget, 400);
  assert.equal(selectLunch().mode, 'combo');
});
for (const mood of Object.keys(moods)) test(`подбор ${mood}: фильтры, бюджет, без повторов до исчерпания колоды`, () => {
  for (const budget of [0, ...lunchBudgets]) {
    const options = pickerOptions(mood, budget);
    const picker = createPicker(() => .37);
    const seen = new Set();
    while (seen.size < options.length) {
      const { result, count } = picker.draw(mood, budget);
      assert.equal(count, options.length);
      assert.ok(result.length > 0 && result.length <= 3);
      for (const dish of result) {
        assert.ok(!seen.has(dish.id)); seen.add(dish.id);
        assert.ok(moods[mood].select(dish));
        assert.ok(!budget || dish.price <= budget);
        assert.ok(!['extras', 'frozen'].includes(dish.category));
      }
    }
    assert.equal(picker.draw(mood, budget).count, options.length);
  }
});
test('пустой подбор возвращает пустую колоду, а не случайное дорогое блюдо', () => {
  assert.deepEqual(createPicker().draw('company', 350), { result: [], count: 0 });
});

test('у всех блюд есть локальная фотография из карточки московской точки', async () => {
  const { readFile, stat } = await import('node:fs/promises');
  const manifest = JSON.parse(await readFile(new URL('../design/menu-photo-sources.json', import.meta.url), 'utf8'));
  assert.equal(manifest.organization, '65943987479');
  assert.equal(manifest.photos.length, menu.length);
  for (const dish of menu) {
    const photo = manifest.photos.find(p => p.id === dish.id);
    assert.ok(photo && photo.image === dish.image);
    assert.ok(photo.source.startsWith('https://avatars.mds.yandex.net/get-sprav-products/'));
    assert.ok(photo.width >= 200 && photo.height >= 200);
    assert.ok((await stat(new URL('../dist/' + dish.image, import.meta.url))).size > 500);
  }
});
test('рекламные подборки ссылаются на реальные наборы с ценой и условиями', async () => {
  const { campaigns } = await import('../dist/content.js');
  assert.equal(new Set(campaigns.map(c => c.id)).size, campaigns.length);
  for (const campaign of campaigns) {
    assert.ok(menu.find(d => d.id === campaign.dishId)?.includesDrink);
    assert.ok(campaign.conditions.length >= 3);
    assert.ok(!Object.hasOwn(campaign, 'price'));
  }
});
