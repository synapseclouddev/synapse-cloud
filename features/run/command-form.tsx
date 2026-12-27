import { useState } from "react";

import { LazyCodeEditor } from "@/components/ui/lazy-code-editor";
import { list, MAX_CPUS, MAX_RETRIES, runCommand } from "@/lib/jobs";

import { Section, TextField } from "./fields";
import { RunForm } from "./form";
import { decimal, integer } from "./validate";

export function CommandForm({ hidden }: { hidden: boolean }) {
  const [command, setCommand] = useState("");
  const [runsOn, setRunsOn] = useState("");
  const [avoid, setAvoid] = useState("");
  const [tolerates, setTolerates] = useState("");
  const [image, setImage] = useState("");
  const [shards, setShards] = useState("1");
  const [memory, setMemory] = useState("0");
  const [cpus, setCpus] = useState("0");
  const [timeout, setTimeoutSecs] = useState("3600");
  const [retries, setRetries] = useState("0");

  const errors = {
    shards: integer(shards, 1),
    memory: integer(memory, 0),
    cpus: decimal(cpus, MAX_CPUS),
    timeout: integer(timeout, 1),
    retries: integer(retries, 0, MAX_RETRIES),
  };
  const invalid = !command.trim() || Object.values(errors).some(Boolean);

  const send = () =>
    runCommand({
      command: command.trim(),
      shards: Number(shards),
      runsOn: list(runsOn),
      avoid: list(avoid),
      tolerates: list(tolerates),
      image: image.trim(),
      memoryMb: Number(memory),
      timeoutSecs: Number(timeout),
      retries: Number(retries),
      cpus: Number(cpus),
    });

  return (
    <RunForm hidden={hidden} invalid={invalid} send={send}>
      <div className="h-[216px] resize-y overflow-hidden rounded-control border border-border">
        <LazyCodeEditor language="shell" label="Command" placeholder="echo shard $SYNAPSE_SHARD of $SYNAPSE_SHARDS" value={command} onChange={setCommand} />
      </div>

      <Section title="Execution" className="sm:grid-cols-2">
        <TextField label="Labels (runs-on)" placeholder="windows, gpu" value={runsOn} onChange={setRunsOn} />
        <TextField label="Docker image" placeholder="alpine:3" value={image} onChange={setImage} />
        <TextField label="Avoid" placeholder="on-battery, node:laptop" value={avoid} onChange={setAvoid} />
        <TextField label="Tolerates" placeholder="gpu" value={tolerates} onChange={setTolerates} />
      </Section>

      <Section title="Resources" className="sm:grid-cols-2 lg:grid-cols-5">
        <TextField label="Shards" numeric value={shards} onChange={setShards} error={errors.shards} />
        <TextField label="Reserved memory" numeric unit="MB" value={memory} onChange={setMemory} error={errors.memory} />
        <TextField label="Reserved CPUs" numeric value={cpus} onChange={setCpus} error={errors.cpus} />
        <TextField label="Timeout" numeric unit="s" value={timeout} onChange={setTimeoutSecs} error={errors.timeout} />
        <TextField label="Retries" numeric value={retries} onChange={setRetries} error={errors.retries} />
      </Section>
    </RunForm>
  );
}
