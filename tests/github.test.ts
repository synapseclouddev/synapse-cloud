import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { evaluate, template, type Contexts } from "@/features/workflows/translate/expression";
import { matrices } from "@/features/workflows/translate/matrix";

import { execute, fixture, gaps, plan, readReport, run } from "./support";

const steps = (body: string, job = "") => `on: push\njobs:\n  main:\n    runs-on: ubuntu-latest\n${job}    steps:\n${body}`;

const contexts: Contexts = {
  github: { ref: "refs/heads/main", event: { labels: [{ name: "bug" }, { name: "help" }] } },
  matrix: { os: "windows-latest", version: 3.1, nested: { tag: "a" } },
  env: { EMPTY: "", NAME: "synapse" },
};

test("evaluates expressions as GitHub does", () => {
  const cases: [string, unknown][] = [
    ["github.ref == 'REFS/heads/main'", true],
    ["startsWith(matrix.os, 'windows') && 'yes' || 'no'", "yes"],
    ["matrix.missing || 'ubuntu-latest'", "ubuntu-latest"],
    ["!contains(github.event.labels.*.name, 'bug')", false],
    ["join(github.event.labels.*.name, ' ')", "bug help"],
    ["github.event.labels.*.missing[0] == ''", false],
    ["format('{0}-{1} {{}}', env.NAME, matrix.version)", "synapse-3.1 {}"],
    ["fromJSON('[1, 2]')[1] >= 2", true],
    ["join(fromJSON('[\"a\", \"b\"]'), '+')", "a+b"],
    ["matrix['nested'].tag != 'it''s'", true],
    ["(env.EMPTY == '' && 1 < 2) || false", true],
    ["env.EMPTY == null", true],
    ["'10' == 10", true],
  ];

  for (const [text, expected] of cases) {
    assert.deepEqual(evaluate(text, contexts), expected, text);
  }

  assert.equal(template("v${{ matrix.version }} ${{ '}}' }}", contexts), "v3.1 }}");
  assert.throws(() => evaluate("unknown.value", contexts), /not available/);
  assert.throws(() => evaluate("1 +", contexts), /cannot read/);
});

test("expands a matrix with include and exclude", () => {
  const rows = matrices({
    fruit: ["apple", "pear"],
    animal: ["cat", "dog"],
    exclude: [{ fruit: "pear", animal: "dog" }],
    include: [{ color: "green" }, { color: "pink", animal: "cat" }, { fruit: "banana" }],
  });

  assert.deepEqual(rows, [
    { fruit: "apple", animal: "cat", color: "pink" },
    { fruit: "apple", animal: "dog", color: "green" },
    { fruit: "pear", animal: "cat", color: "pink" },
    { fruit: "banana" },
  ]);
});

test("runs steps with the environment files of GitHub", async () => {
  const { status, log } = await run(
    steps(`      - id: one
        run: |
          echo "NAME=it's \\"quoted\\" \\$HOME" >> "$GITHUB_ENV"
          printf 'LONG<<EOF\\nfirst\\nsecond=2\\nEOF\\n' >> "$GITHUB_ENV"
          echo "result=done é ✅" >> "$GITHUB_OUTPUT"
          mkdir tools && printf '#!/bin/sh\\necho from the path\\n' > tools/mine && chmod +x tools/mine
          echo "$PWD/tools" >> "$GITHUB_PATH"
      - run: |
          echo "[$NAME] [\${{ env.NAME }}]"
          echo "$LONG"
          mine
      - run: echo '\${{ steps.one.outputs.result }} \${{ steps.one.outcome }}' "$LOCAL"
        env:
          LOCAL: local \${{ env.ROOT }}
        working-directory: tools
      - run: echo "gone [\${LOCAL-}] $(basename "$PWD")"
      - run: echo summary >> $GITHUB_STEP_SUMMARY
`, "    env:\n      ROOT: root\n"),
    { repository: "owner/project" },
  );

  assert.equal(status, 0, log);
  assert.match(log, /\[it's "quoted" \$HOME\] \[it's quoted /);
  assert.match(log, /^first\nsecond=2\nfrom the path$/m);
  assert.match(log, /^done é ✅ success local root$/m);
  assert.match(log, /^gone \[\] project$/m);
  assert.match(log, /==> Summary\nsummary/);
});

test("stops at a failure and still runs the steps that ask for it", async () => {
  const { status, log } = await run(
    steps(`      - id: soft
        run: exit 3
        continue-on-error: true
      - run: echo "soft \${{ steps.soft.outcome }} \${{ steps.soft.conclusion }}"
      - run: |
          false
          echo never
      - run: echo skipped-step
      - run: echo on-failure
        if: failure() && steps.soft.outcome == 'Failure'
      - run: echo always-runs \${{ job.status }}
        if: always()
      - run: echo on-success
        if: success()
`),
  );

  assert.equal(status, 1, log);
  assert.match(log, /^soft failure success$/m);
  assert.match(log, /^on-failure$/m);
  assert.match(log, /^always-runs failure$/m);
  assert.doesNotMatch(log, /^(never|skipped-step|on-success)$/m);
});

test("uses the shell that a step asks for", async () => {
  const pipe = steps("      - run: false | true\n        shell: SHELL\n");

  assert.equal((await run(pipe.replace("SHELL", "bash"))).status, 1);
  assert.equal((await run(pipe.replace("SHELL", "sh"))).status, 0);
  assert.match(gaps((await plan(pipe.replace("SHELL", "fish"))).notes)[0], /the shell "fish" is not supported/);
});

test("lists what it leaves out and what changes", async () => {
  const { notes, stage } = await plan(
    steps(`      - uses: actions/upload-artifact@v4
        with: {name: a, path: b}
      - run: echo \${{ secrets.TOKEN }}
        colour: red
      - run: echo kept
`, "    environment: production\n    retries: 2\n"),
    { repository: "owner/project" },
  );

  const messages = notes.map((note) => note.message).join("\n");

  assert.match(gaps(notes).join(), /upload-artifact@v4": files do not pass between jobs/);
  assert.match(messages, /"secrets.TOKEN" is empty/);
  assert.match(messages, /the key "colour" is not supported/);
  assert.match(messages, /the key "retries" is not supported/);
  assert.match(messages, /rules and secrets of its environment are not applied/);
  assert.match(stage("main")!.command, /echo kept/);
});

test("maps runners to labels", async () => {
  const labels = async (place: string, script = "echo") => (await plan(`on: push\njobs:\n  main:\n    runs-on: ${place}\n    steps:\n      - run: ${script}\n`)).stage("main")!.runsOn;

  assert.deepEqual(await labels("ubuntu-latest"), []);
  assert.deepEqual(await labels("ubuntu-24.04", "sudo apt-get install -y jq"), ["linux"]);
  assert.deepEqual(await labels("ubuntu-latest", "docker build ."), ["docker"]);
  assert.deepEqual(await labels("windows-2022"), ["windows"]);
  assert.deepEqual(await labels("macos-latest"), ["macos"]);
  assert.deepEqual(await labels("[self-hosted, linux, x64, gpu]"), ["linux", "gpu"]);
});

test("puts a container in the job and adds its services", async () => {
  const container = (await plan(steps("      - run: node -v\n", "    container: node:22\n"))).stage("main")!;

  assert.equal(container.image, "node:22");

  const service = (
    await plan(
      steps("      - run: echo ${{ job.services.db.ports['5432'] }}\n", `    services:
      db:
        image: postgres:17
        env: {POSTGRES_PASSWORD: secret}
        ports: ["5432"]
        options: --health-cmd "pg_isready -U postgres" --health-interval 5s
`),
    )
  ).stage("main")!;

  assert.deepEqual(service.runsOn, ["docker"]);
  assert.match(service.command, /sy_service 'db' -p '5432' -e 'POSTGRES_PASSWORD='secret'|sy_service 'db' -p '5432' -e 'POSTGRES_PASSWORD=''secret'/);
  assert.match(service.command, /'--health-cmd' 'pg_isready -U postgres' '--health-interval' '5s' 'postgres:17'/);
});

test("runs the actions of the repository", { skip: process.platform === "win32" && !process.env.SYNAPSE_SH }, async () => {
  const source = fileURLToPath(new URL("./fixtures/repository", import.meta.url));
  const copy = mkdtempSync(join(realpathSync(tmpdir()), "synapse-repository-"));

  cpSync(source, copy, { recursive: true });

  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: copy, stdio: "pipe" });

  git("init", "-q", "-b", "trunk");
  git("add", ".");
  git("commit", "-q", "-m", "test: add a repository");

  const { stage, notes } = await plan(fixture("../repository/.github/workflows/ci.yml"), {
    repository: "owner/repository",
    read: async (_, __, path) => fixture(`../repository/${path}`),
  });

  try {
    const { status, log } = execute(stage("main")!, { sy_js_20: process.execPath.replaceAll("\\", "/") }, (command) =>
      command.replaceAll("https://github.com/owner/repository.git", copy.replaceAll("\\", "/")),
    );

    assert.deepEqual(gaps(notes), []);
    assert.equal(status, 0, log);
    assert.match(log, /^hello Ada from the composite action$/m);
    assert.match(log, /^greeting is HELLO ADA$/m);
    assert.match(log, /^branch trunk, commit [\da-f]{40}$/m);
    assert.match(log, /^javascript says hi, loud=true, dashed=1$/m);
    assert.match(log, /^answer 42 exported yes$/m);
    assert.match(log, /==> Post .*\n(.*\n)*cleaned up saved-state$/m);
    assert.ok(log.indexOf("cleaned up") > log.indexOf("answer 42"));
  } finally {
    rmSync(copy, { recursive: true, force: true, maxRetries: 5 });
  }
});

const DOTFLOW = "dotflow-io/dotflow/.github/workflows/test.yml";

test("translates a matrix with a composite action from a real repository", async () => {
  const { stages, notes, sources, problem } = await plan(fixture(DOTFLOW), { repository: "dotflow-io/dotflow" });

  assert.equal(problem, null);
  assert.deepEqual(gaps(notes), []);
  assert.deepEqual(stages.map(([name]) => name), ["test-3-10", "test-3-11", "test-3-12", "test-3-13"]);
  assert.deepEqual(stages.map(([, stage]) => stage.runsOn), [[], [], [], []]);
  assert.ok(sources.includes("snok/install-poetry@v1"));

  const [, { command }] = stages[2];

  assert.match(command, /sy_checkout 'https:\/\/github.com\/dotflow-io\/dotflow.git' '' "\$GITHUB_WORKSPACE" '1' 'recursive' 1/);
  assert.match(command, /git submodule foreach git checkout master\ngit submodule foreach git pull/);
  assert.match(command, /sy_setup_python '3.12'/);
  assert.match(command, /poetry install --with dev --no-interaction --no-ansi/);
});

test("asks for the repository when a local action needs it", async () => {
  const { notes } = await plan(fixture(DOTFLOW));

  assert.match(gaps(notes).join("\n"), /fill in the repository to check out the code/);
  assert.match(gaps(notes).join("\n"), /fill in the repository to read "\.github\/actions\/setup-poetry\/action.yml"/);
});

test("translates reusable workflows and typed inputs", async () => {
  const text = fixture("dotflow-io/dotflow/.github/workflows/python-publish-pypi.yml");
  const options = { repository: "dotflow-io/dotflow", ref: "master" };
  const { stages, stage, parameters } = await plan(text, { ...options, inputs: { version: "1.2.3", registry: "testpypi" } });

  assert.equal(stages.length, 9);
  assert.deepEqual(parameters.map(({ name, type }) => [name, type]), [["version", "string"], ["registry", "choice"]]);
  assert.equal(stage("deploy")!.needs.length, 8);
  assert.equal(stage("deploy")!.label, "Deploy to testpypi");
  assert.equal(stage("test-test-3-10")!.label, "test / Run Tests (3.10)");
});

test("translates every real workflow without a hidden error", async () => {
  const expected: Record<string, number> = {
    "expressjs/express/.github/workflows/ci.yml": 20,
    "pallets/click/.github/workflows/tests.yaml": 10,
    "gin-gonic/gin/.github/workflows/gin.yml": 21,
    "google/gson/.github/workflows/build.yml": 9,
    "serde-rs/serde/.github/workflows/ci.yml": 12,
    "BurntSushi/ripgrep/.github/workflows/ci.yml": 23,
    "psf/requests/.github/workflows/run-tests.yml": 25,
    "spf13/cobra/.github/workflows/test.yml": 19,
  };

  const metadata = "name: stub\nruns:\n  using: node24\n  main: dist/index.js\n";

  for (const [path, count] of Object.entries(expected)) {
    const { stages, problem } = await plan(fixture(path), { repository: path.split("/").slice(0, 2).join("/"), read: async () => metadata });

    assert.equal(problem, null, path);
    assert.equal(stages.length, count, path);
  }
});

test("passes outputs and results between jobs", async () => {
  const { stage: find } = await plan(`on: push
jobs:
  first:
    runs-on: ubuntu-latest
    outputs:
      Version: \${{ steps.v.outputs.version }}
    steps:
      - id: v
        run: printf '%s\\n' 'version=1.0\\n ✅' >> $GITHUB_OUTPUT
  second:
    needs: first
    if: needs.first.outputs.Version != ''
    runs-on: ubuntu-latest
    steps:
      - run: printf '%s\\n' 'got \${{ needs.first.outputs.Version }} \${{ needs.first.result }}'
`);

  const first = execute(find("first")!);
  const { outputs } = readReport(first.log, find("first")!.groups!.at(-1)!);

  assert.deepEqual(outputs, { SYNAPSE_OUTPUT_FIRST_VERSION: "1.0\x01n ✅" });
  assert.match(execute(find("second")!, { ...outputs, SYNAPSE_RESULT_FIRST: "success" }).log, /^got 1\.0\\n ✅ success$/m);
  assert.equal(readReport(execute(find("second")!).log, "SECOND").skipped, true);
});

test("keeps every character of a long script", async () => {
  const lines = Array.from({ length: 900 }, (_, index) => `          printf '%s\\n' '${index}\\d'`).join("\n");
  const { status, log } = await run(steps(`      - run: |\n${lines}\n`));

  assert.equal(status, 0, log.slice(-500));
  assert.match(log, /^0\\d$/m);
  assert.match(log, /^899\\d$/m);
});

test("sets up real tools", { skip: !process.env.SYNAPSE_NETWORK }, async () => {
  const { status, log } = await run(
    steps(`      - uses: actions/checkout@v4
        with: {repository: octocat/Hello-World}
      - run: test -f README
      - uses: actions/setup-python@v5
        with: {python-version: "3.12"}
      - uses: actions/setup-node@v4
        with: {node-version: 22.x}
      - run: |
          python --version
          python3 -c 'import sys; print("python3", sys.version_info[:2])'
          python -m pip install -q six && python -c 'import six; print("six", six.__version__)'
          node -p '"node " + process.versions.node.split(".")[0]'
          npm --version
      - id: hello
        uses: actions/hello-world-javascript-action@main
        with: {who-to-greet: Synapse}
      - run: echo "time \${{ steps.hello.outputs.time }}"
      - uses: snok/install-poetry@v1
        with: {version: 1.8.3, virtualenvs-in-project: true}
      - shell: bash
        run: |
          poetry --version
          poetry init -n --name sample --python ^3.12
          poetry add six
          poetry run python -c 'import six, sys; print("inside", sys.prefix != sys.base_prefix)'
`),
    {
      read: async (repository, ref, path) => {
        const url = `https://raw.githubusercontent.com/${repository}/${ref}/${path}`;
        let response = await fetch(url);

        for (let attempt = 1; attempt < 5 && !response.ok && response.status !== 404; attempt += 1) {
          await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
          response = await fetch(url);
        }

        return response.ok ? response.text() : null;
      },
    },
  );

  assert.equal(status, 0, log);
  assert.match(log, /^Python 3\.12\.\d+$/m);
  assert.match(log, /^python3 \(3, 12\)$/m);
  assert.match(log, /^six \d/m);
  assert.match(log, /^node 22$/m);
  assert.match(log, /Hello,? Synapse/);
  assert.match(log, /^time .*\d/m);
  assert.match(log, /Poetry \(version 1\.8\.3\)/);
  assert.match(log, /^inside True$/m);
});
