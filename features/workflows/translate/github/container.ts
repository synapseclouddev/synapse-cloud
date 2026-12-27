import { template, type Contexts } from "../expression";
import { containerImage } from "../script";
import { quote, string, word, words, type Json } from "../shell";
import type { Translator } from "./translator";
import { evaluated, known, many, record } from "./values";
import { variables } from "./variables";

export function runnerLabels(translator: Translator, value: Json, where: string) {
  const names = value && typeof value === "object" && !Array.isArray(value) ? value.labels : value;
  const labels = new Set<string>();

  for (const raw of many(names)) {
    const name = raw.toLowerCase();

    if (name === "self-hosted" || !name) {
      continue;
    }

    if (/^(x64|x86|arm|arm64)$/.test(name)) {
      translator.notes.change(`${where}: the processor "${raw}" is not checked, any processor is accepted`);
    } else if (/^ubuntu(-|$)/.test(name)) {
      translator.notes.change(`"${raw}" is any node that runs commands. The tools preinstalled on GitHub are not there: a step uses what the node has`);
    } else if (/^windows(-|$)/.test(name)) {
      labels.add("windows");
    } else if (/^macos(-|$)/.test(name)) {
      labels.add("macos");
    } else {
      labels.add(name === "linux" ? name : raw);
    }
  }

  return labels;
}

export function serviceLines(translator: Translator, name: string, raw: unknown, contexts: Contexts) {
  const spec = record(raw);
  const image = string(known(evaluated(spec.image, contexts), "the image of a service"));

  if (!image) {
    return [];
  }

  const list = (value: unknown, option: string) => many(value).map((item) => `${option} ${word(template(item, contexts))}`);

  const args = [
    ...list(spec.ports, "-p"),
    ...list(spec.volumes, "-v"),
    ...[...variables(spec.env, contexts)].map(([item, value]) => `-e ${quote(`${item}=`)}${word(value)}`),
    ...words(string(known(evaluated(spec.options, contexts), "the options of a service"))).map(quote),
    quote(image),
  ];

  translator.sources.add(containerImage(image));

  return [`sy_service ${quote(name)} ${args.join(" ")} || sy_code=1`];
}
