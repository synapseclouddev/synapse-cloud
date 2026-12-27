import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardWindow, Processor, Retries, Sandbox, WasmCube } from "@/components/illustrations/objects";
import { AgentsRouter, Cluster, DistributedJob, StepFiles, StepMachines, StepServer } from "@/components/illustrations/scenes";
import { SiteFooter } from "@/components/marketing/site-footer";
import { button } from "@/components/marketing/button";
import { Downloads, LandingHeader, Motion, Reveal, Tabs } from "@/features/landing";
import { AndroidMock } from "@/features/mocks/android";
import { SESSIONS, Shell } from "@/features/mocks/cli";
import { JobsMock, NodesMock, RunMock, WorkflowsMock } from "@/features/mocks/dashboard";
import { DesktopServerMock, DesktopSetupMock } from "@/features/mocks/desktop";
import { Mock, Window } from "@/features/mocks/frame";
import { REPO } from "@/lib/docs";
import { releaseAtBuild } from "@/lib/release";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Synapse: self-hosted distributed computing on your own machines",
  "Open source compute cluster and job scheduler for the computers you already own. Run shell, Docker and WebAssembly jobs across macOS, Linux and Windows.",
  "/",
);

const SAMPLE = "Illustration of the interface, with sample data.";

const SAVINGS = [
  { title: "Hardware you already paid for", text: "The desktop, mini PC and old notebook sitting idle become capacity for your builds, test shards and batch jobs." },
  { title: "Glue scripts", text: "No SSH loops that break when a machine sleeps. Agents ask for work, and a lost machine's task goes to another one." },
  { title: "Cluster upkeep", text: "One binary for server, agent and command line. No Kubernetes, no control plane to assemble." },
];

const STEPS = [
  { n: "01", title: "Start your server", art: <StepServer />, text: "Run synapse server on a machine your agents can reach. State stays in memory, or in PostgreSQL to survive restarts." },
  { n: "02", title: "Join your machines", art: <StepMachines />, text: "Create a cluster with your email, then start one agent per machine with the server address and the join token." },
  { n: "03", title: "Send work", art: <StepFiles />, text: "Run a command, a workflow or a WebAssembly job from the CLI, the dashboard or Python, and get the results back." },
];

const FEATURES = [
  { art: <AgentsRouter />, title: "Agents dial out", text: "Agents poll for work, so machines behind NAT need no inbound ports." },
  { art: <WasmCube />, title: "WebAssembly tasks", text: "The same .wasm file runs on x86 and ARM, on macOS, Linux, Windows, Android and in a browser page." },
  { art: <Sandbox />, title: "Sandboxed and capped", text: "Wasmtime enforces memory, instruction and time limits. A task has no network and sees only its input and output folders." },
  { art: <Retries />, title: "Leases and retries", text: "A lost machine's task returns to the queue. Failing tasks go to quarantine until you release them." },
  { art: <DashboardWindow />, title: "Dashboard and HTTP API", text: "Follow nodes, jobs, tasks, live logs and resource use from the browser or from your own tools." },
  { art: <Processor />, title: "One binary", text: "The same executable runs the server, the agent and the command line." },
];

const MORE = [
  ["Shell and Docker tasks", "Run one command on your machines, or steps inside an image on those that have Docker."],
  ["YAML workflows", "Jobs with needs, run by the server. Close your terminal and it keeps going."],
  ["Shards", "Split one job into parallel copies with $SYNAPSE_SHARD and $SYNAPSE_SHARDS."],
  ["GitHub Actions and Jenkins files", "The dashboard translates GitHub Actions workflows and declarative Jenkinsfiles, and lists what it leaves out."],
  ["Placement", "Labels, memory and CPU requests, avoid lists and taints choose where a job runs."],
  ["Why is it waiting?", "synapse describe shows task events and what each node lacks."],
  ["Live logs", "Read the output of shell and Docker tasks while they run."],
  ["Live resource use", "CPU, memory, disk and recent history for each node that reports it."],
  ["Result validation", "submit --validate runs a task on two machines and compares the files, with a third to decide."],
  ["Isolated clusters", "Each admin token sees only its own machines and jobs. A node key can be revoked."],
  ["Browser nodes", "Open /join on your server and a phone or computer runs small WebAssembly tasks while the page is visible."],
  ["Python SDK", "Send WebAssembly modules and commands from Python 3.9 or newer, with no dependencies."],
];

const USES = [
  { title: "Split a slow test suite", text: "Give each spare computer a shard of the tests and read the results in one place." },
  { title: "Process a folder of files", text: "Resize or convert many files. Inputs are batched across machines and results download to you." },
  { title: "Build on several systems", text: "Send the same steps to a Linux, a macOS and a Windows machine you own." },
  { title: "Reuse an existing pipeline", text: "Paste a GitHub Actions workflow or a Jenkinsfile in the dashboard and run it on your hardware." },
];

const QUICKSTART = [
  { title: "1. Install (Rust 1.98 or newer)", text: "$ cargo install --locked --git https://github.com/synapseclouddev/synapse synapse-cli" },
  { title: "2. Start your server and create your tokens", text: "$ synapse server --bind 0.0.0.0:7878\n# in another terminal\n$ synapse token --email you@example.com" },
  { title: "3. Join each machine", text: "$ synapse agent --server http://SERVER_IP:7878 --token syn_join_..." },
  { title: "4. Send work", text: "$ export SYNAPSE_SERVER=http://SERVER_IP:7878\n$ export SYNAPSE_TOKEN=syn_admin_...\n$ synapse nodes\n$ synapse run uname -a" },
];

const LIMITS = [
  "Early-stage software: expect rough edges and breaking changes.",
  "The server has no TLS of its own. Use a trusted network, a VPN or a proxy that adds HTTPS.",
  "Without PostgreSQL, a server restart loses the queue and the results.",
  "Files do not pass between workflow jobs, and there is no cron scheduling.",
  "The speed-up across physical machines has not been measured, so there are no benchmarks here.",
  "Not made for tightly coupled work, such as distributed model training.",
];

const FAQ = [
  ["Is it a hosted service?", "Synapse is software you run. You start your own server and create your own cluster on it, with your email and a password."],
  ["What does it cost?", "The software is open source under the Apache License 2.0. You supply the machines and pay their power and network."],
  ["Which systems can work?", "Agents run on macOS, Linux and Windows. Android has its own app, and a browser page can join for small tasks. Browser nodes run WebAssembly only, and so does the Android app. To run shell commands on Android too, install its companion, Synapse Linux, which does not hold the key of the phone."],
  ["Is it safe to run commands on my machines?", "Shell commands run outside the sandbox, with the permissions of the agent's user. Whoever holds the admin token can run them on your machines, so keep it secret and join only machines you trust. WebAssembly tasks stay sandboxed."],
  ["Can it run my GitHub Actions workflow?", "The dashboard runs many of them, but not all: there are no secrets, artifacts or cache, and it lists what it leaves out before you run. synapse workflow in the CLI reads only the Synapse format."],
  ["Is there a desktop app?", "Yes, for Windows and Linux, in the downloads on this page. It runs a server or joins a cluster, runs WebAssembly tasks only, and its server keeps jobs in memory while the app is open."],
  ["How long are results kept?", "Finished jobs are deleted after 24 hours and each file is limited to 64 MB, both by default. You can change them on your server."],
];

function Heading({ eyebrow, title, accent, children }: { eyebrow: string; title: string; accent?: boolean; children?: ReactNode }) {
  return (
    <Reveal>
      <p className={cn("eyebrow", accent && "text-accent")}>{eyebrow}</p>
      <h2 className="section-title mt-5">{title}</h2>
      {children && <p className="mt-4 max-w-[62ch] text-lg text-secondary">{children}</p>}
    </Reveal>
  );
}

function Section({ id, children }: { id?: string; children: ReactNode }) {
  return <section id={id} className="page section scroll-mt-[72px] border-t border-border">{children}</section>;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="rounded-[10px] border border-border bg-surface p-6">
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-base leading-7 text-secondary">{children}</p>
    </li>
  );
}

function Github() {
  return (
    <a href={REPO} target="_blank" rel="noopener noreferrer" className={button({ variant: "outline", size: "xl" })}>
      <svg aria-hidden viewBox="0 0 16 16" fill="currentColor" className="size-5"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.48-2.7-1.07-2.7-1.07-.36-.93-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z" /></svg>
      View on GitHub
    </a>
  );
}

export const revalidate = 300;

export default async function Home() {
  const release = await releaseAtBuild();

  const dashboard = [
    { id: "nodes", label: "Nodes", mock: <NodesMock /> },
    { id: "jobs", label: "Jobs", mock: <JobsMock /> },
    { id: "run", label: "Run", mock: <RunMock /> },
    { id: "workflows", label: "Workflows", mock: <WorkflowsMock /> },
  ].map(({ id, label, mock }) => ({
    id,
    label,
    panel: (
      <Mock label={`${label} page of the Synapse web dashboard`} caption={SAMPLE}>
        <Window title={`${label} · synapse`} clip>{mock}</Window>
      </Mock>
    ),
  }));

  return (
    <div className="min-h-screen">
      <LandingHeader />
      <main>
        <section className="page pb-20 pt-14 md:pb-28 md:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[52fr_48fr] lg:gap-8">
            <div>
              <p className="eyebrow">Open source · self-hosted · early stage</p>
              <h1 className="hero-title mt-6">Your idle computers are a private compute cluster.</h1>
              <p className="mt-7 max-w-[50ch] text-lg text-secondary">Run tests, builds and batch jobs on the machines you already own. Your own server, your own tokens, no Kubernetes.</p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a href="#quickstart" className={button({ size: "xl" })}>Get started <ArrowRight aria-hidden className="arrow size-4" /></a>
                <Github />
              </div>
            </div>
            <Motion className="mx-auto w-full max-w-[640px] lg:max-w-none">
              <Cluster />
            </Motion>
          </div>
          <div className="mt-14 lg:mt-16">
            <Shell title="A workflow on two machines" text={SESSIONS[2].text} />
          </div>
        </section>

        <Section>
          <Heading eyebrow="What it saves" title="Use what is already on your desk" />
          <ul className="mt-12 grid gap-4 md:grid-cols-3">
            {SAVINGS.map((item) => <Card key={item.title} title={item.title}>{item.text}</Card>)}
          </ul>
        </Section>

        <Section id="product">
          <Heading eyebrow="Web dashboard" title="See the whole cluster in one screen" accent>Nodes, jobs, a form to run work and a workflow editor. Use it here, or host it and point it at your own server.</Heading>
          <div className="mt-10">
            <Tabs label="Dashboard pages" items={dashboard} />
          </div>
        </Section>

        <Section id="desktop">
          <Heading eyebrow="Desktop app" title="A server or a worker, without a terminal">Choose to run a server or join a cluster. The desktop app runs WebAssembly tasks only, and its server keeps jobs in memory while the app is open.</Heading>
          <div className="mt-10 grid grid-cols-1 items-start gap-8 xl:grid-cols-2">
            <Mock label="Desktop app first screen: run a server or join a cluster" caption="Illustration of the first screen.">
              <Window title="Synapse" clip><DesktopSetupMock /></Window>
            </Mock>
            <Mock label="Desktop app running a server" caption={SAMPLE}>
              <Window title="Synapse" clip><DesktopServerMock /></Window>
            </Mock>
          </div>
        </Section>

        <Section id="android">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <Heading eyebrow="Android app" title="Put a spare phone to work">The phone runs WebAssembly tasks in the background, under rules its owner sets: charging, Wi-Fi, screen off, battery level, temperature and hours.</Heading>
              <p className="mt-4 max-w-[62ch] text-secondary">It is built from source for now, tested on an emulator and not yet on physical phones.</p>
              <Link href="/docs/android" className={cn(button({ variant: "outline", size: "xl" }), "mt-8")}>Android guide</Link>
            </div>
            <Mock label="Android app of Synapse, with its status and working rules" caption={SAMPLE} className="text-center">
              <div className="text-left">
                <AndroidMock />
              </div>
            </Mock>
          </div>
        </Section>

        <Section id="cli">
          <Heading eyebrow="Command line" title="Real output, two agents" accent>Captured from the CLI with a server and two agents on one test computer, so both nodes show the same hardware. Times depend on your machines.</Heading>
          <div className="mt-10">
            <Tabs label="Command line examples" items={SESSIONS.map((session) => ({ id: session.id, label: session.label, panel: <Shell title={session.label} text={session.text} /> }))} />
          </div>
        </Section>

        <Section id="how">
          <Heading eyebrow="How it works" title="Three steps from idle to useful">Every agent connects to your server and asks for work. The server never connects to an agent.</Heading>
          <Reveal className="mt-14">
            <Motion>
              <ol className="relative grid overflow-hidden rounded-[10px] border border-border md:grid-cols-3">
                <li aria-hidden className="pointer-events-none absolute left-[16.66%] right-[16.66%] top-[92px] hidden h-0 border-t-2 border-dashed border-accent/50 md:block lg:top-[124px]">
                  <span className="travel absolute -top-[5px] size-2 rounded-full bg-accent" />
                </li>
                {STEPS.map((step, i) => (
                  <li key={step.n} className={cn("relative", i > 0 && "border-t border-border md:border-l md:border-t-0")}>
                    {i > 0 && <span aria-hidden className="absolute -top-5 left-1/2 h-10 border-l-2 border-dashed border-accent/50 md:hidden" />}
                    <div className="step-grid relative flex h-[200px] items-center justify-center px-4 lg:h-[260px]">{step.art}</div>
                    <div className="px-6 pb-8 lg:px-9">
                      <p className="font-mono text-xl text-accent">{step.n}</p>
                      <h3 className="feature-title mt-3">{step.title}</h3>
                      <p className="mt-3 text-base leading-7 text-secondary">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Motion>
          </Reveal>
        </Section>

        <Section id="features">
          <Heading eyebrow="Features" title="Everything it does today" accent />
          <Reveal className="mt-12">
            <Motion>
              <ul className="grid md:grid-cols-2 lg:grid-cols-3">
                {FEATURES.map((feature) => (
                  <li key={feature.title} className="border-border py-9 max-md:[&:not(:first-child)]:border-t md:px-9 md:max-lg:even:border-l md:max-lg:[&:nth-child(n+3)]:border-t lg:[&:not(:nth-child(3n+1))]:border-l lg:[&:nth-child(n+4)]:border-t">
                    {feature.art}
                    <h3 className="feature-title mt-4">{feature.title}</h3>
                    <p className="mt-3 max-w-[36ch] text-base leading-7 text-secondary">{feature.text}</p>
                  </li>
                ))}
              </ul>
            </Motion>
          </Reveal>
          <ul className="mt-8 grid gap-x-10 gap-y-6 border-t border-border pt-10 md:grid-cols-2 lg:grid-cols-3">
            {MORE.map(([title, text]) => (
              <li key={title} className="flex gap-3">
                <Check aria-hidden className="mt-1 size-4 shrink-0 text-accent" />
                <div className="min-w-0">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 break-words text-[15px] leading-6 text-secondary">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="uses">
          <Heading eyebrow="Use cases" title="Work that splits well" />
          <ul className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {USES.map((item) => <Card key={item.title} title={item.title}>{item.text}</Card>)}
          </ul>
        </Section>

        <Section id="quickstart">
          <div className="grid items-start gap-12 lg:grid-cols-[56fr_44fr] lg:gap-8">
            <div className="min-w-0">
              <Heading eyebrow="Quick start" title="Your first job in four commands" accent />
              <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4">
                {QUICKSTART.map((step) => <Shell key={step.title} title={step.title} text={step.text} />)}
              </div>
              <Link href="/docs/getting-started" className={cn(button({ size: "xl" }), "mt-8")}>Read the guide <ArrowRight aria-hidden className="arrow size-4" /></Link>
            </div>
            <Motion className="mx-auto w-full max-w-[720px] lg:sticky lg:top-28 lg:max-w-none">
              <DistributedJob />
            </Motion>
          </div>
        </Section>

        <Section id="download">
          <Heading eyebrow="Download" title="One binary for every machine">Files come from the latest release; one marked with another version comes from the last release that had it. The newest features may need a build from the repository.</Heading>
          <div className="mt-10">
            <Downloads initial={release} />
          </div>
        </Section>

        <Section id="limits">
          <Heading eyebrow="Before you rely on it" title="Current limits">Read the security model before you run anything sensitive.</Heading>
          <ul className="mt-10 grid gap-3 md:grid-cols-2">
            {LIMITS.map((limit) => <li key={limit} className="rounded-md border border-border px-4 py-3 text-secondary">{limit}</li>)}
          </ul>
          <Link href="/docs/security" className={cn(button({ variant: "outline", size: "xl" }), "mt-8")}>Security model</Link>
        </Section>

        <Section id="faq">
          <Heading eyebrow="FAQ" title="Questions before you start" />
          <div className="mt-10 max-w-[80ch]">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="border-b border-border">
                <summary className="min-h-11 cursor-pointer py-4 text-lg font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground">{question}</summary>
                <p className="pb-5 leading-7 text-secondary">{answer}</p>
              </details>
            ))}
          </div>
        </Section>

        <Section>
          <Reveal className="text-center">
            <h2 className="cta-title">Give your idle machines something to do.</h2>
            <p className="mx-auto mt-6 max-w-[56ch] text-lg text-secondary">Get the code, report what breaks, and star the project if it helps you.</p>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <Github />
              <Link href="/docs" className={button({ size: "xl" })}>Documentation <ArrowRight aria-hidden className="arrow size-4" /></Link>
            </div>
          </Reveal>
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}
