# syntax=docker/dockerfile:1

FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
COPY --from=docs . /docs
RUN --mount=type=secret,id=github_token,env=GITHUB_TOKEN DOCS_DIR=/docs NEXT_TELEMETRY_DISABLED=1 npm run build

FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 SYNAPSE_API=https://server.synapsecloud.dev

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000

CMD ["node", "server.js"]
