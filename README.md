# Synapse Cloud

**Turn the computers you already own into a private compute cluster.** Synapse sends shell commands, containers, WebAssembly modules and workflows to your idle desktops, mini PCs and notebooks, and brings the results back.

[Web app](https://app.synapsecloud.dev) · [Website and docs](https://synapseclouddev.github.io/synapse-cloud/) · [Open source core](https://github.com/synapseclouddev/synapse)

## What the web app does

- Create a cluster with an email and a password
- Add machines with one command and watch their CPU and memory
- Run commands, containers and WebAssembly modules, split into shards
- Run Synapse, GitHub Actions and declarative Jenkins pipelines as workflows
- Follow jobs, read logs and download outputs

## This repository

| Directory | Content |
|---|---|
| [`apps/dashboard`](apps/dashboard) | The web app, served at https://app.synapsecloud.dev |
| [`apps/website`](apps/website) | The public product page, documentation, privacy policy and terms |

The server, the agent and the command line are in [synapseclouddev/synapse](https://github.com/synapseclouddev/synapse). The public server is `https://server.synapsecloud.dev`.

## Quick start

```sh
cd apps/dashboard
npm install
npm run dev
```

The app talks to the public server unless `SYNAPSE_API` names another one. A container image is published as `ghcr.io/synapseclouddev/synapse-cloud`.

## Checks

```sh
npm install
npm run lint
npm test
```

Pull requests run checks only. The container image and the website are built from a release tag, when the platform starts their workflows.

## License

The code is under the [GNU Affero General Public License v3.0](LICENSE).

The name "Synapse" and the Synapse logo are reserved. The license does not grant permission to use them, except to describe the origin of the work.

Contact: support@actionplatform.io
