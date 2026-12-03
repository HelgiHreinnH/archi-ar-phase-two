import type { CSSProperties } from "react";

interface ShapeProps {
  /** Position, size and colour (Tailwind classes). */
  className: string;
  /** Where the shape starts before it slides into place: "x, y". */
  from?: string;
  /** Delay in ms before it moves. */
  d?: number;
  /**
   * "inview": front page, starts when its section scrolls into view and then drifts slowly.
   * "mount": logged-in part, slides in once when the page opens and stays still.
   */
  animate?: "inview" | "mount";
}

/** One soft colour shape that sits partly behind a photo or a row of cards. */
const Shape = ({ className, from = "24px, 24px", d = 260, animate = "inview" }: ShapeProps) => {
  const [sx, sy] = from.split(",").map((v) => v.trim());
  return (
    <div
      aria-hidden="true"
      className={`${animate === "mount" ? "shape-in" : "shape"} pointer-events-none absolute rounded-[2.5rem] ${className}`}
      style={{ "--sx": sx, "--sy": sy, "--d": `${d}ms` } as CSSProperties}
    />
  );
};

export default Shape;
