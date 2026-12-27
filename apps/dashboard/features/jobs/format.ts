export function duration(milliseconds: number | null) {
  if (milliseconds === null) {
    return "—";
  }

  if (milliseconds < 1000) {
    return `${Math.max(0, Math.round(milliseconds))}ms`;
  }

  const seconds = Math.floor(milliseconds / 1000);

  if (seconds < 60) {
    return `${seconds}s`;
  }

  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  }

  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  }

  return `${Math.floor(seconds / 86400)}d ${Math.floor((seconds % 86400) / 3600)}h`;
}

export const taskTime = (milliseconds: number | null) =>
  milliseconds !== null && milliseconds >= 1000 && milliseconds < 60000 ? `${(milliseconds / 1000).toFixed(1)}s` : duration(milliseconds);

export function started(milliseconds: number | null) {
  if (milliseconds === null) {
    return "—";
  }

  const date = new Date(milliseconds);
  const time = date.toLocaleTimeString(undefined, { hour12: false });

  return date.toDateString() === new Date().toDateString() ? time : `${date.toLocaleDateString(undefined, { month: "short", day: "numeric" })} ${time}`;
}

export const fullDate = (milliseconds: number | null) =>
  milliseconds === null ? "not started" : new Date(milliseconds).toLocaleString(undefined, { dateStyle: "full", timeStyle: "long" });

export const count = (value: number) => value.toLocaleString("en-US");
