import { Card } from "pixel-retroui";
import type { CSSProperties, ReactNode } from "react";

type PixelCardProps = {
  children: ReactNode;
  className?: string;
  /** Цвет фона карточки, по умолчанию тёплый кремовый */
  bg?: string;
  /** Переопределение базовых отступов (по умолчанию p-4, внешний отступ 4px) */
  style?: CSSProperties;
};

/**
 * Обёртка над pixel-retroui Card с единой нежно-оранжевой темой.
 * Отступы задаются инлайном, потому что CSS-модуль библиотеки
 * перебивается только inline-стилями и утилитами верхнего слоя.
 */
export default function PixelCard({
  children,
  className,
  bg = "#ffffff",
  style,
}: PixelCardProps) {
  return (
    <Card
      className={`pixel-card ${className ?? ""}`}
      bg={bg}
      textColor="#2f232b"
      borderColor="#e35f00"
      shadowColor="#ff8c1c"
      style={{ margin: 4, padding: 16, ...style }}
    >
      {children}
    </Card>
  );
}
