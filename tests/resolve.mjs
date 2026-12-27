import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

const root = pathToFileURL(fileURLToPath(new URL("..", import.meta.url)));

registerHooks({
  resolve(specifier, context, next) {
    const alias = specifier.startsWith("@/");

    if (!alias && !(specifier.startsWith(".") && context.parentURL)) {
      return next(specifier, context);
    }

    const base = alias ? new URL(specifier.slice(2), `${root}`) : new URL(specifier, context.parentURL);
    const found = [`${base}.ts`, `${base}/index.ts`].find((url) => existsSync(new URL(url)));

    return next(found ?? specifier, context);
  },
});
