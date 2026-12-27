import type { ReactNode } from "react";

const COS = 0.866;
const SIN = 0.5;

export const FILL = "#0c0c0e";
export const LINE = "#e4e4e7";
export const MINT = "#86efac";

export type Point = [number, number];

export function project(x: number, y: number, z: number): Point {
  return [(x - y) * COS, (x + y) * SIN - z];
}

export function topFace(x: number, y: number, z: number) {
  const [e, f] = project(x, y, z);

  return `matrix(${COS} ${SIN} ${-COS} ${SIN} ${e} ${f})`;
}

export function rightFace(x: number, y: number, z: number) {
  const [e, f] = project(x, y, z);

  return `matrix(${COS} ${-SIN} 0 1 ${e} ${f})`;
}

export function leftFace(x: number, y: number, z: number) {
  const [e, f] = project(x, y, z);

  return `matrix(${COS} ${SIN} 0 1 ${e} ${f})`;
}

export function rounded(points: Point[], radius: number) {
  const corner = (from: Point, to: Point): Point => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const t = Math.min(radius / length, 0.5);

    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  };

  const fmt = ([x, y]: Point) => `${x.toFixed(2)} ${y.toFixed(2)}`;

  const parts = points.map((point, i) => {
    const before = points[(i + points.length - 1) % points.length];
    const after = points[(i + 1) % points.length];

    return `${i === 0 ? "M" : "L"}${fmt(corner(point, before))}Q${fmt(point)} ${fmt(corner(point, after))}`;
  });

  return `${parts.join("")}Z`;
}

type BoxProps = { x?: number; y?: number; z?: number; w: number; d: number; h: number; r?: number; fill?: string };

export function Box({ x = 0, y = 0, z = 0, w, d, h, r = 3, fill = FILL }: BoxProps) {
  const x1 = x + w;
  const y1 = y + d;
  const z1 = z + h;

  const silhouette = [project(x, y, z1), project(x1, y, z1), project(x1, y, z), project(x1, y1, z), project(x, y1, z), project(x, y1, z1)];
  const top = [project(x, y, z1), project(x1, y, z1), project(x1, y1, z1), project(x, y1, z1)];

  const [ex, ey] = project(x1, y1, z1);
  const [, by] = project(x1, y1, z);

  return (
    <g>
      <path className="ln" d={rounded(silhouette, r)} fill={fill} />
      <path className="ln" d={rounded(top, r)} fill="none" />
      <path className="ln" d={`M${ex} ${ey}V${by}`} />
    </g>
  );
}

export function Art({ viewBox, className, align, children }: { viewBox: string; className?: string; align?: "xMinYMid"; children: ReactNode }) {
  return (
    <svg viewBox={viewBox} preserveAspectRatio={align} className={`ill ${className ?? ""}`} fill="none" stroke={LINE} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

export function DotGrid({ id, width, height }: { id: string; width: number; height: number }) {
  return (
    <g stroke="none">
      <defs>
        <pattern id={`${id}-dots`} width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="1" fill="#3f3f46" />
        </pattern>
        <radialGradient id={`${id}-fade`}>
          <stop offset="0.35" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-mask`}>
          <rect width={width} height={height} fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <rect width={width} height={height} fill={`url(#${id}-dots)`} mask={`url(#${id}-mask)`} />
    </g>
  );
}

export function Flow({ d, duration = 4, delay = 0, packet = true }: { d: string; duration?: number; delay?: number; packet?: boolean }) {
  return (
    <g>
      <path d={d} stroke={MINT} strokeOpacity="0.55" strokeWidth="1.75" strokeDasharray="2 7" />
      {packet && <path className="packet" d={d} pathLength={100} stroke={MINT} strokeWidth="7" style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }} />}
    </g>
  );
}

export function Led({ x, y, r = 2.4, delay = 0 }: { x: number; y: number; r?: number; delay?: number }) {
  return <circle className="led" cx={x} cy={y} r={r} fill={MINT} stroke="none" style={{ animationDelay: `${delay}s` }} />;
}
