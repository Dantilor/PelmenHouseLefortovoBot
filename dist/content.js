/*
  Содержимое витрины «Пельмень Хаус».
  Меняйте этот файл, чтобы обновить меню, цены и акции.
  После правок опубликуйте папку dist/ на статический хостинг (см. README.md).

  Фото блюда задаётся полем image. Если фото нет — показывается фирменная карточка.
  Акции могут ссылаться на assets/... или оставить image пустым.
*/

/** Адрес, часы и внешние ссылки кафе */
export const cafe = {
  address: 'Красноказарменная, 15к1',
  fullAddress: 'Москва, Красноказарменная улица, 15, корпус 1, этаж 1',
  hours: '09:00–22:00',
  phone: '+7 (901) 900-17-85',
  phoneLink: 'tel:+79019001785',
  map: 'https://yandex.ru/maps/org/pelmen_khaus/65943987479/',
  directions: 'https://yandex.ru/maps/?rtext=~55.755637,37.705958&rtt=pd',
  order: 'https://pelmenhouse51.ru/0f27efdd-674c-4ea0-a1aa-83cf61f89c7d',
  source: 'https://yandex.com/maps/org/pelmen_house/65943987479/menu/',
};

/** Сверено с карточкой этой точки в Яндекс Картах 10 декабря 2026. */
export const menuRevision = { checkedAt: "2026-12-10", sourceUpdated: "16 ноября", source: cafe.source };

export const categories = {
  "all": "Всё меню",
  "pelmeni": "Пельмени",
  "lunch": "Комбо и ланчи",
  "signature": "Авторская подача",
  "vareniki": "Вареники",
  "soup": "Супы",
  "salad": "Салаты",
  "breakfast": "Завтраки",
  "sweet": "Десерты",
  "company": "На компанию",
  "tasting": "Попробуй Хаус",
  "kids": "Детское",
  "drinks": "Напитки",
  "hot": "Кофе и чай",
  "frozen": "Домой / заморозка",
  "extras": "Соусы и добавки"
};

/* prices — цены вариантов из источника; размеры не указаны, не угадываем их.
   image — только существующее фото соответствующего блюда; без фото — фирменная карточка. */
export const menu = [
  {
    "id": "classic",
    "category": "pelmeni",
    "title": "Классика жанра",
    "caption": "Пельмени с говядиной и свининой",
    "price": 360,
    "image": "assets/menu-classic.webp",
    "prices": [
      360,
      490
    ]
  },
  {
    "id": "chicken",
    "category": "pelmeni",
    "title": "Побег из курятника",
    "caption": "Пельмени с курицей",
    "price": 320,
    "image": "assets/menu-chicken.webp",
    "prices": [
      320,
      470
    ]
  },
  {
    "id": "full-meat",
    "category": "pelmeni",
    "title": "Полный фарш",
    "caption": "Пельмени со свининой",
    "price": 340,
    "image": "assets/menu-full-meat.webp",
    "prices": [
      340,
      490
    ]
  },
  {
    "id": "liver",
    "category": "pelmeni",
    "title": "Куриная нежность",
    "caption": "Пельмени с куриной печенью",
    "price": 290,
    "image": "assets/menu-liver.webp",
    "prices": [
      290,
      420
    ]
  },
  {
    "id": "turkey",
    "category": "pelmeni",
    "title": "Синяя птица",
    "caption": "Пельмени с индейкой",
    "price": 440,
    "image": "assets/menu-turkey.webp",
    "prices": [
      440,
      640
    ]
  },
  {
    "id": "fish",
    "category": "pelmeni",
    "title": "Рыбный замес",
    "caption": "Пельмени с рыбой и крабовыми палочками",
    "price": 430,
    "image": "assets/menu-fish.webp",
    "prices": [
      430,
      610
    ]
  },
  {
    "id": "kin-dza",
    "category": "pelmeni",
    "title": "Кин-дза-дза",
    "caption": "Пельмени с бараниной, говядиной и кинзой",
    "price": 420,
    "image": "assets/menu-kin-dza.webp",
    "prices": [
      420,
      580
    ]
  },
  {
    "id": "rabbit",
    "category": "pelmeni",
    "title": "Кроличья нора",
    "caption": "Пельмени с кроликом",
    "price": 430,
    "image": "assets/menu-rabbit.webp",
    "prices": [
      430,
      620
    ]
  },
  {
    "id": "deer",
    "category": "pelmeni",
    "title": "Северный олень",
    "caption": "Пельмени с олениной",
    "price": 490,
    "image": "assets/menu-deer.webp",
    "prices": [
      490,
      690
    ]
  },
  {
    "id": "duck",
    "category": "pelmeni",
    "title": "Утиные истории",
    "caption": "Пельмени с уткой и говядиной",
    "price": 460,
    "image": "assets/menu-duck.webp",
    "prices": [
      460,
      650
    ]
  },
  {
    "id": "fish-cod",
    "category": "pelmeni",
    "title": "С треской и лососем",
    "caption": "Пельмени с треской, лососем и крабовыми палочками",
    "price": 430,
    "image": "assets/menu-fish-cod.webp",
    "prices": []
  },
  {
    "id": "potato",
    "category": "vareniki",
    "title": "Бульбашики",
    "caption": "Вареники с картошкой",
    "price": 210,
    "image": "assets/menu-potato.webp",
    "prices": [
      210,
      320
    ]
  },
  {
    "id": "italian",
    "category": "vareniki",
    "title": "Итальянский дворик",
    "caption": "Вареники с томатами",
    "price": 310,
    "image": "assets/menu-italian.webp",
    "prices": [
      310,
      430
    ]
  },
  {
    "id": "berry",
    "category": "vareniki",
    "title": "Северная ягода",
    "caption": "Вареники с брусникой",
    "price": 290,
    "image": "assets/menu-berry.webp",
    "prices": [
      290,
      410
    ]
  },
  {
    "id": "raspberry",
    "category": "vareniki",
    "title": "Малиновое облако",
    "caption": "Вареники с малиной",
    "price": 230,
    "image": "assets/menu-raspberry.webp",
    "prices": [
      230,
      340
    ]
  },
  {
    "id": "coco",
    "category": "signature",
    "title": "Коко в шубе",
    "caption": "Куриные пельмени — 15 шт., шампиньоны в сливках и лук фри",
    "price": 570,
    "image": "assets/menu-coco.webp"
  },
  {
    "id": "royal",
    "category": "signature",
    "title": "Царские",
    "caption": "«Классика жанра» — 15 шт., бекон и лук фри",
    "price": 570,
    "image": "assets/menu-royal.webp"
  },
  {
    "id": "meat-jackpot",
    "category": "signature",
    "title": "Мясной куш",
    "caption": "Жареные пельмени со свининой — 15 шт., BBQ, американская горчица, релиш и лук фри",
    "price": 520,
    "image": "assets/menu-meat-jackpot.webp"
  },
  {
    "id": "blue-chaos",
    "category": "signature",
    "title": "Синий переполох",
    "caption": "«Синяя птица» — 15 шт., соус и сыр",
    "price": 630,
    "image": "assets/menu-blue-chaos.webp"
  },
  {
    "id": "lunch-country",
    "category": "signature",
    "title": "Деревенский вайб",
    "caption": "«Бульбашики» — 12 шт., бекон, жареный лук и лук фри",
    "price": 370,
    "image": "assets/menu-lunch-country.webp"
  },
  {
    "id": "deer-special",
    "category": "signature",
    "title": "Северный олень · авторская подача",
    "caption": "Пельмени — 15 шт., брусничный соус, брусника, зелень и сметана",
    "price": 690,
    "image": "assets/menu-deer-special.webp"
  },
  {
    "id": "value-combo",
    "category": "lunch",
    "title": "Выгодное комбо",
    "caption": "«Куриная нежность» — 10 шт. и ягодный морс",
    "price": 349,
    "image": "assets/menu-value-combo.webp",
    "includesDrink": true
  },
  {
    "id": "bright-combo",
    "category": "lunch",
    "title": "Яркое комбо",
    "caption": "«Синяя птица» — 10 шт., соус на выбор и брусничный лимонад",
    "price": 599,
    "image": "assets/menu-bright-combo.webp",
    "includesDrink": true
  },
  {
    "id": "filling-combo",
    "category": "lunch",
    "title": "Сытное комбо",
    "caption": "«Полный фарш» — 15 шт., драники «Домашние» — 2 шт. и чай — 200 мл",
    "price": 699,
    "image": "assets/menu-filling-combo.webp",
    "includesDrink": true
  },
  {
    "id": "lunch",
    "category": "lunch",
    "title": "Лёгкий ход",
    "caption": "«Побег из курятника» — 10 шт., куриный бульон и ягодный морс",
    "price": 449,
    "image": "assets/menu-lunch.webp",
    "includesDrink": true
  },
  {
    "id": "proper-lunch",
    "category": "lunch",
    "title": "Обед как надо",
    "caption": "«Классика жанра» — 10 шт., борщ и ягодный морс",
    "price": 699,
    "image": "assets/menu-proper-lunch.webp",
    "includesDrink": true
  },
  {
    "id": "full-lunch",
    "category": "lunch",
    "title": "По-полной",
    "caption": "«Мясной куш» — 15 шт., гороховый суп, крабовый салат и малиновый взвар — 300 мл",
    "price": 1099,
    "image": "assets/menu-full-lunch.webp",
    "includesDrink": true
  },
  {
    "id": "house-box",
    "category": "lunch",
    "title": "Хаус Бокс",
    "caption": "«Полный фарш» — 10 шт., соус на выбор и ягодный морс. Навынос",
    "price": 429,
    "image": "assets/menu-house-box.webp",
    "includesDrink": true
  },
  {
    "id": "crazy-crunch",
    "category": "lunch",
    "title": "Бешеный хруст",
    "caption": "Драники «Бешеный хруст» и ягодный морс",
    "price": 339,
    "image": "assets/menu-crazy-crunch.webp",
    "includesDrink": true
  },
  {
    "id": "chicken-cheese",
    "category": "lunch",
    "title": "Чикен-Чиз",
    "caption": "Драники «Чикен-чиз» и ягодный морс",
    "price": 359,
    "image": "assets/menu-chicken-cheese.webp",
    "includesDrink": true
  },
  {
    "id": "home-snack",
    "category": "lunch",
    "title": "Домашний",
    "caption": "Драники со сметаной, крабовый салат и таёжный чай — 200 мл",
    "price": 529,
    "image": "assets/menu-home-snack.webp",
    "includesDrink": true
  },
  {
    "id": "north-snack",
    "category": "lunch",
    "title": "Северный",
    "caption": "Драники с лососем, овощной салат и латте — 200 мл",
    "price": 849,
    "image": "assets/menu-north-snack.webp",
    "includesDrink": true
  },
  {
    "id": "kola-soup",
    "category": "soup",
    "title": "Суп по-кольски",
    "caption": "Суп с мясными пельменями",
    "price": 260,
    "image": "assets/menu-kola-soup.webp"
  },
  {
    "id": "pea-soup",
    "category": "soup",
    "title": "Гороховый суп",
    "caption": "Суп гороховый",
    "price": 310,
    "image": "assets/menu-pea-soup.webp"
  },
  {
    "id": "borsch",
    "category": "soup",
    "title": "Борщ",
    "caption": "Суп борщ",
    "price": 320,
    "image": "assets/menu-borsch.webp"
  },
  {
    "id": "chicken-soup",
    "category": "soup",
    "title": "Куриный суп",
    "caption": "Суп куриный",
    "price": 290,
    "image": "assets/menu-chicken-soup.webp"
  },
  {
    "id": "broth",
    "category": "soup",
    "title": "Куриный бульон",
    "caption": "Куриный бульон с зеленью",
    "price": 60,
    "image": "assets/menu-broth.webp",
    "sideOnly": true
  },
  {
    "id": "crab-salad",
    "category": "salad",
    "title": "Крабовый",
    "caption": "Крабовый салат",
    "price": 240,
    "image": "assets/menu-crab-salad.webp"
  },
  {
    "id": "caesar",
    "category": "salad",
    "title": "А-ля цезарь",
    "caption": "Салат «А-ля цезарь»",
    "price": 310,
    "image": "assets/menu-caesar.webp"
  },
  {
    "id": "vegetable-salad",
    "category": "salad",
    "title": "Овощной",
    "caption": "Овощной салат",
    "price": 270,
    "image": "assets/menu-vegetable-salad.webp"
  },
  {
    "id": "morning-charge",
    "category": "breakfast",
    "title": "Бодрый заряд",
    "caption": "Блинчики с джемом — 2 шт. и американо — 200 мл",
    "price": 339,
    "image": "assets/menu-morning-charge.webp",
    "includesDrink": true
  },
  {
    "id": "morning-full",
    "category": "breakfast",
    "title": "Сытный старт",
    "caption": "Омлет с курицей и сыром, оладьи с джемом — 2 шт. и капучино — 200 мл",
    "price": 639,
    "image": "assets/menu-morning-full.webp",
    "includesDrink": true
  },
  {
    "id": "morning-north",
    "category": "breakfast",
    "title": "Северное утро",
    "caption": "Омлет с лососем и сливочным сыром, драники со сметаной — 2 шт. и латте — 200 мл",
    "price": 769,
    "image": "assets/menu-morning-north.webp",
    "includesDrink": true
  },
  {
    "id": "happy-breakfast",
    "category": "breakfast",
    "title": "Хэппи завтрак",
    "caption": "Сырники — 2 шт., сметана или джем, морс или чай — 200 мл",
    "price": 329,
    "image": "assets/menu-happy-breakfast.webp",
    "includesDrink": true
  },
  {
    "id": "raspberry-sunrise",
    "category": "sweet",
    "title": "Малиновый рассвет",
    "caption": "«Малиновое облако» — 7 шт. и таёжный чай — 200 мл",
    "price": 309,
    "image": "assets/menu-raspberry-sunrise.webp",
    "includesDrink": true
  },
  {
    "id": "north-kiss",
    "category": "sweet",
    "title": "Северный поцелуй",
    "caption": "«Северная ягода» — 7 шт. и клюквенный взвар — 300 мл",
    "price": 429,
    "image": "assets/menu-north-kiss.webp",
    "includesDrink": true
  },
  {
    "id": "syrniki-chill",
    "category": "sweet",
    "title": "Сырники на чилле",
    "caption": "Сырники — 2 шт., сгущённое молоко или сметана и капучино — 200 мл",
    "price": 449,
    "image": "assets/menu-syrniki-chill.webp",
    "includesDrink": true
  },
  {
    "id": "two",
    "category": "company",
    "title": "Хаус Дуэт",
    "caption": "«Синяя птица» — 10 шт., «Кин-дза-дза» — 10 шт. и два таёжных чая по 200 мл",
    "price": 789,
    "image": "assets/menu-two.webp",
    "includesDrink": true
  },
  {
    "id": "house-trio",
    "category": "company",
    "title": "Хаус Трио",
    "caption": "«Классика жанра» — 10 шт., «Побег из курятника» — 10 шт., «Бульбашики» — 12 шт. и три морса",
    "price": 919,
    "image": "assets/menu-house-trio.webp",
    "includesDrink": true
  },
  {
    "id": "house-party",
    "category": "company",
    "title": "Хаус Пати",
    "caption": "Три вида пельменей по 10 шт., «Итальянский дворик» — 12 шт. и два морса или два чая по 200 мл",
    "price": 1539,
    "image": "assets/menu-house-party.webp",
    "includesDrink": true
  },
  {
    "id": "evening-set",
    "category": "company",
    "title": "Вечерний сет",
    "caption": "Два вида пельменей по 10 шт., «Итальянский дворик» — 7 шт. и два домашних лимонада",
    "price": 1419,
    "image": "assets/menu-evening-set.webp",
    "includesDrink": true
  },
  {
    "id": "breakfast-two",
    "category": "company",
    "title": "Завтрак на двоих",
    "caption": "Два омлета, блинчики с джемом — 2 шт., сырники со сметаной — 2 шт. и два капучино по 200 мл",
    "price": 1299,
    "image": "assets/menu-breakfast-two.webp",
    "includesDrink": true
  },
  {
    "id": "first-taste",
    "category": "tasting",
    "title": "Первое знакомство",
    "caption": "Три вида пельменей по 5 шт., соус на выбор и таёжный чай — 200 мл",
    "price": 579,
    "image": "assets/menu-first-taste.webp",
    "includesDrink": true
  },
  {
    "id": "five-tastes",
    "category": "tasting",
    "title": "Попробуй 5 вкусов",
    "caption": "Пять вкусов пельменей и вареников по 5 шт., соус и ягодный морс",
    "price": 789,
    "image": "assets/menu-five-tastes.webp",
    "includesDrink": true
  },
  {
    "id": "north-assortment",
    "category": "tasting",
    "title": "Северное ассорти",
    "caption": "«Северный олень» — 10 шт., «Рыбный замес» — 10 шт., «Северная ягода» — 7 шт. и два взвара",
    "price": 1439,
    "image": "assets/menu-north-assortment.webp",
    "includesDrink": true
  },
  {
    "id": "kids-set",
    "category": "kids",
    "title": "Детский сет",
    "caption": "Состав уточняй в кафе",
    "price": 299,
    "image": "assets/menu-kids-set.webp"
  },
  {
    "id": "meat-stock",
    "category": "frozen",
    "title": "Мясной запас",
    "caption": "«Полный фарш», «Синяя птица», «Утиные истории». Замороженные пельмени, 3 × 0,5 кг",
    "price": 1849,
    "image": "assets/menu-meat-stock.webp"
  },
  {
    "id": "north-stock",
    "category": "frozen",
    "title": "Северный набор",
    "caption": "«Северный олень», «Рыбный замес», «Северная ягода». Замороженный набор, 3 × 0,5 кг",
    "price": 2269,
    "image": "assets/menu-north-stock.webp"
  },
  {
    "id": "family-stock",
    "category": "frozen",
    "title": "Семейный запас",
    "caption": "«Классика жанра», «Побег из курятника», «Бульбашики», «Малиновое облако». 4 × 0,5 кг",
    "price": 2149,
    "image": "assets/menu-family-stock.webp"
  },
  {
    "id": "mors",
    "category": "drinks",
    "title": "Морс",
    "caption": "Ягодный морс",
    "price": 99,
    "image": "assets/menu-mors.webp"
  },
  {
    "id": "lingonade",
    "category": "drinks",
    "title": "Брусничный лимонад",
    "caption": "Домашний лимонад",
    "price": 190,
    "image": "assets/menu-lingonade.webp"
  },
  {
    "id": "raspberry-lemonade",
    "category": "drinks",
    "title": "Малина-имбирь",
    "caption": "Домашний лимонад",
    "price": 190,
    "image": "assets/menu-raspberry-lemonade.webp"
  },
  {
    "id": "cranberry-lemonade",
    "category": "drinks",
    "title": "Клюква-груша",
    "caption": "Домашний лимонад",
    "price": 190,
    "image": "assets/menu-cranberry-lemonade.webp"
  },
  {
    "id": "orange-juice",
    "category": "drinks",
    "title": "Сок «Добрый» · апельсин",
    "caption": "300 мл",
    "price": 120,
    "image": "assets/menu-orange-juice.webp"
  },
  {
    "id": "apple-juice",
    "category": "drinks",
    "title": "Сок «Добрый» · яблоко",
    "caption": "300 мл",
    "price": 120,
    "image": "assets/menu-apple-juice.webp"
  },
  {
    "id": "tomato-juice",
    "category": "drinks",
    "title": "«Добрый» · томатный нектар",
    "caption": "300 мл",
    "price": 120,
    "image": "assets/menu-tomato-juice.webp"
  },
  {
    "id": "orange-soda",
    "category": "drinks",
    "title": "«Добрый» · апельсин",
    "caption": "500 мл, с витамином",
    "price": 150,
    "image": "assets/menu-orange-soda.webp"
  },
  {
    "id": "lime-soda",
    "category": "drinks",
    "title": "«Добрый» · лимон-лайм",
    "caption": "500 мл, газированный",
    "price": 150,
    "image": "assets/menu-lime-soda.webp"
  },
  {
    "id": "cola",
    "category": "drinks",
    "title": "Кола «Добрый»",
    "caption": "500 мл, газированная",
    "price": 150,
    "image": "assets/menu-cola.webp"
  },
  {
    "id": "cola-zero",
    "category": "drinks",
    "title": "Кола «Добрый» без сахара",
    "caption": "500 мл",
    "price": 150,
    "image": "assets/menu-cola-zero.webp"
  },
  {
    "id": "water-still",
    "category": "drinks",
    "title": "Вода «Бон Аква»",
    "caption": "500 мл, без газа",
    "price": 100,
    "image": "assets/menu-water-still.webp"
  },
  {
    "id": "water-sparkling",
    "category": "drinks",
    "title": "Вода «Бон Аква» газированная",
    "caption": "500 мл",
    "price": 100,
    "image": "assets/menu-water-sparkling.webp"
  },
  {
    "id": "rich-green",
    "category": "drinks",
    "title": "Чай Rich · зелёный",
    "caption": "500 мл",
    "price": 170,
    "image": "assets/menu-rich-green.webp"
  },
  {
    "id": "rich-lemon",
    "category": "drinks",
    "title": "Чай Rich · чёрный с лимоном",
    "caption": "500 мл",
    "price": 170,
    "image": "assets/menu-rich-lemon.webp"
  },
  {
    "id": "taiga-black",
    "category": "hot",
    "title": "Таёжный чай · чёрный",
    "caption": "Чёрный таёжный чай",
    "price": 99,
    "image": "assets/menu-taiga-black.webp"
  },
  {
    "id": "taiga-green",
    "category": "hot",
    "title": "Таёжный чай · зелёный",
    "caption": "Зелёный таёжный чай",
    "price": 99,
    "image": "assets/menu-taiga-green.webp"
  },
  {
    "id": "raspberry-brew",
    "category": "hot",
    "title": "Малиновый взвар",
    "caption": "Горячий напиток",
    "price": 190,
    "image": "assets/menu-raspberry-brew.webp"
  },
  {
    "id": "cranberry-brew",
    "category": "hot",
    "title": "Взвар «Клюква-груша»",
    "caption": "Горячий напиток",
    "price": 190,
    "image": "assets/menu-cranberry-brew.webp"
  },
  {
    "id": "lingonberry-brew",
    "category": "hot",
    "title": "Брусничный взвар",
    "caption": "Горячий напиток",
    "price": 190,
    "image": "assets/menu-lingonberry-brew.webp"
  },
  {
    "id": "mulled",
    "category": "hot",
    "title": "Глинтвейн",
    "caption": "Состав уточняй в кафе",
    "price": 160,
    "image": "assets/menu-mulled.webp",
    "sideOnly": true
  },
  {
    "id": "espresso",
    "category": "hot",
    "title": "Эспрессо",
    "caption": "Эспрессо",
    "price": 130,
    "image": "assets/menu-espresso.webp"
  },
  {
    "id": "espresso-double",
    "category": "hot",
    "title": "Эспрессо дабл",
    "caption": "Двойной эспрессо",
    "price": 170,
    "image": "assets/menu-espresso-double.webp"
  },
  {
    "id": "americano",
    "category": "hot",
    "title": "Американо",
    "caption": "Американо",
    "price": 180,
    "image": "assets/menu-americano.webp"
  },
  {
    "id": "americano-double",
    "category": "hot",
    "title": "Американо дабл",
    "caption": "Двойной американо",
    "price": 180,
    "image": "assets/menu-americano-double.webp"
  },
  {
    "id": "cappuccino-small",
    "category": "hot",
    "title": "Капучино · 200 мл",
    "caption": "На молоке",
    "price": 220,
    "image": "assets/menu-cappuccino-small.webp"
  },
  {
    "id": "cappuccino-large",
    "category": "hot",
    "title": "Капучино · 300 мл",
    "caption": "На молоке",
    "price": 270,
    "image": "assets/menu-cappuccino-large.webp"
  },
  {
    "id": "latte-small",
    "category": "hot",
    "title": "Латте · 200 мл",
    "caption": "На молоке",
    "price": 240,
    "image": "assets/menu-latte-small.webp"
  },
  {
    "id": "latte-large",
    "category": "hot",
    "title": "Латте · 300 мл",
    "caption": "На молоке",
    "price": 280,
    "image": "assets/menu-latte-large.webp"
  },
  {
    "id": "cocoa",
    "category": "hot",
    "title": "Какао",
    "caption": "Горячее какао",
    "price": 160,
    "image": "assets/menu-cocoa.webp"
  },
  {
    "id": "soy",
    "category": "extras",
    "title": "Соевый соус",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-soy.webp"
  },
  {
    "id": "croutons",
    "category": "extras",
    "title": "Сухарики",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-croutons.webp"
  },
  {
    "id": "bbq",
    "category": "extras",
    "title": "Соус барбекю",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-bbq.webp"
  },
  {
    "id": "bun",
    "category": "extras",
    "title": "Булочка",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-bun.webp"
  },
  {
    "id": "cheese-sauce",
    "category": "extras",
    "title": "Сырный соус",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-cheese-sauce.webp"
  },
  {
    "id": "lingonberry-sauce",
    "category": "extras",
    "title": "Брусничный соус",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-lingonberry-sauce.webp"
  },
  {
    "id": "vinegar",
    "category": "extras",
    "title": "Уксус",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-vinegar.webp"
  },
  {
    "id": "chicken-extra",
    "category": "extras",
    "title": "Курица отварная",
    "caption": "Добавка к блюду или напитку",
    "price": 80,
    "image": "assets/menu-chicken-extra.webp"
  },
  {
    "id": "mustard",
    "category": "extras",
    "title": "Горчичный соус",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-mustard.webp"
  },
  {
    "id": "mayo",
    "category": "extras",
    "title": "Майонез",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-mayo.webp"
  },
  {
    "id": "sriracha",
    "category": "extras",
    "title": "Острая шрирача",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-sriracha.webp"
  },
  {
    "id": "bacon",
    "category": "extras",
    "title": "Жареный бекон",
    "caption": "Добавка к блюду или напитку",
    "price": 80,
    "image": "assets/menu-bacon.webp"
  },
  {
    "id": "house-hot",
    "category": "extras",
    "title": "Фирменный острый соус",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-house-hot.webp"
  },
  {
    "id": "cucumber",
    "category": "extras",
    "title": "Огуречный соус",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-cucumber.webp"
  },
  {
    "id": "pesto",
    "category": "extras",
    "title": "Фирменный песто",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-pesto.webp"
  },
  {
    "id": "caesar-sauce",
    "category": "extras",
    "title": "Соус цезарь",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-caesar-sauce.webp"
  },
  {
    "id": "jam",
    "category": "extras",
    "title": "Джем «Лесные ягоды»",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-jam.webp"
  },
  {
    "id": "cheese",
    "category": "extras",
    "title": "Сыр тёртый",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-cheese.webp"
  },
  {
    "id": "mushroom-cream",
    "category": "extras",
    "title": "Сметана с грибами",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-mushroom-cream.webp"
  },
  {
    "id": "condensed",
    "category": "extras",
    "title": "Сгущённое молоко",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-condensed.webp"
  },
  {
    "id": "teriyaki",
    "category": "extras",
    "title": "Терияки с кинзой и чесноком",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-teriyaki.webp"
  },
  {
    "id": "lemon",
    "category": "extras",
    "title": "Лимон",
    "caption": "Добавка к блюду или напитку",
    "price": 10,
    "image": "assets/menu-lemon.webp"
  },
  {
    "id": "onion-fries",
    "category": "extras",
    "title": "Лук фри",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-onion-fries.webp"
  },
  {
    "id": "tartar",
    "category": "extras",
    "title": "Соус тартар",
    "caption": "Добавка к блюду или напитку",
    "price": 50,
    "image": "assets/menu-tartar.webp"
  },
  {
    "id": "ketchup",
    "category": "extras",
    "title": "Кетчуп",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-ketchup.webp"
  },
  {
    "id": "sour-cream",
    "category": "extras",
    "title": "Сметана",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-sour-cream.webp"
  },
  {
    "id": "syrup",
    "category": "extras",
    "title": "Сироп в ассортименте",
    "caption": "Добавка к блюду или напитку",
    "price": 30,
    "image": "assets/menu-syrup.webp"
  }
];

/**
 * Акции на витрине.
 * state: 'published' — показывать, 'draft' — скрыть.
 * startsAt / endsAt — ISO UTC, пустая строка = без ограничения.
 * code — общий промокод для кассы (не персональный).
 * action: '' или 'game-night' (кнопка к колоде «Игры за столом»).
 * image: '' или 'assets/имя.webp'
 *
 * Перед показом гостям согласуйте условия и промокоды с кассой.
 */
export const offers = [
  {
    id: 'first-visit', title: 'Первый визит', audience: 'all', theme: 'orange',
    benefit: 'Купон для гостя', description: 'Откройте купон и покажите код на кассе.',
    code: 'ПЕРВЫЙ', state: 'draft', startsAt: '', endsAt: '', image: '', action: '',
  },
  {
    id: 'student-break', title: 'Студенческая перемена', audience: 'student', theme: 'orange',
    benefit: 'Морс в подарок', description: 'В будни с 12:00 до 16:00 при покупке комбо. Покажи студенческий и код на кассе.',
    code: 'ПЕРЕМЕНА', state: 'draft', startsAt: '', endsAt: '', image: 'assets/student-campaign.webp', action: '',
  },
  {
    id: 'neighbor-dinner', title: 'Соседский ужин', audience: 'neighbor', theme: 'butter',
    benefit: '−10% навынос', description: 'Для жильцов дома на Красноказарменной, 15к1. Покажи код на кассе после 18:00.',
    code: 'СОСЕД', state: 'draft', startsAt: '', endsAt: '', image: '', action: '',
  },
  {
    id: 'two-mors', title: 'Зови на пельмени', audience: 'all', theme: 'cocoa',
    benefit: 'Два морса в подарок', description: 'При покупке сета на двоих. Покажи код на кассе вместе с заказом.',
    code: 'НА-ДВОИХ', state: 'draft', startsAt: '', endsAt: '', image: '', action: '',
  },
  {
    id: 'game-break', title: 'Игровая пауза', audience: 'all', theme: 'cocoa',
    benefit: 'Задание для всей компании',
    description: 'Пока ждёте заказ, вытяните карточку и сыграйте прямо за столом. Продолжить можно в GameNight Host в Telegram.',
    code: '', state: 'published', startsAt: '', endsAt: '', image: '', action: 'game-night',
  },
];

/** Рекламные подборки существующих наборов. Цена всегда берётся из menu. */
export const campaigns = [
  { id: 'student-menu', title: 'Вкусная перемена', eyebrow: 'Между делами', dishId: 'value-combo',
    benefit: '10 пельменей + ягодный морс',
    copy: '«Куриная нежность» и напиток в одном наборе. Остаётся выбрать место за столом.',
    conditions: ['Цена за весь набор из меню кафе.', 'В составе: пельмени с куриной печенью — 10 шт. и ягодный морс.', 'Наличие и возможные замены уточняй при заказе.'] },
  { id: 'takeaway-menu', title: 'Хаус с собой', eyebrow: 'По пути домой', dishId: 'house-box',
    benefit: 'Пельмени, соус и морс',
    copy: '«Полный фарш» — 10 шт., соус на выбор и ягодный морс. Готовый набор навынос.',
    conditions: ['Цена за один «Хаус Бокс» из меню кафе.', 'Соус выбирается при заказе из доступных вариантов.', 'Наличие набора и состав замены уточняй в кафе.'] },
  { id: 'company-menu', title: 'Вместе вкуснее', eyebrow: 'На троих', dishId: 'house-trio',
    benefit: 'Три блюда + три морса',
    copy: '«Классика жанра», «Побег из курятника» и «Бульбашики». Собирайте компанию — игру за столом мы уже приготовили.',
    conditions: ['Цена за весь сет «Хаус Трио».', '«Классика жанра» — 10 шт., куриные пельмени — 10 шт., картофельные вареники — 12 шт. и три морса.', 'Игровая колода открывается в приложении и доступна без покупки сета.', 'Наличие и возможные замены уточняй в кафе.'] },
];

/** Нижняя и верхняя навигация витрины */
export const tabs = [
  ['home', 'Главная', 'home'],
  ['menu', 'Меню', 'menu'],
  ['offers', 'Акции', 'ticket'],
];

const paths = {
  back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2z"/>',
  menu: '<path d="M3 12h18a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8ZM7 9c-1-1 1-2 0-4m5 4c-1-1 1-2 0-4m5 4c-1-1 1-2 0-4"/>',
  ticket: '<path d="M4 6h16a1 1 0 0 1 1 1v2.5a2.5 2.5 0 0 0 0 5V17a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a2.5 2.5 0 0 0 0-5V7a1 1 0 0 1 1-1Z"/><path d="M15 6v2m0 3v2m0 3v2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  north: '<path d="M6 18 18 6M7 6h11v11"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="3"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  phone: '<path d="M7 3H4a1 1 0 0 0-1 1c0 9 8 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a15 15 0 0 1-7-7l2-2-2-5Z"/>',
  gift: '<path d="M4 11v9h16v-9M3 7h18v4H3zm9 0v13M12 7H8a2.5 2.5 0 1 1 2.4-3.3L12 7Zm0 0h4a2.5 2.5 0 1 0-2.4-3.3L12 7Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  sparkle: '<path d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/>',
  copy: '<rect x="7" y="7" width="13" height="13" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>',
  dumpling: '<path d="M3 15C4 10 7 6 12 6c4 0 5 3 8 6 2 2 1 5-1 6-5 3-12 2-15 0-1-1-1-2-1-3Z"/><path d="M6 14c2 1 4 0 5-2 2 2 4 2 6 0"/>',
  refresh: '<path d="M20 7v5h-5m4.5-.7a8 8 0 1 0-1.6 6.2"/>',
};

export function icon(name, size = 22) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
}
