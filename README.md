# Synapse Cloud

**Turn the computers you already own into a private compute cluster.** Synapse sends shell commands, containers, WebAssembly modules and workflows to your idle desktops, mini PCs and notebooks, and brings the results back.

[Website](https://app.synapsecloud.dev) · [Dashboard](https://app.synapsecloud.dev/dashboard) · [Docs](https://app.synapsecloud.dev/docs) · [Tutorials](https://app.synapsecloud.dev/docs/tutorials) · [Troubleshooting](https://app.synapsecloud.dev/docs/troubleshooting) · [Open source core](https://github.com/synapseclouddev/synapse)

## What the dashboard does

- Create a cluster with an email and a password
- Add machines with one command and watch their CPU and memory
- Limit what a machine gives, see its tools and install a missing one
- Run commands, containers and WebAssembly modules, split into shards
- Run Synapse, GitHub Actions and declarative Jenkins pipelines as workflows
- Follow jobs, read live logs, cancel work and download outputs
- Connect an MCP client to a cluster

## This repository

One Next.js app, served at https://app.synapsecloud.dev.

| Path | Content |
|---|---|
| [`app/(marketing)`](<app/(marketing)>) | The public pages under `/`: product page, documentation, privacy policy and terms |
| [`app/(dashboard)`](<app/(dashboard)>) | The dashboard, under `/dashboard` |
| [`app/v1`](app/v1) | Forwards the calls of the browser to the server |
| `components`, `features`, `lib` | Shared code |
| `tests` | Tests |

Each route group has its own root layout and styles. A page named `page.web.tsx` is only in the web build, and `page.desktop.tsx` is only in the desktop build.

The server, the agent and the command line are in [synapseclouddev/synapse](https://github.com/synapseclouddev/synapse). The public server is `https://server.synapsecloud.dev`.

## Quick start

Clone [synapseclouddev/synapse](https://github.com/synapseclouddev/synapse) next to this repository, or point `DOCS_DIR` at its `docs` directory. The documentation pages are built from its Markdown files, and `docs/index.json` there sets their order, titles and descriptions.

```sh
npm install
SYNAPSE_API=http://127.0.0.1:7878 npm run dev
```

Open http://localhost:3000/dashboard and choose **Create a cluster**. It takes an email and a password, which sign you in later. The browser also generates an admin token for scripts and shows it once. **Account** changes the password, or gives an owner to a cluster that has none.

**Forgot the password?** emails a link to `/reset`, which opens `/dashboard/reset`, when the server has [SMTP](https://github.com/synapseclouddev/synapse/blob/master/docs/deployment.md#password-recovery).

**Nodes > Add a machine** shows the command that joins a computer to the cluster. It uses the join token, which cannot read results or send work.

`SYNAPSE_API` defaults to `https://server.synapsecloud.dev`. It is also the address shown to agents, so it must be reachable from the machines. The browser calls `/v1/*` on this app, which forwards the request to `SYNAPSE_API` with the address of the visitor in `x-synapse-visitor`, so the server needs no CORS setup. See [Limits](https://github.com/synapseclouddev/synapse/blob/master/docs/deployment.md#limits) for when the server believes it.

`SENTRY_DSN` sends the errors of the web app and one in ten of its traces to that Sentry project, as the privacy page of the hosted app describes. Without it, the default, nothing is sent. The browser reads it from `/config`, and the content security policy lets it reach `*.sentry.io` only.

In the desktop app, **This machine** says when Docker is missing or stopped on Windows and Linux, and installs or starts it after you confirm. See [Desktop app](https://github.com/synapseclouddev/synapse/blob/master/docs/desktop.md#join-a-cluster).

**Nodes > Limits** sets the processor cores, the memory and the hours that the tasks may use on a machine. The [documentation](https://github.com/synapseclouddev/synapse/blob/master/docs/scheduling-and-reliability.md#limits-of-a-node) says what is a hard limit on each system. This needs a server from version 0.13.0.

`SYNAPSE_MCP` is the address of the [MCP server](https://github.com/synapseclouddev/synapse-mcp) whose people sign in at `/dashboard/connect`. It defaults to `https://mcp.synapsecloud.dev` with the public server, and to none with another one. The page shows who asks and which cluster it gets, and nothing is approved without a click. It needs a server from version 0.12.0.

**Jobs > View log** shows the output of a task. While a shell or Docker task runs, new output appears as soon as the server has it, up to the last 64 KiB. This needs agents with live logs. With a server older than 0.12.0 the page asks for the log every 1.5 seconds.

**Workflows** runs the YAML of Synapse, a GitHub Actions workflow or a declarative Jenkinsfile, which the server reads and translates. [Workflows](https://github.com/synapseclouddev/synapse/blob/master/docs/workflows.md#github-actions-and-jenkins) lists what is supported. They run in the server: closing the page stops nothing. This needs a server with `POST /v1/workflows/translate`.

## Checks

```sh
npm run lint
npm test
npm run build
```

`SYNAPSE_BIN=/path/to/synapse npm test` also starts that server with two agents and revokes a machine that runs a task. Without it those tests are skipped. Pull requests run them with a released `synapse`.

## Builds

Pull requests run checks only. The platform starts the image workflow on a release tag, which publishes `ghcr.io/synapseclouddev/synapse-cloud`. To build it here:

```sh
docker build --build-context docs=../synapse/docs -t synapse-cloud .
```

`npm run build:desktop` exports only the dashboard to `out`, for the [desktop app](https://github.com/synapseclouddev/synapse/blob/master/docs/desktop.md).

## License

The code is under the [GNU Affero General Public License v3.0](LICENSE).

The name "Synapse" and the Synapse logo are reserved. The license does not grant permission to use them, except to describe the origin of the work.

Contact: support@actionplatform.io
