import { useEffect, useRef } from "react";
import pose03 from "../../assets/squirrel/sprites/pose-03.png";
import pose1 from "../../assets/squirrel/sprites/pose-1.png";
import pose2 from "../../assets/squirrel/sprites/pose-2.png";
import pose4 from "../../assets/squirrel/sprites/pose-4.png";
import pose5 from "../../assets/squirrel/sprites/pose-5.png";
import pose6 from "../../assets/squirrel/sprites/pose-6.png";
import pose7 from "../../assets/squirrel/sprites/pose-7.png";
import pose8 from "../../assets/squirrel/sprites/pose-8.png";
import pose9 from "../../assets/squirrel/sprites/pose-9.png";
import pose10 from "../../assets/squirrel/sprites/pose-10.png";

/**
 * Соломон на Canvas.
 *
 * Спрайты лежат в `src/assets/squirrel/sprites/` — это подготовленные
 * `scripts/prepare_assets.py` версии присланного арта: все позы приведены
 * к общему холсту 300×340 и одному масштабу, чтобы смена позы не «прыгала».
 *
 * Имя файла — `pose-<поза>.png`. У каждой позы один вид: вариантов
 * загрязнения в игре нет.
 *
 * Поза выбирается по настроению Соломона:
 *
 *   ≥ 75 → радость (3)      ≥ 50 → нейтральная (1)
 *   ≥ 25 → обычные (2, 4, 5, 8, 9, 10)
 *   < 25 → спокойные (4, 8): плачущие позы 11–13 не используются
 *   сон (6) — когда хозяин спит
 *
 * Изображение рисуется с `imageSmoothingEnabled = false`, чтобы сохранить
 * пиксельную чёткость при масштабировании.
 */

/**
 * Спрайты импортируются статически: так сборщик точно кладёт их в бандл и в
 * офлайн-кэш. Динамический `new URL(..., import.meta.url)` Vite не анализирует.
 */
const SPRITES: Record<string, string> = {
  "1": pose1,
  "2": pose2,
  // Поза 3 в новом наборе нет — берём её из старого арта.
  "3": pose03,
  "4": pose4,
  "5": pose5,
  "6": pose6,
  "7": pose7,
  "8": pose8,
  "9": pose9,
  "10": pose10,
};

/** Позы, которые встречаются в «обычном» настроении. */
const ORDINARY_POSES = ["2", "4", "5", "8", "9", "10"];

/**
 * Позы при плохом настроении.
 *
 * Плачущие позы (11, 12, 13) заказчику не подошли и в игре не используются:
 * вместо них показываем спокойные позы — грустный Соломон без слёз.
 */
const SAD_POSES = ["4", "8"];

/**
 * Поза по настроению Соломона.
 *
 * Значение выбирается один раз на «настроенческий» уровень и не меняется
 * от кадра к кадру: иначе «обычная» поза пере скакивала бы при любой
 * перерисовке.
 */
export function poseForMood(solomon: number): string {
  if (solomon >= 75) return "3";
  if (solomon >= 50) return "1";
  if (solomon >= 25) {
    return ORDINARY_POSES[Math.floor(Math.random() * ORDINARY_POSES.length)];
  }
  return SAD_POSES[Math.floor(Math.random() * SAD_POSES.length)];
}

/** Уровень настроения, из которого выбирается поза. */
function moodBucket(solomon: number): "joy" | "neutral" | "ordinary" | "sad" {
  if (solomon >= 75) return "joy";
  if (solomon >= 50) return "neutral";
  if (solomon >= 25) return "ordinary";
  return "sad";
}

/**
 * Ключ спрайта: номер позы.
 *
 * У позы один вид, поэтому ключ — просто номер.
 */
export function spriteKey(
  solomon: number,
  sleeping: boolean,
  basePose?: string,
): string {
  if (sleeping) return "6";
  return basePose ?? poseForMood(solomon);
}

type Props = {
  /** Настроение Соломона, 0…100. */
  mood: number;
  /** Спит ли хозяин (поза сна). */
  sleeping?: boolean;
  /** Высота холста в CSS-пикселях. */
  height?: number;
  className?: string;
};

export default function SolomonSprite({
  mood,
  sleeping = false,
  height = 260,
  className,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const keyRef = useRef<string>("");
  // Поза держится между перерисовками: «обычная» поза не должна
  // перескакивать каждую секунду.
  const poseRef = useRef<string>(poseForMood(mood));
  const bucketRef = useRef<string>(moodBucket(mood));

  useEffect(() => {
    const bucket = moodBucket(mood);
    if (bucket !== bucketRef.current) {
      bucketRef.current = bucket;
      poseRef.current = poseForMood(mood);
    }

    const key = spriteKey(mood, sleeping, poseRef.current);
    if (key === keyRef.current && imageRef.current?.complete) {
      draw(canvasRef.current, imageRef.current);
      return;
    }
    keyRef.current = key;

    const image = new Image();
    image.src = SPRITES[key];
    image.onload = () => {
      imageRef.current = image;
      draw(canvasRef.current, image);
    };
  }, [mood, sleeping]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      height={height}
      width={height}
      aria-label={`Соломон — ${sleeping ? "спит" : "ждёт"}`}
      role="img"
      style={{ imageRendering: "pixelated", maxWidth: "100%" }}
    />
  );
}

/** Отрисовать спрайт по центру холста, сохраняя пропорции. */
function draw(
  canvas: HTMLCanvasElement | null,
  image: HTMLImageElement | null,
): void {
  if (!canvas || !image) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const scale = Math.min(
    canvas.width / image.width,
    canvas.height / image.height,
  );
  const width = image.width * scale;
  const height = image.height * scale;
  ctx.drawImage(
    image,
    (canvas.width - width) / 2,
    canvas.height - height,
    width,
    height,
  );
}
