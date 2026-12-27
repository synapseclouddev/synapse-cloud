"use client";

import { useState } from "react";

import { PageHeader } from "@/components/layout/page";
import { Panel } from "@/components/ui/panel";

import { AvailableNodes } from "./available-nodes";
import { CommandForm } from "./command-form";
import { ModuleForm } from "./module-form";
import { RecentJobs } from "./recent-jobs";
import { RunModeTabs, type Mode } from "./tabs";

export function RunView() {
  const [mode, setMode] = useState<Mode>("command");

  return (
    <>
      <PageHeader title="Run" description="Send a command or a WASM module to the cluster." />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
        <Panel>
          <RunModeTabs value={mode} onChange={setMode} />
          <CommandForm hidden={mode !== "command"} />
          <ModuleForm hidden={mode !== "wasm"} />
        </Panel>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
          <AvailableNodes />
          <RecentJobs />
        </div>
      </div>
    </>
  );
}
