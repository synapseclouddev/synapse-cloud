import { Laptop, Monitor, RaspberryPi, Router, Server, Tower } from "./devices";
import { Art, DotGrid, Flow, MINT } from "./iso";
import { FileStack, ResultFolder } from "./objects";

const LINKS = [
  { d: "M112 262V318Q112 330 124 330H206", duration: 4, delay: 0, ends: [[112, 262], [206, 330]] },
  { d: "M606 270V318Q606 330 594 330H496", duration: 5.5, delay: 1.2, ends: [[606, 270], [496, 330]] },
  { d: "M514 488H362Q350 488 350 476V462", duration: 4.6, delay: 2.1, ends: [[514, 488], [350, 462]] },
];

export function Cluster() {
  return (
    <Art viewBox="0 0 720 560" className="h-auto w-full">
      <DotGrid id="hero" width={720} height={560} />
      {LINKS.map((link) => (
        <g key={link.d}>
          <Flow d={link.d} duration={link.duration} delay={link.delay} />
          <Flow d={link.d} duration={link.duration + 1.5} delay={link.delay + 2} />
          {link.ends.map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" fill={MINT} stroke="none" />)}
        </g>
      ))}
      <Server x={350} y={300} scale={1.45} brand />
      <Laptop x={118} y={142} scale={1.3} delay={0.4} />
      <Tower x={606} y={152} scale={1.3} />
      <RaspberryPi x={608} y={470} scale={1.4} />
    </Art>
  );
}

export function StepServer() {
  return (
    <Art viewBox="0 0 320 240" className="h-auto w-full max-w-[320px]">
      <Server x={160} y={120} scale={0.92} />
    </Art>
  );
}

export function StepMachines() {
  return (
    <Art viewBox="0 0 320 240" className="h-auto w-full max-w-[320px]">
      <Monitor x={200} y={114} scale={1.05} />
      <Laptop x={112} y={156} />
    </Art>
  );
}

export function StepFiles() {
  return (
    <Art viewBox="0 0 320 240" className="h-auto w-full max-w-[320px]">
      <g transform="translate(78 54)">
        <FileStack check />
      </g>
    </Art>
  );
}

export function AgentsRouter() {
  return (
    <Art viewBox="-54 -54 108 118" align="xMinYMid" className="size-24">
      <Router x={0} y={0} />
    </Art>
  );
}

const IN = "M214 250H250C300 250 290 154 340 154H372";
const IN_LOW = "M214 250H250C300 250 290 352 340 352H372";
const OUT = "M524 154H538C590 154 570 250 624 250H650";
const OUT_LOW = "M524 352H538C590 352 570 250 624 250H650";

const code = <path className="ln" d="m38 26-12 10 12 10M58 26l12 10-12 10M52 22 44 50" stroke={MINT} />;

export function DistributedJob() {
  return (
    <Art viewBox="0 0 820 500" className="h-auto w-full">
      <DotGrid id="job" width={820} height={500} />
      {[IN, IN_LOW].map((d) => <Flow key={d} d={d} duration={6} packet={false} />)}
      {[OUT, OUT_LOW].map((d) => <Flow key={d} d={d} duration={6} packet={false} />)}
      {[IN, IN_LOW].map((d) => <path key={d} className="job-in" d={d} pathLength={100} stroke={MINT} strokeWidth="8" />)}
      {[OUT, OUT_LOW].map((d) => <path key={d} className="job-out" d={d} pathLength={100} stroke={MINT} strokeWidth="8" />)}
      <path d="m364 147 9 7-9 7M364 345l9 7-9 7M644 243l9 7-9 7" stroke={MINT} />
      <g transform="translate(40 190)">
        <FileStack count={4} />
      </g>
      <Laptop x={450} y={145} scale={1.15} screen={<g className="working">{code}</g>} />
      <Laptop x={450} y={353} scale={1.15} screen={<g className="working">{code}</g>} delay={1} />
      <g transform="translate(662 186)">
        <ResultFolder />
      </g>
    </Art>
  );
}
