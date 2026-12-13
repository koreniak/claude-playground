# Notes

## Feature 1

### Prompt

```text
Створи сторінку-каталог з картками Покемонів (на кожній картці — зображення, порядковий номер, ім'я та основний тип).
Дані бери з PokéAPI.
Документація API: https://pokeapi.co/v2.
Стек: Vite + React + TypeScript, стилізація через Tailwind CSS із кастомними CSS-змінними, продуманою типографікою, м'якими тінями та акуратними hover-станами карток (без дефолтного «сирого» вигляду).
Готово, коли на сторінці видно адаптивну сітку карток Покемонів (зображення, номер, назва, тип), під час завантаження відображається індикатор завантаження, а при помилці запиту до API з'являється зрозуміле повідомлення про помилку; перевірено в браузері (відкрито сторінку, перевірено відображення карток, стани завантаження та помилки імітацією збою запиту/мережі).
Перевір результат у браузері: покажи, що перевірив, що побачив і чого не перевірив.
Якщо в консолі є помилки, наведи їх.
Перед планом спитай мене про все, що незрозуміло.
Після затвердження плану спершу створи в NOTES.md розділ «Feature 1» з підрозділами Prompt, Plan changes і Plan.
У Prompt встав цей промпт без змін.
У Plan changes перелічи українською, що я просив змінити в плані, або напиши None.
У Plan встав затверджений план без змін, тільки зроби його заголовки на три рівні нижчими.
```

### Plan changes

1. Перекласти план українською.
2. Компоненти брати з shadcn, іконки — lucide-react.

### Plan

#### Feature 1: сторінка-каталог Покемонів

##### Контекст
У репозиторії `claude-playground` зараз є лише `NOTES.md`. Потрібна сторінка-каталог із картками Покемонів (зображення, номер, ім'я, основний тип). Дані — з PokéAPI (`https://pokeapi.co/api/v2`). Документація — https://pokeapi.co/docs/v2. Адреса з промпту, `https://pokeapi.co/v2`, не існує. Сторінка має показувати індикатор завантаження і зрозуміле повідомлення про помилку. Вигляд має бути охайним, не «сирим».

Ваші відповіді: сторінки по 24 картки з кнопкою «Load more»; проєкт у корені репозиторію; текст інтерфейсу англійською; тести на Vitest + React Testing Library.

##### Крок 0 — NOTES.md
Перед кодом додати в `NOTES.md` розділ «Feature 1» з підрозділами:
- Prompt — промпт без змін;
- Plan changes — українською: «1. Перекласти план українською. 2. Компоненти брати з shadcn, іконки — lucide-react.»;
- Plan — цей план без змін, заголовки на три рівні нижчі.

Також зберегти в пам'ять: спілкуватися з вами українською.

##### Стек і залежності
- Каркас: `create-vite` 9.x, шаблон `react-ts` (React 19, Vite 8, TypeScript). Корінь не порожній (`.git`, `NOTES.md`). Тому каркас створюю в scratchpad і копіюю файли в корінь.
- Tailwind CSS 4.x через `@tailwindcss/vite` (названо в промпті).
- shadcn/ui (CLI `shadcn` 4.x, `npx shadcn@latest init`, потім `add card badge button skeleton alert`). Компоненти копіюються в `src/components/ui/`. CLI сам ставить свої залежності (`class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css`, примітиви Radix) і створює `components.json` та `src/lib/utils.ts` (`cn`). Для CLI додаю аліас `@/*` → `src/*` у `tsconfig.json`, `tsconfig.app.json` і `vite.config.ts`.
- Іконки: `lucide-react` 1.x (спінер `Loader2`, `AlertTriangle`, `RotateCw`, `ImageOff`).
- Dev-залежності для тестів (погоджено): `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`.
- Інших пакетів немає: без бібліотеки для запитів, без пакета веб-шрифтів (системний набір шрифтів).

##### Потік даних
- `src/api/pokeapi.ts`
  - `BASE_URL = import.meta.env.VITE_POKEAPI_BASE_URL ?? 'https://pokeapi.co/api/v2'`. Змінна середовища потрібна, щоб імітувати збій мережі під час перевірки в браузері.
  - `fetchPokemonPage(offset, limit, signal)`: `GET /pokemon?limit=24&offset=N`, потім паралельно `GET /pokemon/{name}` для кожного результату (`Promise.all`).
  - При статусі не-OK або збої мережі кидає `ApiError` зі зрозумілим повідомленням.
  - Перетворює відповідь на `Pokemon { id, name, imageUrl, primaryType }`. Зображення — `sprites.other['official-artwork'].front_default`, запасне — `sprites.front_default`. Основний тип — тип із `slot === 1`.
- `src/types/pokemon.ts`: мінімальні типи відповідей API і модель `Pokemon`.
- `src/hooks/usePokemonCatalog.ts`: стан `{ items, status: 'loading' | 'success' | 'error', isLoadingMore, loadMoreError, hasMore }`, дії `loadMore()` і `retry()`. `AbortController` скасовує запити при демонтажі. `hasMore` береться з поля `next` у списку.

##### Інтерфейс
- `src/App.tsx`: шапка (заголовок «Pokédex», короткий підзаголовок), далі:
  - перше завантаження → `LoadingIndicator` (lucide `Loader2` зі `animate-spin` + «Loading Pokémon…», `role="status"`) і сітка карток-скелетів (shadcn `Skeleton`);
  - помилка першого завантаження → `ErrorMessage` на shadcn `Alert` (`variant="destructive"`, `role="alert"`, іконка `AlertTriangle`, заголовок «Couldn't load Pokémon», причина) і shadcn `Button` «Try again» з іконкою `RotateCw`;
  - успіх → `PokemonGrid` + shadcn `Button` «Load more». Під час завантаження кнопка вимкнена і має спінер `Loader2`. Якщо сторінка не завантажилась — `Alert` під сіткою з кнопкою повтору; наявні картки лишаються.
- `src/components/PokemonCard.tsx`: на shadcn `Card`. Зображення (`loading="lazy"`, alt = ім'я; без зображення — заглушка з іконкою `ImageOff`), номер `#001` (доповнення нулями до 3+ цифр), ім'я з великої літери, shadcn `Badge` типу в кольорі типу.
- `src/components/PokemonGrid.tsx`: адаптивна сітка — 1 колонка → 2 (sm) → 3 (md) → 4 (lg) → 5–6 (xl).
- `src/index.css`: `@import "tailwindcss"` і змінні теми, які створює `shadcn init` (`--background`, `--primary`, `--radius` …); я налаштовую їхні значення під дизайн. Додатково в `@theme` кастомні CSS-змінні: кольори фону, тексту, акценту; 18 кольорів типів (`--color-type-fire` …); м'які тіні (`--shadow-card`, `--shadow-card-hover`); радіус; набір шрифтів; табличні цифри для номера.
- Hover картки: легкий підйом (`-translate-y-1`), сильніша м'яка тінь, збільшення зображення, `transition`; враховано `motion-reduce`. Видиме кільце `focus-visible`.
- Видалити демо-файли шаблону Vite (`App.css`, `assets/react.svg`, використання `public/vite.svg`).

##### Тести (`src/**/*.test.ts(x)`, Vitest + jsdom, `fetch` підмінено через `vi.fn`)
- `pokeapi.test.ts`: перетворення даних (основний тип = slot 1, запасне зображення), `ApiError` при статусі не-OK і при збої мережі.
- `App.test.tsx`: спершу видно завантаження, потім 24 картки із зображенням, номером, ім'ям, типом; при відхиленому `fetch` видно повідомлення про помилку; «Try again» відновлює дані; «Load more» додає наступну сторінку.
- Скрипти: `npm test` (`vitest run`), а також наявні `npm run build` і `npm run lint`.

##### Перевірка
1. `npm test`, `npm run lint`, `npm run build` — усі проходять.
2. Запустити `npm run dev` у фоні. Відкрити `http://localhost:5173` у новій вкладці Chrome (Claude in Chrome).
3. Картки: знімок екрана; перевірити зображення, номер, ім'я, тип на кількох картках. Натиснути «Load more», перевірити 48 карток.
4. Адаптивність: змінити ширину вікна на ~375 px і ~1280 px; знімок для кожної.
5. Hover: навести на картку, знімок.
6. Помилка: перезапустити dev-сервер із `VITE_POKEAPI_BASE_URL=http://127.0.0.1:9/api/v2` (недосяжна адреса); перезавантажити сторінку; знімок повідомлення про помилку.
7. Завантаження: у стані помилки через `javascript_tool` замінити `window.fetch` обгорткою, яка чекає 3 с і переписує адресу на справжній API. Натиснути «Try again». Знімок індикатора завантаження, потім карток.
8. Помилка «Load more»: підмінити `fetch`, щоб він відхилявся; натиснути «Load more»; знімок повідомлення.
9. Після кожного кроку читати консоль; навести всі помилки й попередження.
10. Звіт: що перевірено, що видно, що не перевірено (наприклад, інші браузери, справжня повільна мережа, екранні читачі).

##### Поза межами
Без коміту (лише на ваш запит). Без пошуку, фільтрів і сторінки деталей.

### Update 1

#### Prompt

```text
1. Архітектуру проекту треба підтримувати по Feature-Sliced Design
2. Дуже великий Header. Він повинен бути невисоким, анімованим при скролі вниз
3. У нас немає файлів README.md, папки .gitignore та .github.
4. У нас повинна бути головна сторінка з описом нашого сайту, а по середині кнопка Перейти до Покемонів - все англійською. Все повинно бути в загальному стилі. Також додай більше анімованих елементів
```

#### Plan changes

1. Вносити зміни в NOTES.md як доповнення до Feature 1, а не як Feature 2.

#### Plan

##### Feature 1, доповнення 1: FSD, компактний header, головна сторінка, README і CI

###### Контекст
Каталог покемонів працює (Feature 1). Ви просите:
1. Перевести архітектуру на Feature-Sliced Design (FSD).
2. Зробити header невисоким і анімованим при скролі вниз.
3. Додати README.md і `.github`.
4. Додати головну сторінку англійською: опис сайту і кнопка «Go to Pokémon» по центру. Стиль спільний, анімацій більше.

Ваші відповіді: маршрутизація — `react-router` 8; анімації — `motion` 15; у `.github` — лише CI workflow; NOTES.md — доповнення до Feature 1, а не окрема Feature 2.

Уточнення до п. 3: `.gitignore` уже є. Це файл у корені, а не папка. Я його не змінюю.

###### Крок 0 — NOTES.md
Перед кодом додати в кінець розділу «Feature 1» у `NOTES.md` підрозділ `### Update 1` з підрозділами:
- `#### Prompt` — ваш список із 4 пунктів без змін;
- `#### Plan changes` — українською: «1. Вносити зміни в NOTES.md як доповнення до Feature 1, а не як Feature 2.»;
- `#### Plan` — цей план без змін, заголовки на чотири рівні нижчі (`#` → `#####`, `##` → `######`), щоб вони були нижче за `#### Plan`.

###### Нові залежності (погоджено)
- `react-router` 8.x — маршрути `/` і `/pokemon`.
- `motion` 15.x — анімації header, головної сторінки, карток, переходів між сторінками.
- Перед кодом звіряю API обох пакетів з установленою версією і офіційною документацією.

###### Структура FSD (шари: app → pages → widgets → features → entities → shared)
Кожен slice має публічний API в `index.ts`. Імпорти йдуть лише вниз по шарах. Між slice-ами одного шару — лише через `index.ts`.

```
src/
  main.tsx                         → рендерить app
  app/
    App.tsx                        MotionConfig(reducedMotion="user") + RouterProvider
    router.tsx                     маршрути: / → HomePage, /pokemon → PokemonCatalogPage, * → редирект на /
    layouts/RootLayout.tsx         Header + <Outlet/> з анімованим переходом сторінок
    styles/index.css               перенесено з src/index.css
  pages/
    home/ui/HomePage.tsx           головна сторінка
    pokemon-catalog/ui/PokemonCatalogPage.tsx
  widgets/
    header/ui/Header.tsx           компактний анімований header
    pokemon-catalog/ui/PokemonCatalog.tsx      стани loading / error / success + Load more
    pokemon-catalog/model/usePokemonCatalog.ts перенесено з src/hooks
  entities/
    pokemon/api/pokemonApi.ts      fetchPokemonPage, toPokemon (з src/api/pokeapi.ts)
    pokemon/model/types.ts         з src/types/pokemon.ts
    pokemon/lib/format.ts          з src/lib/format.ts
    pokemon/ui/PokemonCard.tsx, PokemonGrid.tsx, PokemonGridSkeleton.tsx
  shared/
    api/http.ts                    getJson, ApiError, isAbortError (загальне з pokeapi.ts)
    config/env.ts                  POKEAPI_BASE_URL (VITE_POKEAPI_BASE_URL)
    ui/                            shadcn: alert, badge, button, card, skeleton + LoadingIndicator, ErrorMessage
    lib/utils.ts                   cn (shadcn)
    test/setup.ts                  налаштування Vitest
```
- Шару `features` поки немає: окремих дій користувача, крім «Load more» всередині віджета, немає. Не створюю порожніх папок.
- `components.json`: аліаси shadcn → `@/shared/ui`, `@/shared/lib/utils`, `@/shared/lib`, `@/shared/lib/hooks`; `css` → `src/app/styles/index.css`. Тоді нові компоненти shadcn потраплятимуть у `shared/ui`.
- Логіка коду не змінюється, лише переїжджає. Старі файли видаляю після перенесення.

###### Header (`widgets/header`)
- `sticky top-0`, висота 64 px на початку сторінки, 52 px після скролу > 16 px.
- При скролі вниз: плавно зменшується висота і логотип, з'являються напівпрозорий фон із `backdrop-blur`, нижня рамка і м'яка тінь. Анімація через `motion` (`useScroll` + `useMotionValueEvent`, `animate` для висоти/тіні).
- Зміст: логотип-іконка + «Pokédex» (посилання на `/`), навігація «Home» і «Pokémon» з анімованим підкресленням активного пункту (`layoutId`).
- Великий блок-заголовок із Feature 1 прибираю; на сторінці каталогу лишається компактний заголовок «Pokémon» з коротким описом.

###### Головна сторінка (`pages/home`), текст англійською
- Hero по центру екрана: надзаголовок, заголовок «Explore the world of Pokémon», короткий опис сайту (каталог, номери, типи, дані з PokéAPI).
- По центру кнопка shadcn `Button` «Go to Pokémon» з іконкою `ArrowRight` (lucide) → `Link` на `/pokemon`.
- Під кнопкою 3 картки-переваги (shadcn `Card` + іконки lucide): «Browse the catalog», «See every type», «Live data from PokéAPI».
- Анімації (`motion`):
  - поява тексту hero по черзі (fade + slide-up, stagger);
  - кнопка: м'яке «дихання» тіні, при hover — зсув стрілки й підйом;
  - декоративні фонові кола/градієнти в кольорах типів, що повільно «плавають»;
  - картки-переваги з'являються при прокрутці (`whileInView`).
- Кольори, тіні, радіуси, шрифти — з наявних CSS-змінних у `index.css`.

###### Анімації на сторінці каталогу
- Картки з'являються з невеликим stagger (fade + slide-up). Нова порція після «Load more» анімується лише для нових карток.
- Перехід між сторінками: fade + невеликий зсув (`AnimatePresence` у `RootLayout`).
- Усе з `MotionConfig reducedMotion="user"`: при `prefers-reduced-motion` рух вимикається.

###### README.md (англійською)
Опис проєкту, стек, вимоги (Node 24), скрипти (`dev`, `build`, `lint`, `test`, `preview`), структура FSD з правилом імпортів, змінна `VITE_POKEAPI_BASE_URL`, посилання на PokéAPI.

###### `.github/workflows/ci.yml`
На `push` і `pull_request`: checkout → setup-node (Node 24, кеш npm) → `npm ci` → `npm run lint` → `npm test` → `npm run build`. Версії дій беру актуальні з їхньої документації.

###### Тести
- Переношу наявні тести поруч із кодом: `entities/pokemon/api/pokemonApi.test.ts`, `widgets/pokemon-catalog/ui/PokemonCatalog.test.tsx` (ті самі 4 сценарії).
- Нові тести:
  - `pages/home/ui/HomePage.test.tsx`: видно опис і кнопку «Go to Pokémon»; клік веде на `/pokemon` (через `createMemoryRouter`).
  - `widgets/header/ui/Header.test.tsx`: посилання «Home» і «Pokémon» ведуть на правильні маршрути; активний пункт позначено `aria-current="page"`.
- У `shared/test/setup.ts` додаю заглушки `IntersectionObserver` і `matchMedia` для jsdom (потрібні `motion`).

###### Перевірка
1. `npm test`, `npm run lint`, `npm run build` — усі проходять.
2. Запуск dev-сервера в окремому порту (5174), бо на 5173 уже працює ваш процес (PID 11984). Його я не чіпаю.
3. У Chrome: головна сторінка — знімок; кнопка «Go to Pokémon» по центру; клік веде на `/pokemon`.
4. Header: знімок на початку сторінки і після скролу вниз; перевірити висоту (64 → 52 px) і появу фону/тіні через `getBoundingClientRect` і computed style.
5. Каталог: картки, «Load more», стани завантаження і помилки — як у Feature 1.
6. Кнопка «Назад» у браузері повертає на `/`. Пряме відкриття `/pokemon` працює.
7. Консоль: навести всі помилки й попередження.
8. Звіт: що перевірено, що видно, що не перевірено (наприклад, плавність анімацій на слабких пристроях, reduced motion у ОС).

###### Поза межами
Без коміту (лише на ваш запит). Без змін у `.gitignore`. Без лінтера меж FSD (наприклад, Steiger) — можу додати окремо.

### Code review

`/code-review` знайшов 2 проблеми, обидві з позначкою «important».

1. `src/shared/api/http.ts:37` — якщо запит скасовано під час читання тіла (`response.json()`), `catch` перетворював `AbortError` на `ApiError` «PokéAPI sent data that could not be read». Хук `usePokemonCatalog` не впізнавав скасування і показував помилку для запиту, який лише замінено новим.
   Рішення: спершу ви спитали, чи правка прибирає причину, чи ховає симптом. Потім вирішили виправити. Виправлено: у `http.ts` `AbortError` передається далі; у хуку кожна зміна стану пропускається, якщо `controller.signal.aborted`. Додано тести, які падали до виправлення.
2. `src/widgets/header/ui/Header.tsx:29` — sticky header займав місце в потоці і зменшувався з 64 до 52 px після скролу > 16 px. На сторінці, трохи вищій за вікно, це змінювало положення скролу, і header по колу то зменшувався, то збільшувався.
   Рішення: ви вирішили виправити. Виправлено: sticky-обгортка завжди займає 64 px, зменшується лише header усередині неї. Додано структурний тест.

### After review

1. Пояснити, чи запропоновані правки прибирають причину, чи лише ховають симптом.
2. Виправити обидві помилки.

### Browser check

Початкова версія каталогу (http://localhost:5173):
- Відкрив сторінку → картки з номером і ім'ям; на першому знімку зображень не видно, бейджі всіх типів, крім FIRE, порожні; DOM показав, що зображення завантажені.
- Після виправлення змінних кольорів (`@theme static`) зробив новий знімок → зображення видно, бейджі GRASS, FIRE, WATER, BUG кольорові.
- Навів курсор на картку Charmander → картка піднялась, тінь сильніша, рамка в кольорі типу.
- Клікнув «Load more» → через 2,5 с DOM ще показував 24 картки; на наступному знімку і в DOM — 48 карток, остання #048 Venonat.
- Змінив розмір вікна до 400 px через `resize_window` → розмір вікна не змінився.
- Вставив iframe шириною 375 px → 1 колонка, горизонтальної прокрутки немає.
- Розширив iframe до 768 px → 2 колонки (з урахуванням смуги прокрутки ширина менша за `md`).
- Перезапустив сервер із недосяжним `VITE_POKEAPI_BASE_URL` і перезавантажив сторінку → «Couldn't load Pokémon», причина і кнопка «Try again».
- Підмінив `fetch` на затримку 4 с і клікнув «Try again» → «Loading Pokémon…» зі спінером і скелетами, потім 24 картки.
- Підмінив `fetch` на відхилення і клікнув «Load more» → «Couldn't load more Pokémon», 24 картки лишились.
- Підмінив `fetch` на затримку 3 с і клікнув «Try again» під помилкою «Load more» → кнопка «Loading…», вимкнена, зі спінером; потім 48 карток.
- Прочитав консоль → лише службові повідомлення Vite, помилок немає.

Після переходу на FSD, нового header і головної сторінки (http://localhost:5174):
- Відкрив `/` → hero з описом, кнопка «Go to Pokémon» по центру, кольорові плями на фоні, header 64 px.
- Прокрутив на 400 px → header 52 px, напівпрозорий фон із розмиттям і тінь; з'явились 3 картки-переваги.
- Клікнув «Go to Pokémon» → відкрилась `/pokemon`, 24 картки, активний пункт «Pokémon», сторінка вгорі.
- Клікнув «Load more» → 48 карток; повернувся назад через `history.back()` → відкрилась `/`.
- Підмінив `fetch` на відхилення і клікнув «Pokémon» у меню → «Couldn't load Pokémon».
- Підмінив `fetch` на затримку 3 с і клікнув «Try again» → «Loading Pokémon…» і скелети, потім 24 картки.
- Відкрив `/pokemon` напряму → 24 картки.
- Перейшов на `/does-not-exist` через `history.pushState` → перенаправлення на `/`.
- Вставив iframe шириною 375 px з `/` → горизонтальної прокрутки немає, header 64 px, кнопка по центру і видима.
- Прочитав консоль → 2 винятки «A listener indicated an asynchronous response by returning true, but the message channel closed before a response was received»; гіпотеза — їх кидає розширення браузера, не застосунок.

Під час рев'ю (http://localhost:5174):
- Відкрив `/pokemon` у стані помилки в iframe 900×800 і прокрутив на 20 px → сторінка не вища за вікно, прокрутки немає, header 64 px.
- Зробив сторінку на 20 px вищою за вікно і прокрутив на 20 px (до виправлення) → header коливався між 58 і 61 px, `scrollY` — між 14 і 17.
- Повторив той самий сценарій після виправлення → header зупинився на 52 px, `scrollY` 20, зсув контенту 0 px, посилання «Home» клікається, клік у прозору смугу під header потрапляє на сторінку.
- Відкрив `/pokemon` і прокрутив на 300 px → header 52 px, вигляд правильний.
- Прочитав консоль → помилок немає.
