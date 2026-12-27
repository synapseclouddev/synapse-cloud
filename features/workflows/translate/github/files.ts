import { parse } from "yaml";

import { gitUrl } from "../builtins";
import { Unsupported } from "../shell";
import type { Translator } from "./translator";
import type { Source } from "./types";
import { record } from "./values";

export async function readFile(translator: Translator, source: Source, path: string) {
  const repository = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)\.git$/.exec(gitUrl(source.repository))?.[1];

  if (!repository) {
    throw new Unsupported(source.repository ? `"${path}" can be read only from a repository on GitHub` : `fill in the repository to read "${path}"`);
  }

  const text = await translator.options.read(repository, source.ref || "HEAD", path);

  return text?.replaceAll("\r\n", "\n") ?? null;
}

export async function readAction(translator: Translator, source: Source, path: string) {
  for (const name of ["action.yml", "action.yaml"]) {
    const text = await readFile(translator, source, path ? `${path}/${name}` : name);

    if (text !== null) {
      return record(parse(text));
    }
  }

  const place = `${source.repository}${path ? `/${path}` : ""}${source.ref ? `@${source.ref}` : ""}`;

  throw new Unsupported(`no action.yml in ${place}, or the repository is private`);
}
