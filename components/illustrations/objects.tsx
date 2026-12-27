import { Art, Box, FILL, MINT, project, rightFace, topFace } from "./iso";

export function FileStack({ count = 3, check = false }: { count?: number; check?: boolean }) {
  const cards = Array.from({ length: count }, (_, i) => i);
  const corner = "M8 0H80l24 24v102a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8Z";

  return (
    <g>
      {cards.map((i) => {
        const front = i === count - 1;

        return (
          <g key={i} transform={`translate(${i * 19} ${i * 13}) skewY(-9)`}>
            <path className="ln" d={front ? corner : "M8 0h88a8 8 0 0 1 8 8v118a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8Z"} fill={FILL} />
            {front && (
              <g>
                <path className="ln" d="M80 0v18a6 6 0 0 0 6 6h18" />
                <rect className="ln" x="15" y="38" width="74" height="74" rx="4" />
                <circle className="ln" cx="66" cy="58" r="8" />
                <path className="ln" d="m18 102 26-32 20 24 10-10 14 18" />
              </g>
            )}
          </g>
        );
      })}
      {check && (
        <g transform={`translate(${count * 19 + 80} ${count * 13 + 78})`}>
          <circle className="ln" r="24" fill={FILL} stroke={MINT} />
          <path className="ln" d="m-10 1 7 7 13-15" stroke={MINT} />
        </g>
      )}
    </g>
  );
}

export function ResultFolder() {
  return (
    <g transform="skewY(7)">
      <path className="ln" d="M10 10q0-8 8-8h32q6 0 9 6l4 8h68q8 0 8 8v70q0 8-8 8H18q-8 0-8-8Z" fill={FILL} />
      <path className="ln" d="M2 26q0-8 8-8h115q8 0 8 8v72q0 8-8 8H10q-8 0-8-8Z" fill={FILL} />
      <circle className="ln" cx="67" cy="62" r="24" stroke={MINT} />
      <path className="check" d="m56 62 8 8 15-17" pathLength={100} stroke={MINT} strokeWidth="3" />
    </g>
  );
}

export function WasmCube() {
  const corner = (x: number, y: number, z: number) => project(x, y, z).join(" ");

  return (
    <Art viewBox="-34 -42 68 84" align="xMinYMid" className="size-24">
      <Box w={36} d={36} h={36} r={2} />
      <path className="ln" d={`M${corner(0, 0, 36)}L${corner(18, 18, 18)}M${corner(36, 0, 0)}L${corner(18, 18, 18)}M${corner(0, 36, 0)}L${corner(18, 18, 18)}`} strokeDasharray="3 4" />
      <circle className="led" cx={project(18, 18, 18)[0]} cy={project(18, 18, 18)[1]} r="4.5" fill={MINT} stroke="none" />
    </Art>
  );
}

export function Sandbox() {
  return (
    <Art viewBox="-36 -68 72 90" align="xMinYMid" className="size-24">
      <g transform={rightFace(5, 26, 34)}>
        <path className="ln" d="M11 0v-14a15 15 0 0 1 30 0V0M18 0v-14a8 8 0 0 1 16 0V0" />
      </g>
      <Box x={-9} y={-26} w={14} d={52} h={38} r={4} />
      <g transform={rightFace(5, 26, 38)}>
        <path className="led" d="M26 9a6 6 0 0 1 3 11l2 10h-10l2-10a6 6 0 0 1 3-11Z" fill={MINT} stroke="none" />
      </g>
    </Art>
  );
}

export function Retries() {
  return (
    <Art viewBox="-38 -38 76 76" align="xMinYMid" className="size-24">
      <g className="spin">
        <path className="ln" d="M-30 -4a30 30 0 0 1 53-16M30 4a30 30 0 0 1-53 16" />
        <path d="m31-11-15-3 11-12ZM-31 11l15 3-11 12Z" fill={MINT} stroke="none" />
      </g>
    </Art>
  );
}

export function DashboardWindow() {
  return (
    <Art viewBox="-72 -62 76 106" align="xMinYMid" className="size-24">
      <Box x={-5} w={5} d={76} h={54} r={4} />
      <g transform={rightFace(0, 76, 54)}>
        <path className="ln" d="M0 14h76" />
        <g fill={MINT} stroke="none">
          <circle cx="8" cy="7" r="2.2" />
          <circle cx="15" cy="7" r="2.2" />
          <circle cx="22" cy="7" r="2.2" />
        </g>
        <path d="M12 45V34M21 45V28M30 45V22" stroke={MINT} strokeWidth="4" />
        <path className="ln" d="M44 25h22M44 34h22M44 43h16" />
      </g>
    </Art>
  );
}

export function Processor() {
  const pins = [10, 20, 30, 40, 50];

  return (
    <Art viewBox="-70 -26 140 98" align="xMinYMid" className="h-24 w-32">
      {pins.map((p) => (
        <g key={p}>
          <path className="ln" d={`M${project(60, p, 4).join(" ")}L${project(70, p, 4).join(" ")}v7`} />
          <path className="ln" d={`M${project(p, 60, 4).join(" ")}L${project(p, 70, 4).join(" ")}v7`} />
          <path className="ln" d={`M${project(0, p, 4).join(" ")}L${project(-9, p, 4).join(" ")}`} />
          <path className="ln" d={`M${project(p, 0, 4).join(" ")}L${project(p, -9, 4).join(" ")}`} />
        </g>
      ))}
      <Box w={60} d={60} h={8} r={4} />
      <g transform={topFace(0, 0, 8)}>
        <rect className="ln" x="12" y="12" width="36" height="36" rx="3" />
        <rect className="led" x="20" y="20" width="20" height="20" rx="2" stroke={MINT} />
      </g>
    </Art>
  );
}
