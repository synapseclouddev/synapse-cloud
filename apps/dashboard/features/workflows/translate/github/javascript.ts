import { condition, evaluate, unwrap } from "../expression";
import { quote, string, type Json } from "../shell";
import { settings } from "./inputs";
import type { Translator } from "./translator";
import type { Step } from "./types";
import type { Action } from "./uses";

export function runJavascript(translator: Translator, step: Step, action: Action, version: number) {
  const { title, build, functions, exported, settle } = step;
  const { runs, base, fetch, inner } = action;
  const number = ++build.count;
  const options = settings(action).join(" ");

  const call = (file: unknown) => [
    "(",
    ...exported,
    `export GITHUB_ACTION_PATH=${base}`,
    `cd "$GITHUB_WORKSPACE" && sy_javascript ${number} ${base}/${quote(string(file as Json).replace(/^\.\//, ""))} ${options}`,
    ")",
    "sy_rc=$?",
  ];

  const lines = [`{ ${fetch} && sy_runtime ${version}; } || sy_rc=$?`];

  for (const file of [runs.pre, runs.main].filter(Boolean)) {
    lines.push('if [ "$sy_rc" = 0 ]; then', ...call(file), `sy_state ${number}`, "fi");
  }

  translator.sources.add(`Node.js ${version}, from nodejs.org`);
  settle(lines);
  build.open = true;

  if (runs.post) {
    const post = runs["post-if"] ? evaluate(unwrap(string(runs["post-if"])), inner, functions) : true;

    build.posts.unshift(
      `if [ -d "$sy_root/p/${number}" ] && ${condition(post)}; then`,
      `sy_begin ${quote(`Post ${title}`)}`,
      ...call(runs.post),
      'sy_end "$sy_rc" "" 0',
      "fi",
    );
  }
}
