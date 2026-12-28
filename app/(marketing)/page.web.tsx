import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { DashboardWindow, Processor, Retries, Sandbox, WasmCube } from "@/components/illustrations/objects";
import { AgentsRouter, Cluster, DistributedJob, StepFiles, StepMachines, StepServer } from "@/components/illustrations/scenes";
import { SiteFooter } from "@/components/marketing/site-footer";
import { button } from "@/components/marketing/button";
import { Downloads, FEATURE_GROUPS, LandingHeader, LazyMock, Motion, Reveal, Tabs, TOOL_GROUPS } from "@/features/landing";
import { SESSIONS, Shell } from "@/features/mocks/cli";
import { Mock, Window } from "@/features/mocks/frame";
import { REPO, SITE } from "@/lib/docs";
import { releaseAtBuild } from "@/lib/release";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(
  "Synapse: self-hosted distributed computing on your own machines",
  "Open source compute cluster for the computers you own. Run commands, containers, WebAssembly and workflows on Linux, macOS, Windows and Android.",
  "/",
);

const SAMPLE = "Illustration of the interface, with sample data.";

const ANDROID_RELEASES = "https://github.com/synapseclouddev/synapse-mobile/releases/latest";
const MCP_REPO = "https://github.com/synapseclouddev/synapse-mcp";

const MCP_CONFIG = `{
  "mcpServers": {
    "synapse": { "command": "uvx", "args": ["synapsecloud-mcp"] }
  }
}`;

const SAVINGS = [
  { title: "Hardware you already paid for", text: "The desktop, mini PC and old notebook sitting idle become capacity for your builds, test shards and batch jobs." },
  { title: "Glue scripts", text: "No SSH loops that break when a machine sleeps. Agents ask for work, and a lost machine's task goes to another one." },
  { title: "Cluster upkeep", text: "One binary for server, agent and command line. No Kubernetes, no control plane to assemble." },
];

const STEPS = [
  { n: "01", title: "Start your server", art: <StepServer />, text: "Run synapse server on a machine your agents can reach. It keeps its state in SQLite, or in PostgreSQL if you prefer." },
  { n: "02", title: "Join your machines", art: <StepMachines />, text: "Create a cluster with your email, then start one agent per machine with the server address and the join token." },
  { n: "03", title: "Send work", art: <StepFiles />, text: "Run a command, a workflow or a WebAssembly job from the CLI, the dashboard, an assistant or Python, and get the results back." },
];

const FEATURES = [
  { art: <AgentsRouter />, title: "Agents dial out", text: "Agents poll for work, so machines behind NAT need no inbound ports." },
  { art: <WasmCube />, title: "WebAssembly tasks", text: "The same .wasm file runs on x86 and ARM, on macOS, Linux, Windows, Android and in a browser page." },
  { art: <Sandbox />, title: "Sandboxed and capped", text: "Wasmtime enforces memory, instruction and time limits. A WebAssembly task has no network and sees only its input and output folders." },
  { art: <Retries />, title: "Leases and retries", text: "A lost machine's task returns to the queue. Failing tasks go to quarantine until you release them." },
  { art: <DashboardWindow />, title: "Dashboard and HTTP API", text: "Follow nodes, jobs, tasks, live logs and resource use from the browser or from your own tools." },
  { art: <Processor />, title: "One binary", text: "The same executable runs the server, the agent and the command line." },
];

const USES = [
  { title: "Split a slow test suite", text: "Give each spare computer a part of the tests and read one joined report." },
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
  "The container image of the server keeps its state in memory unless you give it a database.",
  "There is no cron scheduling.",
  "Translated GitHub Actions and Jenkins pipelines have no secrets, no cache and no artifacts between jobs.",
  "The Android apps were tested on an emulator, not yet on physical phones.",
  "The desktop and Windows files are not signed, so the system warns you. Not every release has macOS files.",
  "The speed-up across physical machines has not been measured, so there are no benchmarks here.",
  "Not made for tightly coupled work, such as distributed model training.",
];

const FAQ = [
  ["Is it a hosted service?", "The machines are always yours. The server can be yours too, or you can create a cluster on the public one, server.synapsecloud.dev, and only join your machines to it."],
  ["What does it cost?", "The software is open source under the Apache License 2.0. You supply the machines and pay their power and network."],
  ["Which systems can work?", "Agents run on macOS, Linux and Windows. Android has its own app, and a browser page can join for small tasks. Browser nodes run WebAssembly only, and so does the Android app alone. To run shell commands on Android too, install its companion, Synapse Linux, which does not hold the key of the phone."],
  ["Is it safe to run commands on my machines?", "Shell commands run outside the sandbox, with the permissions of the agent's user. Whoever holds the admin token can run them on your machines, so keep it secret and join only machines you trust. WebAssembly tasks stay sandboxed."],
  ["Can it run my GitHub Actions workflow?", "The dashboard runs many of them, but not all: there are no secrets, no cache and no artifacts between jobs, and it lists what it leaves out before you run. synapse workflow in the CLI reads only the Synapse format."],
  ["Is there a desktop app?", "Yes, in the downloads on this page. It runs a server or joins a cluster while it is open. It runs shell, Docker and WebAssembly tasks, and its server keeps the jobs when you close it. The macOS file may come from an older release than the others."],
  ["Can an assistant use my cluster?", "Yes, through the MCP server. It runs commands on your machines without a sandbox, so keep the approval of tool calls on. An application key limits what one assistant can do, and it can be limited to containers."],
  ["How long are results kept?", "Finished jobs are deleted after 24 hours and each file is limited to 64 MB, both by default. You can change them on your server."],
];

function Heading({ eyebrow, title, accent, children }: { eyebrow: string; title: string; accent?: boolean; children?: ReactNode }) {
  return (
    <Reveal>
      <p className={cn("eyebrow", accent && "text-accent")}>{eyebrow}</p>
      <h2 className="section-title mt-3">{title}</h2>
      {children && <p className="mt-4 max-w-[62ch] text-lg text-secondary">{children}</p>}
    </Reveal>
  );
}

function Section({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section id={id} className="page">
      <div className="section border-t border-border">{children}</div>
    </section>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="row-span-2 grid grid-rows-subgrid gap-2 rounded-[10px] border border-border bg-surface p-6">
      <h3 className="text-lg leading-6 font-semibold">{title}</h3>
      <p className="text-base leading-7 text-secondary">{children}</p>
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

const ORGANIZATION = { "@type": "Organization", "@id": `${SITE}/#organization`, name: "Synapse", url: SITE, sameAs: ["https://github.com/synapseclouddev"] };

const STRUCTURED = {
  "@context": "https://schema.org",
  "@graph": [
    ORGANIZATION,
    {
      "@type": "SoftwareApplication",
      name: "Synapse",
      url: SITE,
      description: "Open source compute cluster for the computers you own.",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Linux, macOS, Windows, Android",
      license: "https://www.apache.org/licenses/LICENSE-2.0",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": ORGANIZATION["@id"] },
    },
  ],
};

export const revalidate = 300;

export default async function Home() {
  const release = await releaseAtBuild();

  const dashboard = [
    { id: "nodes", label: "Nodes", mock: <LazyMock name="nodes" /> },
    { id: "limits", label: "Limits", mock: <LazyMock name="limits" /> },
    { id: "tools", label: "Tools", mock: <LazyMock name="tools" /> },
    { id: "jobs", label: "Jobs", mock: <LazyMock name="jobs" /> },
    { id: "run", label: "Run", mock: <LazyMock name="run" /> },
    { id: "workflows", label: "Workflows", mock: <LazyMock name="workflows" /> },
  ].map(({ id, label, mock }) => ({
    id,
    label,
    panel: (
      <Mock label={`${label} in the Synapse web dashboard`} caption={SAMPLE}>
        <Window title={`${label} · synapse`} clip>{mock}</Window>
      </Mock>
    ),
  }));

  const desktop = [
    { id: "start", label: "First screen", mock: <LazyMock name="desktop-setup" /> },
    { id: "server", label: "Run a server", mock: <LazyMock name="desktop-server" /> },
    { id: "worker", label: "Join a cluster", mock: <LazyMock name="desktop-worker" /> },
  ].map(({ id, label, mock }) => ({
    id,
    label,
    panel: (
      <Mock label={`Desktop app of Synapse: ${label}`} caption={SAMPLE} className="mx-auto max-w-[1120px]">
        <Window title="Synapse" clip>{mock}</Window>
      </Mock>
    ),
  }));

  const phones = [
    { label: "Activity", text: "What the phone is doing now.", mock: <LazyMock name="phone-activity" /> },
    { label: "Connection", text: "The server, the join token and the name.", mock: <LazyMock name="phone-connection" /> },
    { label: "Limits", text: "When it may work, and how much it may use.", mock: <LazyMock name="phone-limits" /> },
    { label: "Synapse Linux", text: "The companion that runs shell commands.", mock: <LazyMock name="phone-linux" /> },
  ];

  return (
    <div className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED) }} />
      <LandingHeader />
      <main>
        <section className="page pt-10 pb-[var(--section-space)] lg:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-[54fr_46fr] lg:gap-8 xl:gap-12">
            <div>
              <p className="eyebrow">Open source · self-hosted · early stage</p>
              <h1 className="hero-title mt-5">
                <span className="lg:block">Your idle computers</span> <span className="lg:block">are a private</span> <span className="lg:block">compute cluster.</span>
              </h1>
              <p className="mt-6 max-w-[50ch] text-lg leading-7 text-foreground/80">Run tests, builds and batch jobs on the machines you already own, from a terminal, a browser or your assistant. No Kubernetes.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#quickstart" className={button({ size: "xl" })}>Get started <ArrowRight aria-hidden className="arrow size-4" /></a>
                <Github />
              </div>
            </div>
            <Motion className="mx-auto w-full max-w-[560px] lg:max-w-none">
              <Cluster />
            </Motion>
          </div>
          <div className="mt-10 lg:mt-12">
            <Shell title="A workflow on two machines" text={SESSIONS[2].text} />
          </div>
        </section>

        <Section>
          <Heading eyebrow="What it saves" title="Use what is already on your desk" />
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {SAVINGS.map((item) => <Card key={item.title} title={item.title}>{item.text}</Card>)}
          </ul>
        </Section>

        <Section id="product">
          <Heading eyebrow="Web dashboard" title="See the whole cluster in one screen" accent>Machines with their limits and tools, jobs with live logs, a form to run work and a workflow editor. Use it here, or host it and point it at your own server.</Heading>
          <div className="mt-8">
            <Tabs label="Dashboard pages" items={dashboard} />
          </div>
        </Section>

        <Section id="desktop">
          <Heading eyebrow="Desktop app" title="A server or a worker, without a terminal">Run a server or join a cluster while the app is open. It runs shell, Docker and WebAssembly tasks, tells you when Docker is not ready, and brings the whole dashboard with it.</Heading>
          <div className="mt-8">
            <Tabs label="Desktop app screens" items={desktop} />
          </div>
        </Section>

        <Section id="android">
          <Heading eyebrow="Android apps" title="Put a spare phone to work">The phone works in the background, under rules its owner sets: charging, Wi-Fi, screen off, battery level, temperature and hours.</Heading>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href={ANDROID_RELEASES} target="_blank" rel="noopener noreferrer" className={button({ size: "xl" })}>Download the APKs</a>
            <Link href="/docs/android" className={button({ variant: "outline", size: "xl" })}>Android guide</Link>
          </div>
          <ul tabIndex={0} aria-label="Screens of the Android apps" className="-mx-[var(--page-gutter)] mt-10 flex snap-x snap-mandatory scroll-px-[var(--page-gutter)] gap-5 overflow-x-auto px-[var(--page-gutter)] pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:p-0 xl:grid-cols-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-foreground">
            {phones.map(({ label, text, mock }) => (
              <li key={label} className="w-[268px] shrink-0 snap-start text-center sm:w-auto sm:min-w-0">
                <Mock label={`${label} screen of the Synapse Android apps`} caption={text}>{mock}</Mock>
              </li>
            ))}
          </ul>
          <div className="mt-10 grid gap-x-10 gap-y-4 border-t border-border pt-8 leading-7 text-secondary md:grid-cols-2 lg:grid-cols-[1fr_1.5fr_1.5fr]">
            <h3 className="feature-title text-foreground md:col-span-2 lg:col-span-1">Technical notes</h3>
            <p>Synapse runs WebAssembly tasks that cannot reach the network or your files. Add Synapse Linux, a separate app, and the phone runs shell commands in Debian too, without giving them its key.</p>
            <p>Both APKs are published. They were tested on an emulator, not yet on physical phones. Install both from the same release. For now, an update means uninstalling the old version first.</p>
          </div>
        </Section>

        <Section id="mcp">
          <div className="grid grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-2">
            <div className="min-w-0">
              <Heading eyebrow="MCP server" title="Work from your assistant" accent>Say &quot;run the tests of this project on my Linux machine&quot;. The assistant finds the machine, sends the work and reads the logs and results.</Heading>
              <dl className="mt-8 divide-y divide-border border-y border-border">
                {TOOL_GROUPS.map(([object, actions]) => (
                  <div key={object} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 py-3">
                    <dt className="font-mono text-sm leading-6 text-accent">{object}</dt>
                    <dd className="text-[15px] leading-6 text-secondary">{actions}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-sm text-secondary">Each tool is an object and an action, such as jobs_run or nodes_list.</p>
            </div>
            <Mock label="Sign-in page that connects an assistant to a cluster" caption={SAMPLE}>
              <Window title="Connect · synapse"><LazyMock name="consent" /></Window>
            </Mock>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-4 lg:grid-cols-2">
            <Shell title="On your computer, with uv" text={"$ uvx synapsecloud-mcp login"} />
            <Shell title="Configuration of the client" text={MCP_CONFIG} />
          </div>
          <p className="mt-8 max-w-[80ch] text-secondary">The hosted connector, <span className="break-all font-mono text-[15px]">https://mcp.synapsecloud.dev/mcp</span>, needs no install: you sign in with the account of your cluster. It accepts only the applications on its list. The others run the package on your computer.</p>
          <p className="mt-3 max-w-[80ch] text-secondary">Commands run on your machines without a sandbox. Keep the approval of tool calls on.</p>
          <a href={MCP_REPO} target="_blank" rel="noopener noreferrer" className={cn(button({ variant: "outline", size: "xl" }), "mt-6")}>MCP server guide</a>
        </Section>

        <Section id="cli">
          <Heading eyebrow="Command line" title="Real output, two agents" accent>Captured from the CLI with a server and two agents on one test computer, so both nodes show the same hardware. Times depend on your machines.</Heading>
          <div className="mt-8">
            <Tabs label="Command line examples" items={SESSIONS.map((session) => ({ id: session.id, label: session.label, panel: <Shell title={session.label} text={session.text} /> }))} />
          </div>
        </Section>

        <Section id="how">
          <Heading eyebrow="How it works" title="Three steps from idle to useful">Every agent connects to your server and asks for work. The server never connects to an agent.</Heading>
          <Reveal className="mt-8">
            <Motion>
              <ol className="relative grid overflow-hidden rounded-[10px] border border-border md:grid-cols-3">
                <li aria-hidden className="pointer-events-none absolute left-[16.66%] right-[16.66%] top-[92px] hidden h-0 border-t-2 border-dashed border-accent/50 md:block lg:top-[124px]">
                  <span className="travel absolute -top-[5px] size-2 rounded-full bg-accent" />
                </li>
                {STEPS.map((step, i) => (
                  <li key={step.n} className={cn("relative", i > 0 && "border-t border-border md:border-l md:border-t-0")}>
                    {i > 0 && <span aria-hidden className="absolute -top-5 left-1/2 h-10 border-l-2 border-dashed border-accent/50 md:hidden" />}
                    <div className="step-grid relative flex h-[200px] items-center justify-center px-4 lg:h-[260px]">{step.art}</div>
                    <div className="px-6 pb-8 lg:px-8">
                      <p className="font-mono text-sm text-accent">{step.n}</p>
                      <h3 className="feature-title mt-2">{step.title}</h3>
                      <p className="mt-3 max-w-[40ch] text-base leading-7 text-secondary">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Motion>
          </Reveal>
        </Section>

        <Section id="features">
          <Heading eyebrow="Features" title="Everything it does today" accent />
          <Reveal className="mt-8">
            <Motion>
              <ul className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                {FEATURES.map((feature) => (
                  <li key={feature.title}>
                    {feature.art}
                    <h3 className="feature-title mt-4">{feature.title}</h3>
                    <p className="mt-2 max-w-[42ch] text-base leading-7 text-secondary">{feature.text}</p>
                  </li>
                ))}
              </ul>
            </Motion>
          </Reveal>
          {FEATURE_GROUPS.map((group) => (
            <div key={group.title} className="mt-10 grid gap-x-10 gap-y-6 border-t border-border pt-8 lg:grid-cols-[1fr_3fr]">
              <h3 className="feature-title">{group.title}</h3>
              <ul className="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
                {group.items.map(([title, text]) => (
                  <li key={title} className="flex gap-3">
                    <Check aria-hidden className="mt-1 size-4 shrink-0 text-accent" />
                    <div className="min-w-0">
                      <h4 className="font-semibold">{title}</h4>
                      <p className="mt-1 break-words text-[15px] leading-6 text-secondary">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Section>

        <Section id="uses">
          <Heading eyebrow="Use cases" title="Work that splits well" />
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {USES.map((item) => <Card key={item.title} title={item.title}>{item.text}</Card>)}
          </ul>
        </Section>

        <Section id="quickstart">
          <div className="grid items-start grid-cols-1 gap-10 lg:grid-cols-[56fr_44fr]">
            <div className="min-w-0">
              <Heading eyebrow="Quick start" title="Your first job in four commands" accent />
              <ol className="mt-8 grid grid-cols-1 gap-4">
                {QUICKSTART.map((step) => <li key={step.title} className="min-w-0"><Shell title={step.title} text={step.text} /></li>)}
              </ol>
              <Link href="/docs/getting-started" className={cn(button({ size: "xl" }), "mt-8")}>Read the guide <ArrowRight aria-hidden className="arrow size-4" /></Link>
            </div>
            <Motion className="mx-auto w-full max-w-[720px] lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:max-w-none">
              <DistributedJob />
            </Motion>
          </div>
        </Section>

        <Section id="download">
          <Heading eyebrow="Download" title="One binary for every machine">Files come from the latest release; one marked with another version comes from the last release that had it. The newest features may need a build from the repository.</Heading>
          <div className="mt-8">
            <Downloads initial={release} />
          </div>
        </Section>

        <Section id="limits">
          <Heading eyebrow="Before you rely on it" title="Current limits">Read the security model before you run anything sensitive.</Heading>
          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {LIMITS.map((limit) => <li key={limit} className="rounded-md border border-border px-4 py-3 text-secondary">{limit}</li>)}
          </ul>
          <Link href="/docs/security" className={cn(button({ variant: "outline", size: "xl" }), "mt-8")}>Security model</Link>
        </Section>

        <Section id="faq">
          <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[1fr_2fr]">
            <Heading eyebrow="FAQ" title="Questions before you start" />
            <div className="min-w-0 border-t border-border">
              {FAQ.map(([question, answer]) => (
                <details key={question} className="border-b border-border">
                  <summary className="min-h-11 cursor-pointer py-4 text-lg font-medium transition-colors hover:text-accent-soft focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground">{question}</summary>
                  <p className="max-w-[80ch] pb-5 leading-7 text-secondary">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </Section>

        <Section>
          <Reveal className="text-center">
            <h2 className="cta-title">Give your idle machines something to do.</h2>
            <p className="mx-auto mt-4 max-w-[56ch] text-lg text-secondary">Get the code, report what breaks, and star the project if it helps you.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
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
