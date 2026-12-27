import { Logo } from "@/components/logo";
import { AppFrame, Btn, CopyIcon, Field } from "./ui";

const card = "overflow-hidden rounded-lg border border-border bg-surface";

export function DesktopSetupMock() {
  return (
    <div className="mock-app @container flex justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-3xl space-y-4">
        <p className="flex items-center gap-2 font-semibold">
          <Logo /> synapse
        </p>

        <div className="grid items-start gap-4 @xl:grid-cols-2">
          <div className={card}>
            <p className="border-b border-border px-4 py-3 text-sm font-medium">Run a server</p>

            <div className="space-y-4 p-4">
              <p className="text-sm text-secondary">Start a cluster on this machine. The owner signs in to it from other machines with this email and password.</p>

              <Field label="Email" placeholder="you@example.com" />
              <Field label="Password" hint="At least 12 characters." />

              <p className="flex items-start gap-2 text-sm">
                <span className="mt-1 size-3.5 shrink-0 rounded-sm border border-border-hover" />
                <span>
                  Let other machines on this network join
                  <span className="block text-xs text-muted-foreground">The connection is not encrypted. Use it on a network you trust.</span>
                </span>
              </p>

              <Btn className="w-full">Run a server</Btn>
            </div>
          </div>

          <div className={card}>
            <p className="border-b border-border px-4 py-3 text-sm font-medium">Join a cluster</p>

            <div className="space-y-4 p-4">
              <p className="text-sm text-secondary">Let this machine run WebAssembly tasks of a cluster.</p>
              <Field label="Server address" placeholder="http://192.168.0.10:7878" />
              <Field label="Token" hint="The join token only adds this machine. The admin token also opens the nodes and jobs." />
              <Btn className="w-full">Join a cluster</Btn>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DesktopServerMock() {
  return (
    <AppFrame active="This machine" desktop>
      <div className="mb-4 flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div>
          <p className="text-[26px] font-semibold leading-8">This machine</p>
          <p className="mt-1.5 text-[15px] text-secondary">Runs a server while the app is open.</p>
        </div>

        <Btn variant="outline" className="self-start">Stop the server</Btn>
      </div>

      <div className={card}>
        <div className="space-y-4 p-4">
          <p className="flex items-center gap-2 text-sm">
            <span className="size-2 rounded-full bg-status-ok" />
            Server running
          </p>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs text-secondary">Server address</span>
              <CopyIcon />
            </div>

            <pre className="overflow-hidden rounded-md border border-border-subtle bg-background p-3 font-mono text-xs">http://192.168.0.10:7878</pre>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Btn variant="outline">
              <CopyIcon /> Copy admin token
            </Btn>
            <span className="text-xs text-muted-foreground">Use it with the command line. Whoever has it controls the cluster.</span>
          </div>
        </div>
      </div>
    </AppFrame>
  );
}
