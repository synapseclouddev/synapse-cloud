import { BatteryCharging, Wifi } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const ICONS = {
  home: "M4,10.5 12,4 20,10.5V20H14.5V14H9.5V20H4Z",
  server: "M5,4H19A2,2 0,0 1,21 6V9A2,2 0,0 1,19 11H5A2,2 0,0 1,3 9V6A2,2 0,0 1,5 4ZM5,13H19A2,2 0,0 1,21 15V18A2,2 0,0 1,19 20H5A2,2 0,0 1,3 18V15A2,2 0,0 1,5 13ZM7,7.5H7.01M11,7.5H16M7,16.5H7.01M11,16.5H16",
  serverFilled:
    "M4.5,3H19.5A2.5,2.5 0,0 1,22 5.5V8.5A2.5,2.5 0,0 1,19.5 11H4.5A2.5,2.5 0,0 1,2 8.5V5.5A2.5,2.5 0,0 1,4.5 3ZM4.5,13H19.5A2.5,2.5 0,0 1,22 15.5V18.5A2.5,2.5 0,0 1,19.5 21H4.5A2.5,2.5 0,0 1,2 18.5V15.5A2.5,2.5 0,0 1,4.5 13ZM5.8,7a1.2,1.2 0,1 0,2.4 0a1.2,1.2 0,1 0,-2.4 0ZM5.8,17a1.2,1.2 0,1 0,2.4 0a1.2,1.2 0,1 0,-2.4 0ZM11,6.1H16V7.9H11ZM11,16.1H16V17.9H11Z",
  sliders: "M3,6H7M11,6H21M3,12H13M17,12H21M3,18H5M9,18H21M7,6a2,2 0,1 0,4 0a2,2 0,1 0,-4 0ZM13,12a2,2 0,1 0,4 0a2,2 0,1 0,-4 0ZM5,18a2,2 0,1 0,4 0a2,2 0,1 0,-4 0Z",
  shield: "M12,3 19.5,6V11.5C19.5,16 16.5,19.5 12,21C7.5,19.5 4.5,16 4.5,11.5V6ZM8.8,12 11,14.2 15.2,9.8",
  eye: "M2.5,12C5,7.5 8.3,5.5 12,5.5S19,7.5 21.5,12C19,16.5 15.7,18.5 12,18.5S5,16.5 2.5,12ZM9,12a3,3 0,1 0,6 0a3,3 0,1 0,-6 0Z",
  info: "M3,12a9,9 0,1 0,18 0a9,9 0,1 0,-18 0ZM12,11V16M12,8H12.01",
  chevron: "M6,9.5 12,15.5 18,9.5",
};

function Icon({ name, filled, className }: { name: keyof typeof ICONS; filled?: boolean; className?: string }) {
  const solid = filled && name === "server";

  return (
    <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} fillRule="evenodd" stroke={solid ? "none" : "currentColor"} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={cn("size-6 shrink-0", className)}>
      <path d={ICONS[solid ? "serverFilled" : name]} />
    </svg>
  );
}

const TABS = [
  { label: "Activity", icon: "home" },
  { label: "Connection", icon: "server" },
  { label: "Limits", icon: "sliders" },
] as const;

const Dot = () => <span className="size-2.5 shrink-0 rounded-full bg-[#7BE495]" />;

function Phone({ tab, children }: { tab?: (typeof TABS)[number]["label"]; children: ReactNode }) {
  return (
    <div className="mx-auto flex h-[800px] w-[372px] flex-col overflow-hidden rounded-[52px] border-[6px] border-border-strong bg-[#0A0A0A] text-left text-[14px] leading-[19px] text-[#B0B5B2] [zoom:0.72]">
      <div className="relative flex h-11 shrink-0 items-center justify-between px-7 text-[#F5F5F5]">
        <span>14:02</span>
        <span className="absolute top-4 left-1/2 size-3 -translate-x-1/2 rounded-full bg-border-strong" />

        <span className="flex items-center gap-1.5">
          <Wifi className="size-4" />
          <BatteryCharging className="size-5" />
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden px-4">{children}</div>

      {tab && (
        <div className="flex h-16 shrink-0 border-t border-[#2B2E2C] text-[13px] leading-4">
          {TABS.map(({ label, icon }) => (
            <span key={label} className={cn("flex flex-1 flex-col items-center justify-center gap-1", label === tab && "text-[#7BE495]")}>
              <Icon name={icon} filled={label === tab} />
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="flex h-6 shrink-0 items-center justify-center">
        <span className="h-1 w-28 rounded-full bg-white/60" />
      </div>
    </div>
  );
}

function Title({ text }: { text: string }) {
  return (
    <div className="flex min-h-[72px] items-center justify-between py-3">
      <p className="text-[26px] leading-8 font-bold text-[#F5F5F5]">{text}</p>

      <span className="flex h-8 items-center gap-2 rounded-2xl border border-[#7BE495] bg-[#0F1C14] px-3 text-[#F5F5F5]">
        <Dot />
        Running
      </span>
    </div>
  );
}

const Heading = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("text-[18px] leading-6 font-bold text-[#F5F5F5]", className)}>{children}</p>;

const Box = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn("rounded-xl border border-[#2B2E2C] bg-[#141615] p-4", className)}>{children}</div>;

function Input({ label, value, unit, icon }: { label: string; value: string; unit?: string; icon?: "eye" | "chevron" }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="mt-3 mb-1.5">{label}</p>

      <p className="flex h-12 items-center rounded-lg border border-[#6B706D] bg-[#0A0A0A] px-3">
        <span className="min-w-0 flex-1 truncate text-[16px]">{value}</span>
        {unit}
        {icon && <Icon name={icon} className={cn("text-[#F5F5F5]", icon === "chevron" && "size-5")} />}
      </p>
    </div>
  );
}

function Notice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3", className)}>
      <Icon name="info" className="text-[#F5F5F5]" />
      {children}
    </p>
  );
}

function Rule({ label, on }: { label: string; on?: boolean }) {
  return (
    <div className="flex h-[52px] items-center justify-between border-[#2B2E2C] text-[16px] text-[#F5F5F5]/50 not-first:border-t">
      {label}

      <span className={cn("relative h-3.5 w-9 rounded-full", on ? "bg-[#7BE495]/25" : "bg-white/15")}>
        <span className={cn("absolute -top-[3px] size-5 rounded-full", on ? "right-0 bg-[#4d8a5c]" : "left-0 bg-[#5c5c5c]")} />
      </span>
    </div>
  );
}

const Secondary = ({ children }: { children: ReactNode }) => (
  <p className="mt-4 flex h-[52px] items-center justify-center gap-2.5 rounded-[10px] border border-[#7BE495] bg-[#0A0A0A] text-[16px] font-bold text-[#F5F5F5]">{children}</p>
);

export function ActivityMock() {
  return (
    <Phone tab="Activity">
      <Title text="Synapse" />

      <div className="rounded-xl border border-[#2A4A35] bg-[#0F1C14] p-4">
        <p className="flex items-center gap-3 text-[20px] leading-7 font-bold text-[#F5F5F5]">
          <Dot />
          Worker is running
        </p>
        <p className="mt-1 pl-[22px]">Running tasks of the cluster.</p>

        <div className="mt-4 flex border-t border-[#2B2E2C] pt-4 text-center">
          {[[1, "Running"], [12, "Completed"], [0, "Failed"]].map(([value, label]) => (
            <div key={label} className="flex-1 border-[#2B2E2C] not-first:border-l">
              <p className="text-[26px] leading-8 font-bold text-[#F5F5F5]">{value}</p>
              <p>{label}</p>
            </div>
          ))}
        </div>
      </div>

      <Secondary>
        <span className="size-2.5 bg-[#F5F5F5]" />
        Stop worker
      </Secondary>

      <Heading className="mt-6">This device</Heading>

      <Box className="mt-3 py-1">
        {[["Device", "spare-phone"], ["Concurrent tasks", "1"], ["Shared memory", "512 MB"]].map(([label, value]) => (
          <p key={label} className="flex h-12 items-center justify-between border-[#2B2E2C] not-first:border-t">
            {label}
            <span className="text-[16px] font-bold text-[#F5F5F5]">{value}</span>
          </p>
        ))}
      </Box>

      <Box className="mt-4 flex items-start gap-4">
        <Icon name="shield" className="size-7 text-[#7BE495]" />

        <div>
          <p className="text-[16px] leading-[22px] font-bold text-[#F5F5F5]">Commands run in Synapse Linux</p>
          <p className="mt-1">It is a separate app and does not hold the key of this phone. Commands can use the network, so let only people you trust send work.</p>
        </div>
      </Box>
    </Phone>
  );
}

export function ConnectionMock() {
  return (
    <Phone tab="Connection">
      <Title text="Connection" />

      <Box>
        <Heading>Cluster</Heading>
        <Input label="Server address" value="http://192.168.0.10:7878" />
        <Input label="Join token" value="••••••••••••••••••••" icon="eye" />
      </Box>

      <Box className="mt-4">
        <Heading>Device</Heading>
        <Input label="Device name" value="spare-phone" />
      </Box>

      <Notice className="mt-4">Stop the worker to edit connection settings.</Notice>
    </Phone>
  );
}

export function LimitsMock() {
  return (
    <Phone tab="Limits">
      <Title text="Execution limits" />
      <Notice className="mb-4">Stop the worker to edit the limits.</Notice>

      <Box>
        <Heading>Resources</Heading>

        <div className="flex gap-3">
          <Input label="Concurrent tasks" value="1" />
          <Input label="Shared memory" value="512" unit="MB" />
        </div>
      </Box>

      <Box className="mt-4 pb-1">
        <Heading>Run only when</Heading>

        <div className="mt-1">
          <Rule label="Charging" on />
          <Rule label="On Wi-Fi or Ethernet" on />
          <Rule label="Screen is off" />
        </div>
      </Box>

      <Box className="mt-4">
        <Heading>Battery protection</Heading>

        <div className="flex gap-3">
          <Input label="Minimum battery" value="30" unit="%" />
          <Input label="Max. temperature" value="40" unit="°C" />
        </div>
      </Box>

      <Box className="mt-4">
        <Heading>Schedule</Heading>

        <div className="flex gap-3">
          <Input label="From" value="22:00" icon="chevron" />
          <Input label="To" value="06:00" icon="chevron" />
        </div>
      </Box>
    </Phone>
  );
}

export function LinuxMock() {
  const heading = "text-[16px] leading-[22px] font-bold text-[#F5F5F5]";

  return (
    <Phone>
      <p className="pt-4 text-[26px] leading-8 font-bold text-[#F5F5F5]">Synapse Linux</p>

      <Box className="mt-4">
        <p className={heading}>Ready to run commands.</p>
        <p className="mt-1">Runs the shell commands of your cluster in Debian, for the app Synapse on this phone. Join the cluster and set the rules there.</p>
      </Box>

      <Box className="mt-4">
        <p className={heading}>Let only people you trust send work</p>
        <p className="mt-1">Commands use the network of this phone, its processor and its storage. They cannot read the node key, the join token, your files or other apps. Android keeps those apart.</p>
      </Box>

      <p className="mt-4 flex h-[52px] items-center justify-center rounded-[10px] border border-[#7BE495] text-[16px] text-[#F5F5F5]">Open-source licences</p>
    </Phone>
  );
}
