"use client";

import { Copy } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RemoteInstallChoice } from "@/features/desktop/remote-install";
import { AppFrame, Checkbox, Field, Heading, Snippet } from "./ui";

const ignore = () => {};

function TitledCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <p className="border-b border-border px-4 py-3 text-sm font-medium">{title}</p>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Good({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <span className="size-2 shrink-0 rounded-full bg-status-ok" />
      {label}
    </p>
  );
}

export function DesktopSetupMock() {
  return (
    <div className="mock-app flex justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-3xl space-y-4">
        <p className="flex items-center gap-2 font-semibold">
          <Logo /> synapse
        </p>

        <div className="grid items-start gap-4 md:grid-cols-2">
          <TitledCard title="Run a server">
            <p className="text-sm text-secondary">Start a cluster on this machine. The owner signs in to it from other machines with this email and password.</p>

            <Field label="Email" />
            <Field label="Password" hint="At least 12 characters." />
            <Field label="Repeat the password" />

            <Checkbox>
              Let other machines on this network join
              <span className="block text-xs text-muted-foreground">The connection is not encrypted. Use it on a network you trust.</span>
            </Checkbox>

            <Button className="w-full">Run a server</Button>
          </TitledCard>

          <TitledCard title="Join a cluster">
            <p className="text-sm text-secondary">Let this machine run tasks of a cluster. Pipelines of the cluster run on this computer with your user&apos;s permissions and no sandbox.</p>

            <Field label="Server address" placeholder="http://192.168.0.10:7878" />
            <Checkbox>I own this cluster</Checkbox>
            <Field label="Token" hint="The join token only adds this machine. The admin token also opens the nodes and jobs." />
            <RemoteInstallChoice allowed onChange={ignore} />

            <Button className="w-full">Join a cluster</Button>
          </TitledCard>
        </div>
      </div>
    </div>
  );
}

export function DesktopServerMock() {
  return (
    <AppFrame active="This machine" desktop>
      <Heading title="This machine" description="Runs a server while the app is open.">
        <Button variant="outline">Stop the server</Button>
      </Heading>

      <Card>
        <CardContent className="space-y-4">
          <Good label="Server running" />
          <Snippet label="Server address" text="http://192.168.0.10:7878" />

          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" variant="outline">
              <Copy className="!size-3.5" strokeWidth={1.75} /> Copy admin token
            </Button>
            <span className="text-xs text-muted-foreground">Use it with the command line. Whoever has it controls the cluster.</span>
          </div>
        </CardContent>
      </Card>
    </AppFrame>
  );
}

export function DesktopWorkerMock() {
  return (
    <AppFrame active="This machine" desktop>
      <Heading title="This machine" description="Runs tasks of a cluster while the app is open.">
        <Button variant="outline">Leave the cluster</Button>
      </Heading>

      <Card>
        <CardContent className="space-y-4">
          <Good label="Connected" />
          <p className="text-sm text-secondary">Pipelines of the cluster run on this computer with your user&apos;s permissions and no sandbox.</p>

          <dl className="grid grid-cols-3 gap-4 text-sm">
            {[["Running", 1], ["Completed", 17], ["Failed", 0]].map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs text-secondary">{name}</dt>
                <dd className="text-lg font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <RemoteInstallChoice allowed onChange={ignore} />
        </CardContent>
      </Card>

      <div className="mt-4">
        <TitledCard title="Docker">
          <p className="text-sm text-secondary">Docker is installed and does not answer. Tasks that run in an image go to other machines until it does. Synapse notices it by itself.</p>
          <Button>Start Docker</Button>
        </TitledCard>
      </div>
    </AppFrame>
  );
}
