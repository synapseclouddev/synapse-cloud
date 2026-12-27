const { appendFileSync } = require("node:fs");

const { INPUT_MESSAGE, INPUT_LOUD, GITHUB_OUTPUT, GITHUB_ENV, GITHUB_STATE } = process.env;

console.log(`javascript says ${INPUT_MESSAGE}, loud=${INPUT_LOUD}, dashed=${process.env["INPUT_DASHED-NAME"]}`);
appendFileSync(GITHUB_OUTPUT, "value=42\n");
appendFileSync(GITHUB_ENV, "EXPORTED<<END\nyes\nEND\n");
appendFileSync(GITHUB_STATE, "kept=saved-state\n");
