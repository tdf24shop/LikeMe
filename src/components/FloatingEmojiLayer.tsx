import { useEffect, useState, type CSSProperties } from 'react';

export interface FloatingEmojiItem {
  id: number;
  emoji: string;
  x: number;
  y: number;
  driftX: number;
  scale: number;
  delayMs: number;
  durationMs: number;
  rotateDeg: number;
}

let burstSeq = 1;

export function createEmojiBurst(
  emoji: string,
  originX: number,
  originY: number,
  count = 6,
): FloatingEmojiItem[] {
  const items: FloatingEmojiItem[] = [];
  for (let i = 0; i < count; i += 1) {
    const spread = (i - (count - 1) / 2) * 18;
    items.push({
      id: burstSeq++,
      emoji,
      x: originX + (Math.random() - 0.5) * 14,
      y: originY,
      driftX: spread + (Math.random() - 0.5) * 16,
      scale: 0.9 + Math.random() * 0.45,
      delayMs: i * 45,
      durationMs: 1050 + Math.floor(Math.random() * 320),
      rotateDeg: Math.round((Math.random() - 0.5) * 28),
    });
  }
  return items;
}

export function FloatingEmojiLayer({
  items,
  onDone,
  contained = false,
}: {
  items: FloatingEmojiItem[];
  onDone?: (id: number) => void;
  contained?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <div
      className={contained ? 'ls-emoji-float-layer contained' : 'ls-emoji-float-layer'}
      aria-hidden="true"
    >
      {items.map((item) => (
        <span
          key={item.id}
          className="ls-emoji-float-item"
          style={
            {
              left: `${item.x}px`,
              top: `${item.y}px`,
              '--drift-x': `${item.driftX}px`,
              '--float-scale': item.scale,
              '--float-rot': `${item.rotateDeg}deg`,
              animationDelay: `${item.delayMs}ms`,
              animationDuration: `${item.durationMs}ms`,
            } as CSSProperties
          }
          onAnimationEnd={() => onDone?.(item.id)}
        >
          {item.emoji}
        </span>
      ))}
    </div>
  );
}

export function useFloatingEmojis() {
  const [items, setItems] = useState<FloatingEmojiItem[]>([]);

  const spawnBurst = (emoji: string, originX: number, originY: number, count = 6) => {
    const burst = createEmojiBurst(emoji, originX, originY, count);
    setItems((prev) => [...prev.slice(-24), ...burst]);
  };

  const removeItem = (id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Fallback cleanup in case reduced-motion skips animationend
  useEffect(() => {
    if (items.length === 0) return;
    const timer = window.setTimeout(() => {
      setItems((prev) => (prev.length > 0 ? [] : prev));
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [items.length]);

  return { items, spawnBurst, removeItem };
}
