import { escapeHtml as h } from './core.js?v=20261210photos';
import { icon } from './content.js?v=20261210photos';

export const gameNightBot = 'https://t.me/GameNightHostBot';

const challenges = [
  { title: 'Начинка мечты', prompt: 'Придумайте по одной необычной начинке. Выберите ту, которую все за столом согласились бы попробовать.' },
  { title: 'Три слова', prompt: 'Загадай блюдо из меню и опиши его тремя словами. Кто угадает первым, тянет следующую карту.' },
  { title: 'Не произноси «да»', prompt: 'Сосед задаёт тебе три быстрых вопроса. Ответь на каждый, не используя слова «да» и «нет».' },
  { title: 'Неожиданный тост', prompt: 'Скажи короткий тост за обычную вещь, без которой твой день был бы хуже. Остальные угадывают, о чём речь.' },
  { title: 'Рекламная пауза', prompt: 'Представь, что пельмень стоит миллион. За десять секунд объясни, почему он того стоит.' },
  { title: 'Слово по кругу', prompt: 'По очереди называйте что-нибудь съедобное на последнюю букву предыдущего слова. Начните с «морс».' },
  { title: 'Фильм за обедом', prompt: 'Придумай название фильма про сегодняшнюю встречу. Пусть остальные предложат, кто сыграет главную роль.' },
  { title: 'История по кусочкам', prompt: 'Начни со слов «Однажды в Лефортове…». Каждый за столом добавляет по одному предложению.' },
  { title: 'Две правды', prompt: 'Назови три факта о своём вкусе в еде, один из них выдумай. Кто угадает выдумку, тянет следующую карту.' },
  { title: 'Следующая встреча', prompt: 'Каждый предлагает одну идею для следующей встречи. Голосуйте за ту, которую можно устроить на этой неделе.' },
];

export function createTableDeck() {
  let remaining = [...challenges];
  let current = null;
  return {
    get current() { return current; },
    draw() {
      if (!remaining.length) remaining = [...challenges];
      const candidates = remaining.filter(card => card !== current);
      current = candidates[Math.floor(Math.random() * candidates.length)];
      remaining.splice(remaining.indexOf(current), 1);
      return current;
    },
  };
}

function gameNightLink(className) {
  return `<a class="${className}" href="${gameNightBot}" target="_blank" rel="noopener noreferrer">Открыть GameNight Host ${icon('north', 18)}</a>`;
}

export function gameCardFaces(card, animate = false) {
  return `<span class="game-flipper${card ? ' is-flipped' : ''}${animate ? ' is-turning' : ''}" aria-hidden="true">
    <span class="game-face game-face-back">
      <span class="game-card-emblem">${icon('dice', 54)}</span>
      <strong>GameNight<br>Host<span>.</span></strong>
    </span>
    ${card ? `<span class="game-face game-face-front">
      <span class="game-card-symbol">${icon('sparkle', 24)}</span>
      <strong>${h(card.title)}</strong><span>${h(card.prompt)}</span>
    </span>` : ''}
  </span>`;
}

function gameStage(card) {
  return `<div class="game-stage game-stage-play">
    <div class="game-stage-ring" aria-hidden="true"></div>
    <span class="game-orbit-star game-star-left" aria-hidden="true">${icon('sparkle', 36)}</span>
    <span class="game-orbit-star game-star-right" aria-hidden="true">${icon('sparkle', 27)}</span>
    <div class="game-card-under game-card-under-orange" aria-hidden="true"></div>
    <div class="game-card-under game-card-under-violet" aria-hidden="true"></div>
    <button type="button" class="game-draw" data-action="game-draw" aria-label="${card ? 'Вытянуть ещё карту' : 'Вытянуть карту'}">${gameCardFaces(card)}</button>
  </div>`;
}

export function gameNightTile() {
  return `<a class="quick-tile quick-game" href="#game-night">
    <span class="quick-game-deck" aria-hidden="true"><span>♠</span><span>♥</span></span>
    <strong>GameNight<br class="mobile-break"> Host</strong>
    ${icon('arrow', 21)}
  </a>`;
}

export function gameNightPage(card) {
  return `<section class="page game-page">
    <div class="game-frame">
      <div class="game-intro">
        <span class="game-partner">${icon('dice', 17)} GameNight Host</span>
        <h1 id="page-title">Игры<br>за столом<span>.</span></h1>
        <p>Откройте карточку и выполните задание всей компанией.</p>
        <div class="game-actions">
          ${gameNightLink('btn btn-orange')}
          <button type="button" class="game-link" data-action="share-game">Позвать друзей ${icon('share', 17)}</button>
        </div>
      </div>
      <div class="game-play">
        ${gameStage(card)}
        <p class="game-hint" id="game-hint">${card ? 'Нажми, чтобы вытянуть следующую карту' : 'Нажми на колоду, чтобы вытянуть карту'}</p>
        <p class="game-reader" id="game-reader" aria-live="polite">${card ? h(card.title + '. ' + card.prompt) : ''}</p>
      </div>
    </div>
  </section>`;
}
