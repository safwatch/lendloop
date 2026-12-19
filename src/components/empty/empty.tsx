"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { useId } from "react";
import { EmptyImageDefault } from "./illustrations/EmptyImageDefault";

export type EmptyAccent = "default" | "primary";
export type EmptyAppearance = "outlined" | "filled";
export type EmptyBackdrop = "floor" | "grid" | "rings" | "none";

export interface EmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** The illustration. Defaults to the default illustration. Pass `null` for none. */
  image?: ReactNode;
  /** A short heading, such as "No notifications". */
  title?: ReactNode;
  /** A line of text under the title. */
  description?: ReactNode;
  /** Actions, such as buttons, shown under the text. */
  children?: ReactNode;
  /** `"default"` draws the illustration in grays, `"primary"` in the primary color. */
  accent?: EmptyAccent;
  /** `"outlined"` draws lines only, `"filled"` also fills the shapes with a light tint. */
  appearance?: EmptyAppearance;
  /** The faint pattern behind the illustration. Defaults to `"floor"`. */
  backdrop?: EmptyBackdrop;
}

/**
 * An empty state: an animated line illustration, a title, a description and,
 * often, the next step. It moves on hover and holds still under reduced motion.
 */
export function Empty({
  image,
  title,
  description,
  children,
  accent = "default",
  appearance = "outlined",
  backdrop = "floor",
  className,
  ...props
}: EmptyProps) {
  const art = image === undefined ? <EmptyImageDefault /> : image;
  const classes = [
    "empty",
    accent === "primary" && "empty--primary",
    appearance === "filled" && "empty--filled",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className={classes} {...props}>
      {art != null && art !== false && (
        <div className="empty__image">
          {backdrop !== "none" && <Backdrop kind={backdrop} />}
          {art}
        </div>
      )}
      {title != null && <div className="empty__title">{title}</div>}
      {description != null && (
        <div className="empty__description">{description}</div>
      )}
      {children != null && <div className="empty__actions">{children}</div>}
    </div>
  );
}

// The backdrop is drawn around the image's centre, in pixels. The floor's
// tiles run along the illustrations' own ground axes, two across to one down.
// 24px of padding above the 100px image
const CENTER = 74;
const TILE = 28;
const CELL = 28;
const RINGS = [76, 132, 196, 268, 348];
const SPAN_X = 800;
const SPAN_Y = 600;

/** The same shaded cells on every render, so server and client agree. */
function scatter(count: number, span: number, rows: number, seed: number) {
  let s = seed;
  const next = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: count }, () => ({
    c: Math.floor(next() * span) - span / 2,
    r: Math.floor(next() * rows) - rows / 2,
    odd: next() < 0.5,
    o: (0.4 + next() * 0.6).toFixed(2),
    d: (3 + next() * 5).toFixed(2),
    t: (-next() * 8).toFixed(2),
  }));
}
const GRID_CELLS = scatter(60, 20, 12, 7);
const FLOOR_TILES = scatter(46, 12, 12, 11);

// The pattern fades out before the box's edges. The mask's colors are alpha only.
const FADE: Record<string, string> = {
  floor: "radial-gradient(ellipse 200px 110px at 50% 74px,#000 30%,transparent)",
  grid: "radial-gradient(ellipse 200px 120px at 50% 74px,#000 30%,transparent)",
  rings: "radial-gradient(ellipse 680px 520px at 50% 120px,#000 45%,transparent)",
};
const EDGES = "linear-gradient(#0000,#000 24px,#000 calc(100% - 24px),#0000)";
const SURFACE = "var(--empty-surface,var(--empty-background,Canvas))";

function Backdrop({ kind }: { kind: "floor" | "grid" | "rings" }) {
  const id = useId().replace(/[^\w-]/g, "");
  const line = "var(--empty-backdrop-line)";
  const cell = "var(--empty-backdrop-cell)";
  const blink = (t: { o: string; d: string; t: string }) =>
    ({
      "--o": t.o,
      animationDuration: `${t.d}s`,
      animationDelay: `${t.t}s`,
    }) as CSSProperties;
  const a = TILE;
  const b = TILE / 2;
  const mask = `${FADE[kind]},${EDGES}`;
  return (
    <div
      aria-hidden="true"
      className="empty__backdrop"
      style={{
        maskImage: mask,
        maskComposite: "intersect",
        WebkitMaskImage: mask,
        WebkitMaskComposite: "source-in",
      }}
    >
      <svg
        aria-hidden="true"
        width={SPAN_X}
        height={SPAN_Y}
        viewBox={`${-SPAN_X / 2} ${-SPAN_Y / 2} ${SPAN_X} ${SPAN_Y}`}
        style={{
          top: CENTER - SPAN_Y / 2,
          marginLeft: -SPAN_X / 2,
        }}
      >
        {kind === "rings" &&
          RINGS.map((r, i) => (
            <circle
              key={r}
              r={r}
              fill="none"
              stroke={line}
              className="empty__ring"
              style={{ animationDelay: `${i * 0.35}s` }}
            />
          ))}
        {kind === "grid" && (
          <>
            <defs>
              <pattern
                id={`${id}g`}
                width={CELL}
                height={CELL}
                x={-CELL / 2}
                y={-CELL / 2}
                patternUnits="userSpaceOnUse"
              >
                <path d={`M${CELL} 0V${CELL}H0`} fill="none" stroke={line} />
              </pattern>
            </defs>
            {GRID_CELLS.map((t, i) => (
              <rect
                // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
                key={i}
                x={t.c * CELL - CELL / 2}
                y={t.r * CELL - CELL / 2}
                width={CELL}
                height={CELL}
                fill={cell}
                className="empty__cell"
                style={blink(t)}
              />
            ))}
            <rect
              x={-SPAN_X / 2}
              y={-SPAN_Y / 2}
              width={SPAN_X}
              height={SPAN_Y}
              fill={`url(#${id}g)`}
            />
          </>
        )}
        {kind === "floor" && (
          <>
            <defs>
              <pattern
                id={`${id}f`}
                width={2 * a}
                height={2 * b}
                x={-a}
                y={-b}
                patternUnits="userSpaceOnUse"
              >
                <path
                  d={`M0 ${b}L${a} 0L${2 * a} ${b}L${a} ${2 * b}Z`}
                  fill="none"
                  stroke={line}
                />
              </pattern>
              <radialGradient id={`${id}u`}>
                <stop offset="0" stopColor={SURFACE} stopOpacity=".85" />
                <stop offset=".6" stopColor={SURFACE} stopOpacity=".6" />
                <stop offset="1" stopColor={SURFACE} stopOpacity="0" />
              </radialGradient>
            </defs>
            {FLOOR_TILES.map((t, i) => {
              const cx = (t.odd ? a : 0) + 2 * a * t.c;
              const cy = (t.odd ? b : 0) + 2 * b * t.r;
              return (
                <path
                  // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list
                  key={i}
                  d={`M${cx} ${cy - b}l${a} ${b}l${-a} ${b}l${-a} ${-b}Z`}
                  fill={cell}
                  className="empty__cell"
                  style={blink(t)}
                />
              );
            })}
            <rect
              x={-SPAN_X / 2}
              y={-SPAN_Y / 2}
              width={SPAN_X}
              height={SPAN_Y}
              fill={`url(#${id}f)`}
            />
            {/* the lines fade under the illustration's plinth */}
            <ellipse cx={0} cy={22} rx={86} ry={40} fill={`url(#${id}u)`} />
          </>
        )}
      </svg>
    </div>
  );
}
