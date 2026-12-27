import { literal, type Call } from "../groovy";
import { containerImage } from "../script";
import { Unsupported } from "../shell";
import { calls } from "./syntax";
import type { Translator } from "./translator";
import type { Agent, Context } from "./types";
import { constant } from "./values";

export function readAgent(translator: Translator, section: Call, context: Context, inherited: Agent | null): Agent | null {
  const plain = section.args[0]?.value;

  if (plain) {
    const kind = literal(plain);

    if (kind === "any") {
      return { labels: [], image: "" };
    }

    if (kind === "none") {
      return null;
    }

    throw new Unsupported(`the agent "${kind}" is not supported`);
  }

  const agent: Agent = { labels: [], image: "" };

  for (const item of calls(section.block)) {
    const inner = item.block ? calls(item.block) : [];
    const setting = (name: string) => inner.find((entry) => entry.name === name)?.args[0]?.value;

    if (item.name === "label") {
      agent.labels.push(...agentLabels(translator, constant(translator, item.args[0]?.value, context, "the label"), context.where));
    } else if (item.name === "node") {
      agent.labels.push(...agentLabels(translator, constant(translator, setting("label"), context, "the label"), context.where));
    } else if (item.name === "docker") {
      agent.image = constant(translator, item.args[0]?.value ?? setting("image"), context, "the image");

      const label = setting("label");

      agent.labels.push(...(label ? agentLabels(translator, constant(translator, label, context, "the label"), context.where) : []));

      for (const entry of inner.filter(({ name }) => !["image", "label", "reuseNode", "alwaysPull"].includes(name))) {
        translator.notes.change(`${context.where}: "${entry.name}" of the Docker agent has no effect`);
      }
    } else {
      throw new Unsupported(`the agent "${item.name}" is not supported`);
    }
  }

  if (agent.image) {
    translator.sources.add(containerImage(agent.image));
  }

  return agent.labels.length || agent.image ? agent : inherited;
}

export function agentLabels(translator: Translator, text: string, where: string) {
  if (text.includes("||")) {
    throw new Unsupported(`the label "${text}" is a choice, Synapse needs one label`);
  }

  return text.split("&&").flatMap((part) => {
    const label = part.trim().replace(/^\((.*)\)$/, "$1");

    if (label.startsWith("!")) {
      translator.notes.change(`${where}: the label "${label}" has no effect, any node is accepted`);

      return [];
    }

    return label ? [/^(linux|windows|macos|docker)$/i.test(label) ? label.toLowerCase() : label] : [];
  });
}
