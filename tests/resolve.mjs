import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";

import ts from "typescript";

const root = pathToFileURL(fileURLToPath(new URL("..", import.meta.url)));
const options = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX };

registerHooks({
  resolve(specifier, context, next) {
    const alias = specifier.startsWith("@/");

    if (!alias && !(specifier.startsWith(".") && context.parentURL)) {
      return next(specifier, context);
    }

    const base = alias ? new URL(specifier.slice(2), `${root}`) : new URL(specifier, context.parentURL);
    const found = [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((url) => existsSync(new URL(url)));

    return next(found ?? specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".tsx")) {
      return next(url, context);
    }

    const source = ts.transpileModule(readFileSync(new URL(url), "utf8"), { compilerOptions: options }).outputText;

    return { format: "module", source, shortCircuit: true };
  },
});
