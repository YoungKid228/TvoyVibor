# 01 — Исправить фон с цифрами и знаками в браузерах без WebGL2

**Тип:** UI-этап. **Зависимости:** нет. **Результат:** фон виден везде, приложение не падает.

## Задача

На фоне страницы есть переливающийся слой из мелких цифр и знаков. В части браузеров
он не виден, а на деле страница целиком белая. Нужно найти и устранить причину,
сохранив текущий вид в обычном Chrome.

## Причина (доказано)

1. `src/components/DotMatrixBackground.tsx` использует `ogl` 1.0.11. Конструктор
   `Renderer` в `node_modules/ogl/src/core/Renderer.js` запрашивает `webgl2`, а если
   браузер/настройки/VM его не дают — тихо откатывается на `webgl`.
2. Все четыре шейдера компонента (`perlinVertexShader`, `perlinFragmentShader`,
   `dotVertexShader`, `dotFragmentShader`) написаны на GLSL ES 3.00 и начинаются
   с `#version 300 es`. В контексте `webgl` они не компилируются. Прямой прогон
   этих же строк в headless Chromium дал для всех четырёх:
   `ERROR: 0:1: '' : unsupported shader version 300`.
3. `ogl` не бросает исключение при неудачной компиляции: `Program.js` пишет
   warning в консоль. Первый же `renderer.render()` вызывает необработанный
   `TypeError: Cannot read properties of undefined (reading 'forEach')` в
   `Program.use`, React снимает дерево — белый экран.
4. Воспроизведение: открыть страницу с `page.addInitScript`, подменяющим
   `HTMLCanvasElement.prototype.getContext` так, чтобы `webgl2` возвращал `null`.
   В логах: `Vertex shader is not compiled.`, `WebGL: INVALID_OPERATION: useProgram: program not valid`,
   `pageerror: TypeError ... forEach`, `body.innerText === ""`.
   В обычном режиме те же цифры и знаки видны, `body` заполнен.

Итог: проблема не в CSS и не в цвете палитры, а в отсутствии проверки WebGL2
и в отсутствии не-WebGL фолбэка. Дополнительно: набор глифов
`"1234567890$%^$£€*8"` содержит дубли `$` и `8`, а глифы `£`/`€` зависят от
системного моноширинного шрифта; это не причина исчезновения, но inconsistently
выглядит в разных браузерах.

## Файлы

**Меняем:**

- `src/components/DotMatrixBackground.tsx` — проверка WebGL2 до создания программ, фолбэк, защита рендера, потеря контекста, набор глифов.
- `tests/ui.test.tsx` или новый `tests/dot-matrix.test.tsx` — тест фолбэка в jsdom.
- `tests/dot-matrix.spec.ts` (новый e2e) — проверка обоих режимов в реальном браузере.

**Не меняем:** `src/components/AppShell.tsx` (параметры `colors`, `className`, вуаль),
`src/components/AsciiBackground.tsx`, шапку, навигацию, PWA-конфигурацию.

## Шаги

1. В `DotMatrixBackground.tsx` ввести состояние режима:
   `const [mode, setMode] = useState<"webgl2" | "fallback">("webgl2");`
   и ключ переинициализации `const [rendererKey, setRendererKey] = useState(0);`.
   Добавить `useState` к существующему импорту из React.

2. В первом `useEffect` (тот, что создаёт `Renderer`) сразу после obtaining `container`
   обернуть создание рендерера в `try/catch` и проверить capability **до** создания
   `Program`, `Mesh`, `RenderTarget` и глиф-атласа:
   ```
   let renderer: any;
   try {
     renderer = new Renderer({ dpr: ..., alpha: true, premultipliedAlpha: false });
   } catch {
     setMode("fallback");
     return;
   }
   if (!renderer.isWebgl2) {
     const c = renderer.gl?.canvas;
     if (c?.parentElement === container) container.removeChild(c);
     setMode("fallback");
     return;
   }
   container.appendChild(renderer.gl.canvas);
   ```
   Свойство `isWebgl2` есть в ogl 1.0.11 — это не выдуманный API.
   Важно: проверять именно свойство созданного рендерера, а не отдельный
   `document.createElement("canvas").getContext("webgl2")`, потому что отдельный
   canvas может получить контекст, а рабочий — нет (лимит контекстов).

3. Обернуть первый `renderOnce()` и тело обоих animation loop в `try/catch`.
   В `catch`: отменить RAF, удалить canvas из `container`, снять слушатели и
   `setMode("fallback")`. Это убирает белый экран даже при нестандартном
   драйвере, который сообщил WebGL2, но не смог скомпилировать шейдер.

4. Добавить обработку потери контекста на canvas рендерера:
   - `webglcontextlost` → `event.preventDefault()`, остановить цикл, `setMode("fallback")`;
   - `webglcontextrestored` → `setRendererKey(k => k + 1)` и `setMode("webgl2")`.
   Подключить `rendererKey` к массиву зависимостей первого `useEffect`, чтобы
   реинициализация действительно происходила. Слушатели снять в cleanup.

5. В `return` компонента вместо единственного `<div ref={containerRef}>` сделать:
   - WebGL-ветку с `ref={containerRef}` (как сейчас);
   - фолбэк-ветку с `data-testid="dot-matrix-fallback"` и `aria-hidden="true"`.
   Фолбэк — обычный CSS-слой без WebGL: `backgroundColor: bgColor`,
   `backgroundImage: radial-gradient(circle, ${colors[1] ?? "#F0C9A0"} 1px, transparent 1.5px)`,
   `backgroundSize: "${Math.max(8, mapCellSizeUiToShader(cellSize))}px ...px"`.
   Повтор узлов/знаков в фолбэке не требуется: важны стабильный фон и отсутствие белого экрана.

6. В пресете `DotMatrixBackground` заменить `characters: "1234567890$%^$£€*8"`
   на `"0123456789$%^&*#"` — без дублей и без символов, которых может не быть
   в системном моноширинном шрифте. В `buildGlyphAtlas` оставить уже существующий
   `try/catch`, но при провале дополнительно выставлять `uUseGlyphAtlas = 0`,
   чтобы режим точек работал без атласа.

7. Тесты:
   - в jsdom (`tests/dot-matrix.test.tsx`) смокнуть рендер компонента: `getContext` для WebGL2 возвращает `null`,
     поэтому должен отрисоваться `data-testid="dot-matrix-fallback"` и не должно быть `pageerror`;
   - в e2e (`tests/dot-matrix.spec.ts`) два сценария:
     а) обычная загрузка: на странице есть контент (`body.innerText` содержит «Выбери свой вариант теста» или «Установите приложение»), ошибок `pageerror` нет;
     б) `page.addInitScript` с подменой `getContext("webgl2") → null`: контент на месте, `[data-testid="dot-matrix-fallback"]` виден, `pageerror` пустой.
     Сделать снимок экрана обоих сценариев в `test-results/` и сверить глазами, что фон не белый.

## Что должно получиться

- В Chrome с WebGL2 внешний вид шапки и фона не меняется: цифры, `$`, `%`, `^` остаются.
- В браузере/окружении без WebGL2 вместо белого экрана рисуется статичный точечный фон,
  весь остальной интерфейс работает.
- Ни в одном сценарии нет необработанного исключения из `ogl`.

## Проверка

```
npm test
npm run build
# остановить dev-сервер на 4173, если он запущен
npx playwright test tests/dot-matrix.spec.ts
```

Ожидаемо: юниты проходят (базовые 127 + новые), сборка проходит, оба e2e-сценария проходят.
В отчёте привести фактические выводы: сколько тестов прошло, какие именно ошибки
появлялись до правки и исчезли после.

## Чек-лист приёмки

- [ ] Проверка `renderer.isWebgl2` стоит до создания `Program` и глиф-атласа.
- [ ] При отсутствии WebGL2 рендерится `data-testid="dot-matrix-fallback"`.
- [ ] Первый `renderOnce()` и оба RAF защищены от исключения.
- [ ] Обработаны `webglcontextlost` / `webglcontextrestored`.
- [ ] Набор глифов не содержит дублей и экзотических символов.
- [ ] E2E с отключённым WebGL2: контент страницы присутствует, `pageerror` пустой.
- [ ] `AppShell.tsx` не изменён.

## Отчёт

По формату из `00-COMMON-CONTEXT.md`. Отдельно указать, каким именно воспроизведением
подтверждена причина (подмена `getContext` и текст ошибки из консоли).
