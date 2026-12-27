# Synapse website

Product page, documentation, privacy policy and terms for [Synapse](https://github.com/synapseclouddev/synapse), published at <https://synapseclouddev.github.io/synapse-cloud/>. Next.js static export, Tailwind CSS 4.

The documentation pages are the Markdown files in the `docs` directory of [synapseclouddev/synapse](https://github.com/synapseclouddev/synapse/tree/master/docs), read at build time. `docs/index.json` there defines the sidebar groups, page order, titles and descriptions. Downloads come from the releases of the same repository.

## Development

Clone `synapseclouddev/synapse` next to this repository, or point `DOCS_DIR` at its `docs` directory.

```sh
cd apps/website
npm install
npm run dev
npm run lint && npm run typecheck && npm run build
```

Set `NEXT_BASE_PATH` to serve under a sub-path, and `NEXT_PUBLIC_SITE_URL` to set the canonical origin.

## Deploy

The platform runs `.github/workflows/pages.yml` on a release tag, through the `githubpage-production` scope.
