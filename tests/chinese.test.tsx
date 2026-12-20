import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../src/App";

afterEach(cleanup);

/** Убираем гейт установки, чтобы был виден контент */
function skipInstallGate(container: HTMLElement) {
  const gate = Array.from(container.querySelectorAll("button")).find(
    (b) => b.textContent?.includes("Продолжить в браузере"),
  );
  if (gate) fireEvent.click(gate);
}

describe("Китайская версия", () => {
  it("переключается на китайский из шапки и показывает только программу", () => {
    const { container, getByRole, getByText, queryByText, queryAllByText } = render(<App />);
    skipInstallGate(container);

    fireEvent.click(getByRole("button", { name: "Переключить язык на китайский" }));

    // Программа «Электронная коммерция» — заголовок и ключевые блоки
    expect(getByText(/“电子商务”硕士项目/)).toBeTruthy();
    expect(getByText(/为什么这是中国学生的理想选择/)).toBeTruthy();
    expect(getByText(/你将获得的三大核心能力/)).toBeTruthy();
    expect(getByText(/独特的教学模式/)).toBeTruthy();
    expect(getByText(/中国学生入学重要提示/)).toBeTruthy();
    // Обучение — на русском языке
    expect(getByText(/授课语言为俄语/)).toBeTruthy();

    // Остальные разделы приложения китайцам не показываются
    expect(queryAllByText("Галерея профессий").length).toBe(0);
    expect(queryAllByText("Клуб").length).toBe(0);
    expect(queryAllByText("Игра").length).toBe(0);
    // Связанные профессии не переводим — их нет
    expect(queryByText("Связанные профессии")).toBeNull();
  });

  it("возвращается к русскому языку", () => {
    const { container, getByRole, getAllByText } = render(<App />);
    skipInstallGate(container);

    fireEvent.click(getByRole("button", { name: "Переключить язык на китайский" }));
    fireEvent.click(getByRole("button", { name: "切换到俄语" }));

    expect(getAllByText("Галерея профессий").length).toBeGreaterThan(0);
  });
});
