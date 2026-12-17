import type { OrientationTest } from "../types/orientation";
import PixelCard from "./PixelCard";

type Props = {
  test: OrientationTest;
  hasProgress: boolean;
  onStart: () => void;
};

export default function TestCard({ test, hasProgress, onStart }: Props) {
  const statementCount = test.blocks.reduce(
    (sum, block) => sum + block.statements.length,
    0,
  );

  return (
    <button
      type="button"
      data-testid="test-card"
      onClick={onStart}
      className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
    >
      <PixelCard style={{ padding: 24, margin: 6 }}>
        <span className="block text-lg font-semibold leading-snug">
          {test.title}
        </span>
        <span className="mt-1 block text-sm text-stone-500">
          {test.subtitle}
        </span>
        <span className="mt-2 block text-sm text-stone-500">
          {statementCount} утверждений в {test.blocks.length} блоках ·{" "}
          {test.tasks.items.length} задач · {test.duration}
          {hasProgress && (
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
              есть прогресс — продолжить
            </span>
          )}
        </span>
        <span className="mt-4 block text-sm font-medium text-orange-700">
          Проверить, подходят ли вам экономические специальности →
        </span>
      </PixelCard>
    </button>
  );
}
