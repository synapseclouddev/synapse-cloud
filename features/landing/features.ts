export const FEATURE_GROUPS = [
  {
    title: "Run work",
    items: [
      ["Shell and Docker tasks", "Run one command on your machines, or steps inside an image on those that have Docker."],
      ["YAML workflows", "Jobs with needs, run by the server. Close your terminal and it keeps going."],
      ["GitHub Actions and Jenkins files", "The dashboard translates workflows and declarative Jenkinsfiles, draws their stages and lists what it leaves out."],
      ["Files between jobs", "A job keeps files with artifacts, and a later one receives them with files-from. A cache stays on the machine that made it."],
      ["Shards and test splitting", "Split a job with $SYNAPSE_SHARD, or let the MCP server split pytest, nextest, Jest and Vitest and join the reports."],
      ["Project folders", "The MCP server and its Python library send the folder you are working in. Only changed files travel, and results or a patch come back."],
    ],
  },
  {
    title: "Your machines",
    items: [
      ["Limits per machine", "Set the processors, the memory and the hours that a cluster may use on each machine, from the dashboard."],
      ["Tool detection", "Agents find Git, Go, Java, Node.js, Python, Rust and others. A job that requires a tool goes only where it is."],
      ["Remote install", "Install a missing tool from the dashboard, with winget on Windows and apt on Linux. A machine can refuse it."],
      ["Placement", "Labels, memory and CPU requests, avoid lists and taints choose where a job runs."],
      ["Drain, resume and revoke", "Stop new work on a machine before you turn it off, or remove its key for good."],
      ["Live resource use", "CPU, memory, disk and recent history for each node that reports it."],
    ],
  },
  {
    title: "Follow and trust the results",
    items: [
      ["Live logs", "Read the output of shell and Docker tasks while they run."],
      ["Why is it waiting?", "synapse describe shows task events and what each node lacks."],
      ["Job history", "Jobs stay in SQLite on your server, or in PostgreSQL, and survive a restart."],
      ["Cancel anything", "Stop a job or a whole workflow, and its commands stop on the machines."],
      ["Result validation", "submit --validate runs a task on two machines and compares the files, with a third to decide."],
      ["Isolated clusters", "Each cluster sees only its own machines and jobs, behind an account with a password."],
    ],
  },
  {
    title: "Connect your own tools",
    items: [
      ["Application keys", "Give a script its own key, with limits of time, CPU, memory and daily use, and its own job history."],
      ["Containers only", "A key or a machine can refuse every command that does not run in an image."],
      ["Python SDK", "Send WebAssembly modules and commands from Python 3.9 or newer, with no dependencies."],
      ["HTTP API", "Everything in the dashboard goes through the same API that your tools can call."],
      ["gRPC to the agents", "Work, logs and files go over gRPC, and over plain HTTP where a network blocks it."],
      ["Browser nodes", "Open /join on your server and a phone or computer runs small WebAssembly tasks while the page is visible."],
    ],
  },
];

export const TOOL_GROUPS = [
  ["jobs", "run, test, wasm, list, get, results, cancel, save"],
  ["workflows", "run, list, get, cancel"],
  ["tasks", "get, log, output, save"],
  ["nodes", "list, add, install, drain, resume, revoke"],
  ["cluster", "get"],
];
