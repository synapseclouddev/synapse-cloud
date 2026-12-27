import { Window } from "./frame";

export const SESSIONS = [
  {
    id: "nodes",
    label: "Nodes",
    text: `$ synapse nodes
ID     KEY          NAME               OS       ARCH      CPU  RAM(MB)  STATE      RUN  DONE WRONG
a-1    4fc7b934bf23 mini-pc            macos    x86_64     12     2048  online       0     6     0
a-2    c851c79e544e desk-pc            macos    x86_64     12     4096  online       0     8     0`,
  },
  {
    id: "run",
    label: "Run",
    text: `$ synapse run 'echo hello from $(uname -s) $(uname -m)'
sent (run-1798346541502), waiting...
hello from Darwin x86_64`,
  },
  {
    id: "workflow",
    label: "Workflow and shards",
    text: `$ synapse workflow ci.yml
sent wf-1798346542021
the server runs it even if you stop this command; \`synapse cancel wf-1798346542021\` stops it
=== test: running
=== report: running
=== test: done
=== test: Completed on mini-pc in 2035 ms
shard 1 of 4 ok
=== test: Completed on desk-pc in 2042 ms
shard 2 of 4 ok
=== test: Completed on mini-pc in 2033 ms
shard 3 of 4 ok
=== test: Completed on desk-pc in 2034 ms
shard 4 of 4 ok
=== report: done
=== report: Completed on desk-pc in 122 ms
all good
workflow succeeded: 2 jobs

$ synapse workflows
ID                   STATUS         JOBS
wf-1798346542021     done            2/2`,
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
    text: `$ synapse describe job-1798346547
task 7 done, attempts 1
       4s ago  queued     -
       4s ago  started    mini-pc
       1s ago  finished   mini-pc`,
  },
];

export function Shell({ title, text }: { title: string; text: string }) {
  return (
    <Window title={title}>
      <pre tabIndex={0} aria-label={`Terminal: ${title}`} className="overflow-x-auto p-4 font-mono text-xs leading-6 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-foreground md:text-[13px]">
        <code className="block w-max">
          {text.split("\n").map((line, index) => (
            <span key={index} className={line.startsWith("$ ") ? "block text-accent" : "block text-foreground"}>
              {line || " "}
            </span>
          ))}
        </code>
      </pre>
    </Window>
  );
}
