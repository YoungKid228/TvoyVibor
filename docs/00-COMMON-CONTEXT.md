# 00 — Общий контекст (вставлять перед каждым этапом)

## Проект

Работаем в существующем репозитории `C:\Users\Hozyain\Documents\projects\pwaproject`
(далее — `<repo>`). Это клиентское PWA без сервера: React 18 + TypeScript + Vite 6 +
Tailwind 4, vitest 3 (jsdom) для юнитов, Playwright для e2e, `ogl` 1.0.11 для WebGL-фона.
Все команды выполняются из `<repo>` в bash (не PowerShell).

## Команды

| Действие | Команда |
|---|---|
| Установка зависимостей | `npm install` |
| Dev-сервер | `npm run dev -- --host 127.0.0.1 --port 4173` → `http://127.0.0.1:4173/` |
| Юниты | `npm test` (vitest, `describe/it`, файлы `tests/**/*.test.{ts,tsx}`) |
| E2E | `npx playwright test` (baseURL `http://127.0.0.1:4173`, сервер поднимается через `npm run preview`) |
| Сборка | `npm run build` (`tsc -b && vite build`) |
| Симуляция тестов | `node_modules/.bin/vite-node scripts/validate_tests.ts` (скрипт создаётся на этапе 2) |

Dev-сервер и Playwright используют один порт 4173. Перед e2e остановите свой dev-сервер,
иначе `reuseExistingServer` подхватит dev-сборку вместо `preview`.

## Измеренное состояние на момент написания пакта

Перепроверьте командами, прежде чем считать расхождение регрессией:

- `npm test` — 11 файлов, **127 тестов, все проходят** (замер до изменений).
- `src/data/professions.json` — ровно 10 профессий, 4 программы, ID не меняются.
- `src/data/tests.json` — 20 вопросов, 2 теста; оба теста ссылаются на
  **один и тот же набор** из 20 вопросов, второй отличается только обратным
  порядком `questionIds`. Проверка: `python -c "import json;d=json.load(open('src/data/tests.json',encoding='utf-8'));print(set(d['tests'][0]['questionIds'])==set(d['tests'][1]['questionIds']))"` → `True`.
- Среди 20 вопросов только **12 уникальных векторов весов**: q01/q02/q12,
  q03/q04, q05/q09, q06/q07/q08/q18, q14/q15 дублируются.
- `node_modules/ogl` версии 1.0.11: `Renderer` сначала запрашивает `webgl2`,
  при отказе — `webgl`. Исходник: `node_modules/ogl/src/core/Renderer.js`.
- Все четыре GLSL-шейдера в `src/components/DotMatrixBackground.tsx` начинаются
  с `#version 300 es`. Проверка в headless Chromium: при компиляции в контексте
  `webgl` все четыре дают `ERROR: 0:1: '' : unsupported shader version 300`.
- При принудительном отключении `webgl2` страница становится пустой: консоль
  показывает `Vertex shader is not compiled.`, `WebGL: INVALID_OPERATION: useProgram: program not valid`,
  затем необработанный `TypeError: Cannot read properties of undefined (reading 'forEach')`
  в `Program.use → Mesh.draw → Renderer.render → renderOnce`.

## Незыблемое

- Не менять `src/data/professions.json`, `professionDetails.json`, `programs.json`,
  `directions.json`: на их ID ссылаются галерея, программы и навигация.
- Не менять формулу подсчёта в `scoreTest`: `points = w × (answer − 3)`,
  шкала 1–5, пропуск исключается из `raw/min/max`.
- Не менять `src/components/AppShell.tsx`, `App.tsx`, `HomePage.tsx`, `storage.ts`
  без прямого требования в этапе.
- Не добавлять новые зависимости. `vite-node` уже есть в node_modules как часть vitest.
- Не чинить файлы `.playwright-mcp/`, `dist/`, `runs.json` и прочие артефакты.
- Не считать доказанным то, что не подтверждено командой; в отчёте отдельно
  называть проверенное и предположение.

## Порядок и стиль правок

1. Сначала прочитать актуальный файл целиком; не полагаться на выдержку из пакта,
   если другой этап уже изменил его.
2. Править минимальным диффом: не переформатировать соседние файлы и не переименовывать
   символы, не упомянутые в этапе.
3. После каждого этапа запускать его команды проверки и записывать фактический вывод
   (числа, имена тестов, текст ошибок) в отчёт.

## Формат отчёта этапа

```
ЭТАП: NN
ИЗМЕНЕНО: <список файлов с repo-относительными путями>
РЕЗУЛЬТАТ: <что видит пользователь / какие данные получает следующий этап>
ПРОВЕРКИ: <команда → фактический вывод, включая числа>
НЕ ИЗМЕНЕНО: <что сознательно оставлено>
ОТКРЫТЫЕ ВОПРОСЫ: <только если есть; иначе "нет">
```
