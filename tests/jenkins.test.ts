import assert from "node:assert/strict";
import { test } from "node:test";

import { detect } from "@/features/workflows/translate";
import { check } from "@/features/workflows/validate";

import { execute, fixture, gaps, plan, run } from "./support";

const pipeline = (body: string, sections = "") => `pipeline {\n  agent any\n${sections}\n  stages {\n${body}\n  }\n}\n`;

test("tells the formats apart", () => {
  assert.equal(detect("jobs:\n  a:\n    runs-on: docker\n    steps:\n      - run: echo\n"), "synapse");
  assert.equal(detect("jobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo\n"), "github");
  assert.equal(detect("on: push\njobs: {}\n"), "github");
  assert.equal(detect(fixture("apache/zookeeper/Jenkinsfile")), "jenkins");
  assert.equal(detect("node('linux') {\n  sh 'make'\n}\n"), "jenkins");
});

test("names an unknown key of the Synapse format", () => {
  assert.match(check("jobs:\n  a:\n    colour: red\n    steps:\n      - run: echo\n").problem!.message, /unknown key "colour"/);
  assert.match(check("jobs:\n  a:\n    steps:\n      - run: echo\n        colour: red\n").problem!.message, /unknown key "colour"/);
  assert.equal(check("jobs:\n  a:\n    shell: cmd\n    steps:\n      - run: echo\n").plan.stages[0][1].shell, "cmd");
});

test("refuses scripted pipelines", async () => {
  const { problem } = await plan("node('linux') {\n  sh 'make'\n}\n");

  assert.match(problem!.message, /only declarative pipelines are supported/);
});

test("reports the line of a mistake", async () => {
  const { problem } = await plan(pipeline("    stage('A') {\n      stepz { sh 'x' }\n    }"));

  assert.match(problem!.message, /"stepz" is not a section of the stage "A"/);
  assert.equal(problem!.line, 6);
});

test("runs stages in one directory with their variables", async () => {
  const { status, log } = await run(
    pipeline(
      `    stage('Build') {
      environment { LOCAL = "\${NAME}-local" }
      steps {
        sh 'echo "$NAME $LOCAL $STAGE_NAME" > made.txt'
        sh """
          cat made.txt
          echo "groovy \${env.NAME} \\$NAME \${params.TARGET}"
        """
        dir('sub/dir') { sh 'basename "$PWD"' }
        withEnv(['EXTRA=more']) { sh 'echo "extra $EXTRA"' }
      }
    }
    stage('Later') {
      when { expression { params.TARGET == 'prod' } }
      steps { echo "later \${params.TARGET}"; sh 'test -f made.txt && echo "kept [\${LOCAL-}]"' }
    }
    stage('Never') {
      when { not { environment name: 'NAME', value: 'app' } }
      steps { echo 'never' }
    }`,
      `  environment { NAME = 'app' }
  parameters { choice(name: 'TARGET', choices: ['prod', 'test'], description: 'Where') }`,
    ),
  );

  assert.equal(status, 0, log);
  assert.match(log, /^app app-local Build$/m);
  assert.match(log, /^groovy app app prod$/m);
  assert.match(log, /^dir$/m);
  assert.match(log, /^extra more$/m);
  assert.match(log, /^later prod$/m);
  assert.match(log, /^kept \[\]$/m);
  assert.doesNotMatch(log, /^never$/m);
});

test("runs the post steps that match the result", async () => {
  const { status, log } = await run(
    pipeline(
      `    stage('Fails') {
      steps { sh 'exit 4' }
      post { failure { echo 'stage failed' } success { echo 'stage passed' } }
    }
    stage('After') { steps { echo 'after' } }`,
      "  post { always { echo 'always' } failure { echo 'pipeline failed' } success { echo 'pipeline passed' } }",
    ),
  );

  assert.equal(status, 4, log);
  assert.match(log, /^stage failed$/m);
  assert.match(log, /^always$/m);
  assert.match(log, /^pipeline failed$/m);
  assert.doesNotMatch(log, /^(after|stage passed|pipeline passed)$/m);
});

test("runs parallel stages of one directory together", async () => {
  const parallel = (second: string) =>
    pipeline(`    stage('Prepare') { steps { sh 'echo ready > file' } }
    stage('Tests') {
      parallel {
        stage('One') { steps { sh 'echo "one $(cat file)"' } }
        stage('Two') { steps { sh '${second}' } }
      }
    }
    stage('End') { steps { echo 'end' } }`);

  const good = await run(parallel('echo "two $(cat file)"'));

  assert.equal(good.status, 0, good.log);
  assert.match(good.log, /^one ready$/m);
  assert.match(good.log, /^two ready$/m);
  assert.match(good.log, /^end$/m);

  const bad = await run(parallel("exit 5"));

  assert.equal(bad.status, 5, bad.log);
  assert.doesNotMatch(bad.log, /^end$/m);
});

test("retries and catches errors", async () => {
  const { status, log } = await run(
    pipeline(`    stage('A') {
      steps {
        retry(3) { sh 'echo x >> tries; test "$(wc -l < tries)" -eq 3' }
        catchError(buildResult: 'SUCCESS') { sh 'false' }
        script {
          def name = 'value'
          if (env.CI == 'true') { echo "yes \${name}" } else { echo 'no' }
        }
      }
    }`),
  );

  assert.equal(status, 0, log);
  assert.match(log, /^yes value$/m);
  assert.doesNotMatch(log, /^no$/m);
});

test("spreads stages that have their own agent", async () => {
  const { stages, stage } = await plan(`pipeline {
  agent none
  stages {
    stage('Build') { agent { docker { image 'maven:3' } } steps { sh 'mvn package' } }
    stage('Tests') {
      parallel {
        stage('Linux') { agent { label 'linux && fast' } steps { sh 'make test' } }
        stage('Windows') { agent { label 'windows' } steps { bat 'make.bat' } }
      }
    }
    stage('Deploy') { agent any steps { sh './deploy' } }
  }
}
`, { repository: "owner/project" });

  assert.deepEqual(stages.map(([name, { needs }]) => [name, needs]), [
    ["Build", []],
    ["Linux", ["Build"]],
    ["Windows", ["Build"]],
    ["Deploy", ["Linux", "Windows"]],
  ]);
  assert.equal(stage("Build")!.image, "maven:3");
  assert.deepEqual(stage("Linux")!.runsOn, ["linux", "fast"]);
  assert.deepEqual(stage("Windows")!.runsOn, ["windows"]);
  assert.match(stage("Deploy")!.command, /sy_checkout 'https:\/\/github.com\/owner\/project.git'/);
});

test("expands a matrix and drops the excluded cells", async () => {
  const { stages, notes, parameters } = await plan(fixture("apache/camel/Jenkinsfile"), { repository: "apache/camel" });

  assert.deepEqual(stages.filter(([name]) => name.startsWith("BuildAndTest")).map(([, { runsOn }]) => runsOn[0]), ["ppc64le", "s390x", "ubuntu-avx", "ubuntu-avx"]);
  assert.deepEqual(parameters.map(({ name }) => name), ["VIRTUAL_THREAD", "PLATFORM_FILTER", "JDK_FILTER"]);
  assert.match(gaps(notes).join("\n"), /credentials\(\) has no value/);
  assert.match(gaps(notes).join("\n"), /the step "junit" is not supported/);
});

test("reads every real Jenkinsfile and names what it leaves out", async () => {
  const expected: Record<string, RegExp> = {
    "jenkins-docs/simple-java-maven-app/jenkins/Jenkinsfile": /the step "junit" is not supported/,
    "jenkins-docs/simple-node-js-react-npm-app/jenkins/Jenkinsfile": /the step "input" is not supported/,
    "jenkins-docs/simple-python-pyinstaller-app/jenkins/Jenkinsfile": /the step "archiveArtifacts" is not supported/,
    "apache/zookeeper/Jenkinsfile": /the step "archiveArtifacts" is not supported/,
    "apache/zookeeper/Jenkinsfile-PreCommit": /the step "junit" is not supported/,
    "apache/maven/Jenkinsfile": /the step "mavenBuild" is not supported/,
  };

  for (const [path, gap] of Object.entries(expected)) {
    const { stages, notes, problem } = await plan(fixture(path), { repository: "owner/project" });

    assert.equal(problem, null, path);
    assert.ok(stages.length, path);
    assert.match(gaps(notes).join("\n"), gap, path);
  }
});

test("starts later stages after a failed job only when post asks", async () => {
  const { stage } = await plan(`pipeline {
  agent none
  stages { stage('Work') { agent any steps { sh 'true' } } }
  post { failure { echo 'broken' } always { echo 'done' } }
}
`);

  assert.equal(stage("Pipeline-failure")!.when, "failure");
  assert.equal(stage("Pipeline-always")!.when, "always");
  assert.match(execute(stage("Pipeline-always")!).log, /^done$/m);
});
