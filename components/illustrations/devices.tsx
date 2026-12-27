import type { ReactNode } from "react";
import { Box, FILL, Led, MINT, leftFace, project, rightFace, topFace } from "./iso";

type Placement = { x: number; y: number; scale?: number };

function Place({ x, y, scale = 1, cx, cy, children }: Placement & { cx: number; cy: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) scale(${scale}) translate(${-cx} ${-cy})`}>{children}</g>;
}

export function Server({ brand = false, ...at }: Placement & { brand?: boolean }) {
  return (
    <Place {...at} cx={0} cy={-50}>
      {[0, 36, 72].map((z, layer) => (
        <g key={z}>
          <Box x={-58} y={-58} z={z} w={116} d={116} h={28} r={9} />
          <g transform={rightFace(58, 58, z + 28)}>
            {[0, 1, 2].map((i) => <Led key={i} x={14 + i * 11} y={15} delay={layer * 0.7 + i * 0.45} />)}
            <rect className="ln" x="62" y="12" width="40" height="5" rx="2.5" />
          </g>
          <g transform={leftFace(-58, 58, z + 28)}>
            <path className="ln" d="M14 15h34" strokeOpacity="0.45" />
          </g>
        </g>
      ))}
      {brand && (
        <g transform="translate(0 -100) scale(1 0.6)" stroke="#fafafa" strokeWidth="6">
          <path d="M-22-22 22 22M22-22-22 22" />
          {[[0, 0, 8], [-22, -22, 5], [22, -22, 5], [-22, 22, 5], [22, 22, 5]].map(([cx, cy, r]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill="#fafafa" stroke="none" />)}
        </g>
      )}
    </Place>
  );
}

export function Laptop({ screen, delay = 0, ...at }: Placement & { screen?: ReactNode; delay?: number }) {
  return (
    <Place {...at} cx={-12} cy={3}>
      <Box x={-5} y={0} z={0} w={5} d={96} h={74} r={4} />
      <g transform={rightFace(0, 96, 74)}>
        <rect className="ln" x="6" y="6" width="84" height="60" rx="2" />
        {screen}
      </g>
      <Box x={0} y={0} z={0} w={72} d={96} h={6} r={4} />
      <g transform={topFace(0, 0, 6)}>
        {[0, 1, 2, 3].map((row) => [0, 1, 2, 3, 4, 5, 6, 7].map((col) => (
          <rect key={`${row}-${col}`} className="ln" x={9 + row * 9} y={9 + col * 10} width="6" height="7" rx="1" strokeOpacity="0.6" />
        )))}
        <rect className="ln" x="50" y="32" width="16" height="32" rx="2" />
      </g>
      <g transform={rightFace(72, 96, 6)}>
        <Led x={84} y={3} r={1.8} delay={delay} />
      </g>
    </Place>
  );
}

export function Tower(at: Placement) {
  return (
    <Place {...at} cx={0} cy={-58}>
      <Box x={-24} y={-36} w={48} d={72} h={116} r={5} />
      <g transform={rightFace(24, 36, 116)}>
        <rect className="ln" x="10" y="12" width="52" height="8" rx="2" />
        <rect className="ln" x="10" y="27" width="52" height="8" rx="2" />
        <circle className="ln led" cx="36" cy="55" r="7" stroke={MINT} />
        <path className="ln" d="M14 80h44M14 89h44M14 98h44" strokeOpacity="0.45" />
      </g>
      <g transform={leftFace(-24, 36, 116)}>
        <path className="ln" d="M10 92h28M10 100h28" strokeOpacity="0.45" />
      </g>
    </Place>
  );
}

export function Monitor(at: Placement) {
  return (
    <Place {...at} cx={-45} cy={-12}>
      <Box x={-18} y={34} w={34} d={42} h={4} />
      <Box x={-8} y={48} z={4} w={6} d={14} h={30} r={1} />
      <Box x={-2} y={0} z={30} w={5} d={110} h={82} r={4} />
      <g transform={rightFace(3, 110, 112)}>
        <rect className="ln" x="6" y="6" width="98" height="68" rx="2" />
        <Led x={55} y={78} r={1.6} delay={1.3} />
      </g>
    </Place>
  );
}

export function RaspberryPi(at: Placement) {
  return (
    <Place {...at} cx={-14} cy={30}>
      <Box w={60} d={92} h={5} r={6} />
      <g transform={topFace(0, 0, 5)}>
        {[[6, 6], [54, 6], [6, 86], [54, 86]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} className="ln" cx={cx} cy={cy} r="2.5" />)}
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} fill="#e4e4e7" stroke="none">
            <circle cx="10" cy={16 + i * 5.4} r="1.3" />
            <circle cx="15" cy={16 + i * 5.4} r="1.3" />
          </g>
        ))}
      </g>
      <Box x={24} y={36} z={5} w={20} d={20} h={4} r={1} />
      <g transform={topFace(29, 41, 9)}>
        <path className="led" d="M5 0 10 5 5 10 0 5Z" fill={MINT} stroke="none" />
      </g>
      <Box x={38} y={4} z={5} w={24} d={18} h={14} r={1.5} />
      <Box x={38} y={66} z={5} w={24} d={20} h={12} r={1.5} />
      <Box x={20} y={72} z={5} w={12} d={16} h={6} r={1} />
      <g transform={topFace(20, 14, 5)}>
        <Led x={4} y={4} r={2} delay={0.9} />
      </g>
    </Place>
  );
}

export function Router(at: Placement) {
  const antenna = (y: number) => {
    const [x0, y0] = project(8, y, 20);

    return <rect className="ln" x={x0 - 2.5} y={y0 - 44} width="5" height="44" rx="2.5" fill={FILL} />;
  };

  return (
    <Place {...at} cx={-18} cy={-1}>
      <Box w={38} d={80} h={20} r={4} />
      {antenna(66)}
      {antenna(18)}
      <g transform={rightFace(38, 80, 20)}>
        {[0, 1, 2].map((i) => <Led key={i} x={48 + i * 9} y={10} delay={i * 0.6} />)}
      </g>
    </Place>
  );
}
