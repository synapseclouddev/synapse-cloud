import { useState } from "react";

import { runModule } from "@/lib/jobs";

import { Section, TextField } from "./fields";
import { RunForm } from "./form";
import { FileUpload } from "./upload";
import { integer } from "./validate";

export function ModuleForm({ hidden }: { hidden: boolean }) {
  const [module, setModule] = useState<File[]>([]);
  const [inputs, setInputs] = useState<File[]>([]);
  const [args, setArgs] = useState("image-resize /in /out 256");
  const [batch, setBatch] = useState("4");
  const [memory, setMemory] = useState("512");
  const [timeout, setTimeoutSecs] = useState("300");

  const errors = { batch: integer(batch, 1), memory: integer(memory, 1), timeout: integer(timeout, 1) };
  const invalid = !module.length || !inputs.length || Object.values(errors).some(Boolean);

  const send = () =>
    runModule({
      module: module[0],
      inputs,
      batch: Number(batch),
      args: args.trim(),
      memoryMb: Number(memory),
      timeoutSecs: Number(timeout),
    });

  return (
    <RunForm hidden={hidden} invalid={invalid} send={send}>
      <Section title="Module">
        <FileUpload label="Module" hint="Drop the .wasm module or click" accept=".wasm" files={module} onChange={setModule} />
      </Section>

      <Section title="Inputs">
        <FileUpload label="Input files" hint="Drop input files or click" multiple files={inputs} onChange={setInputs} />
      </Section>

      <Section title="Execution" className="sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TextField label="Arguments" value={args} onChange={setArgs} />
        <TextField label="Files per task" numeric value={batch} onChange={setBatch} error={errors.batch} />
      </Section>

      <Section title="Resources" className="sm:grid-cols-3">
        <TextField label="Memory" numeric unit="MB" value={memory} onChange={setMemory} error={errors.memory} />
        <TextField label="Timeout" numeric unit="s" value={timeout} onChange={setTimeoutSecs} error={errors.timeout} />
      </Section>
    </RunForm>
  );
}
