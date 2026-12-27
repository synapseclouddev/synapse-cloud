import { BatteryCharging, Wifi } from "lucide-react";
import type { ReactNode } from "react";

function Input({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="mt-2">
      <p className="text-[#A3A3A3]">{label}</p>
      <p className="flex h-7 items-center truncate border-b border-[#A3A3A3]/50">{value}</p>
    </div>
  );
}

function Rule({ label, on }: { label: string; on?: boolean }) {
  return (
    <div className="flex h-8 items-center justify-between gap-3">
      <span>{label}</span>

      <span className={`relative h-3 w-7 shrink-0 rounded-full ${on ? "bg-[#4ADE80]/50" : "bg-white/25"}`}>
        <span className={`absolute -top-0.5 size-4 rounded-full ${on ? "right-0 bg-[#4ADE80]" : "left-0 bg-[#d4d4d4]"}`} />
      </span>
    </div>
  );
}

export function AndroidMock() {
  return (
    <div className="mx-auto flex aspect-[9/19.5] w-full max-w-[270px] flex-col overflow-hidden rounded-[40px] border-[6px] border-border-strong bg-[#0A0A0A] text-xs leading-4 text-white">
      <div className="relative flex h-8 shrink-0 items-center justify-between px-5 text-[11px]">
        <span>14:02</span>
        <span className="absolute left-1/2 top-2.5 size-2.5 -translate-x-1/2 rounded-full bg-border-strong" />

        <span className="flex items-center gap-1.5">
          <Wifi className="size-3" />
          <BatteryCharging className="size-3.5" />
        </span>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden px-4 pt-2">
        <p className="text-xl leading-7">Synapse</p>
        <p className="mt-2 text-[#A3A3A3]">This phone runs WebAssembly tasks of the cluster you join. A task cannot use the network, your files or a shell.</p>
        <p className="mt-2 text-[#4ADE80]">Running 1 tasks. 12 completed, 0 failed.</p>
        <p className="mt-2 flex h-9 items-center justify-center rounded bg-[#3a3a3a] font-medium uppercase tracking-wide">Stop</p>

        <Input label="Server address" value="http://192.168.0.10:7878" />
        <Input label="Join token" value="••••••••••••••••" />
        <Input label="Name of this phone" value="spare-phone" />
        <Input label="Tasks at once" value="1" />
        <Input label="Memory to share, in MB" value="512" />

        <p className="mt-3 text-sm">Work only when</p>
        <Rule label="Charging" on />
        <Rule label="On Wi-Fi or Ethernet" on />
        <Rule label="The screen is off" />

        <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-[#0A0A0A] to-transparent" />
      </div>

      <div className="flex h-6 shrink-0 items-center justify-center">
        <span className="h-1 w-24 rounded-full bg-white/60" />
      </div>
    </div>
  );
}
