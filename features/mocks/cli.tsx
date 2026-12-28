import { cn } from "@/lib/utils";
import { Window } from "./frame";

export const SESSIONS = [
  {
    id: "nodes",
    label: "Nodes and tools",
    text: `$ synapse nodes
ID     KEY          NAME               OS       ARCH      CPU  RAM(MB)  STATE      RUN  DONE WRONG
a-1    1ed8fc67732d desk-pc            macos    x86_64     12     4096  online       0     0     0
       tools: cargo 1.94.1, cmake 4.5.0, gcc 21.0.0, git 2.50.1, go 1.25.4, java 17.0.19, make 3.81, maven 3.9.16, node 25.2.1, php 8.4.14, python 3.13.9, ruby 2.6.10
a-2    18e1efb75381 mini-pc            macos    x86_64     12     2048  online       0     0     0
       tools: cargo 1.94.1, cmake 4.5.0, gcc 21.0.0, git 2.50.1, go 1.25.4, java 17.0.19, make 3.81, maven 3.9.16, node 25.2.1, php 8.4.14, python 3.13.9, ruby 2.6.10`,
  },
  {
    id: "run",
    label: "Run",
    text: `$ synapse run 'echo hello from $(uname -s) $(uname -m)'
sent (run-1798407370027-8facf00c), waiting...
hello from Darwin x86_64

$ synapse run --requires dotnet dotnet --version
Error: server answered 422 Unprocessable Entity: no node of this cluster accepts this task: the tool dotnet is missing`,
  },
  {
    id: "workflow",
    label: "Shards and files",
    text: `$ cat ci.yml
jobs:
  test:
    requires: python
    shards: 4
    artifacts: report.txt
    steps:
      - run: sleep 2; echo "shard $SYNAPSE_SHARD of $SYNAPSE_SHARDS ok" | tee report.txt
  report:
    needs: test
    files-from: test
    steps:
      - run: cat needs/test/*/report.txt

$ synapse workflow ci.yml
sent wf-1798407370554
the server runs it even if you stop this command; \`synapse cancel wf-1798407370554\` stops it
=== test: running
=== test: done
=== test: Completed on mini-pc in 2125 ms
shard 1 of 4 ok
=== test: Completed on mini-pc in 2125 ms
shard 2 of 4 ok
=== test: Completed on desk-pc in 2125 ms
shard 3 of 4 ok
=== test: Completed on desk-pc in 2125 ms
shard 4 of 4 ok
=== report: running
=== report: done
=== report: Completed on desk-pc in 107 ms
shard 1 of 4 ok
shard 2 of 4 ok
shard 3 of 4 ok
shard 4 of 4 ok
workflow succeeded: 2 jobs`,
  },
  {
    id: "submit",
    label: "Files in parallel",
    text: `$ synapse gen-images --out ./imgs --count 32
wrote 32 images (1600x1200) to ./imgs

$ synapse submit --module image-resize.wasm --input ./imgs --out ./resized --batch 4
submitted 32 files as 8 tasks of up to 4 (job-1798346547, module 772c7d1f06a0)
8/8 done, 0 running, 0 failed

node                  tasks     avg task
desk-pc                   4       1167ms
mini-pc                   4       1185ms

32 files in ./resized, wall 4.27s (7.5 img/s)`,
  },
  {
    id: "describe",
    label: "Task events",
    text: `$ synapse describe wf-1798407370554-test
task 2 done, attempts 1
       3s ago  queued     -
       3s ago  started    mini-pc
       0s ago  finished   mini-pc
task 3 done, attempts 1
       3s ago  queued     -
       3s ago  started    mini-pc
       0s ago  finished   mini-pc
task 4 done, attempts 1
       3s ago  queued     -
       3s ago  started    desk-pc
       0s ago  finished   desk-pc
task 5 done, attempts 1
       3s ago  queued     -
       3s ago  started    desk-pc
       0s ago  finished   desk-pc`,
  },
  {
    id: "key",
    label: "Application keys",
    text: `$ synapse key create --max-secs 1800 --max-cpu 4 --daily-cpu-secs 36000 ci
keep it now: the server does not show it again
syn_key_...

$ synapse key list
NAME                       RUN CPU TODAY  DAY MAX  TASKS  SECONDS    CPU   RAM(MB)  COMMANDS
ci                           0         0    36000      -     1800      4         -  anywhere`,
  },
];

function tone(line: string) {
  if (line.startsWith("$ ")) return "text-accent";

  return line.startsWith("#") ? "text-secondary" : "text-foreground";
}

export function Shell({ title, text }: { title: string; text: string }) {
  return (
    <Window title={title}>
      <pre tabIndex={0} aria-label={`Terminal: ${title}`} className="max-h-[380px] overflow-auto px-5 py-4 font-mono text-[13px] leading-6 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-foreground md:text-sm md:leading-6">
        <code className="block w-max">
          {text.split("\n").map((line, index) => (
            <span key={index} className={cn("block", tone(line))}>
              {line || " "}
            </span>
          ))}
        </code>
      </pre>
    </Window>
  );
}
