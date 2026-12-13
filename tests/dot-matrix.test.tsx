import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import DotMatrixBackground from "../src/components/DotMatrixBackground";

afterEach(cleanup);

/**
 * Фон не должен ронять приложение там, где WebGL2 недоступен.
 * В jsdom getContext("webgl2") не возвращает контекст — тот же путь,
 * что и в браузере без WebGL2 (ogl откатывается на webgl1, а шейдеры
 * написаны на GLSL ES 3.00).
 */
describe("DotMatrixBackground", () => {
  it("рисует CSS-фолбэк, когда WebGL2 недоступен", async () => {
    const { container } = render(<DotMatrixBackground />);

    await waitFor(() => {
      expect(
        container.querySelector('[data-testid="dot-matrix-fallback"]'),
      ).toBeTruthy();
    });

    // Фолбэк нарисован, WebGL-контейнер скрыт
    const webglLayer = container.querySelector(
      '[data-testid="dot-matrix-fallback"]',
    );
    expect(webglLayer?.getAttribute("aria-hidden")).toBe("true");
  });

  it("не падает при рендере без WebGL", () => {
    expect(() => render(<DotMatrixBackground />)).not.toThrow();
  });
});
