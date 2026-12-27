import type { Hours, NodeLimits } from "@/lib/api";

const DAY = 24 * 60;
const CORE = 1000;
const GIGABYTE = 1024;

export interface LimitsForm {
  cores: string;
  gigabytes: string;
  timed: boolean;
  from: string;
  to: string;
}

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

const wrap = (minutes: number) => ((minutes % DAY) + DAY) % DAY;

export const local = (utc: number, offset: number) => clock(wrap(utc - offset));

const utc = (time: string, offset: number) => {
  const [hours, minutes] = time.split(":").map(Number);

  return wrap(hours * 60 + minutes + offset);
};

const rounded = (value: number) => String(Math.round(value * 100) / 100);

export const read = (limits: NodeLimits, offset: number): LimitsForm => ({
  cores: limits.cpu_millis ? rounded(limits.cpu_millis / CORE) : "",
  gigabytes: limits.memory_mb ? rounded(limits.memory_mb / GIGABYTE) : "",
  timed: !!limits.hours,
  from: limits.hours ? local(limits.hours.from, offset) : "22:00",
  to: limits.hours ? local(limits.hours.to, offset) : "06:00",
});

export function write(form: LimitsForm, offset: number): NodeLimits {
  const limits: NodeLimits = {};

  if (form.cores) {
    limits.cpu_millis = Math.round(Number(form.cores) * CORE);
  }

  if (form.gigabytes) {
    limits.memory_mb = Math.round(Number(form.gigabytes) * GIGABYTE);
  }

  if (form.timed) {
    limits.hours = { from: utc(form.from, offset), to: utc(form.to, offset) };
  }

  return limits;
}

export const span = (hours: Hours, offset: number) => `${local(hours.from, offset)} to ${local(hours.to, offset)}`;

export function summary(limits: NodeLimits, offset: number) {
  const { cores, gigabytes } = read(limits, offset);

  return [cores && `${cores} ${cores === "1" ? "core" : "cores"}`, gigabytes && `${gigabytes} GB`, limits.hours && span(limits.hours, offset)].filter(Boolean).join(" · ");
}
