import { Button } from "pixel-retroui";
import type { ButtonHTMLAttributes, CSSProperties } from "react";

type Variant = "primary" | "neutral";

type PixelButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

/** Единая нежно-оранжевая тема для pixel-retroui Button. */
export default function PixelButton({
  variant = "neutral",
  className,
  style,
  ...rest
}: PixelButtonProps) {
  const colors =
    variant === "primary"
      ? { bg: "#ff8c1c", textColor: "#f0f0f0" }
      : { bg: "#ffead6", textColor: "#e35f00" };
  return (
    <Button
      {...rest}
      className={`pixel-btn ${className ?? ""}`}
      borderColor="#e35f00"
      shadow="#e35f00"
      {...colors}
      style={{ margin: 4, ...(style as CSSProperties | undefined) }}
    />
  );
}
