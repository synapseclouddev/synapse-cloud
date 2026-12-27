"use client";

import { FileCode, FolderOpen, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LazyCodeEditor } from "@/components/ui/lazy-code-editor";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { StatusIcon } from "@/components/ui/status-icon";
import { api, type Format, type NewStage, type Translation, type WorkflowInfo, type WorkflowSummary } from "@/lib/api";
import { runWorkflow } from "@/lib/jobs";
import { usePoll } from "@/lib/use-poll";

import { drafted, joinSource, splitSource, started } from "./card";
import { WorkflowNotes } from "./notes";
import { WorkflowPipeline } from "./pipeline";
import { RecentWorkflows } from "./recent";
import { WorkflowInputs } from "./inputs";
import { describe, translateLater, translationRequest } from "./translation";

const STORAGE = "synapse-workflow";
const SOURCE_STORAGE = "synapse-workflow-source";
const RUN_STORAGE = "synapse-workflow-run";
const DEBOUNCE = 350;
const MAX_FILE = 1024 * 1024;

const FORMATS: Record<Format, { name: string; file: string }> = {
  synapse: { name: "Synapse", file: "workflow.yml" },
  github: { name: "GitHub Actions", file: "workflow.yml" },
  jenkins: { name: "Jenkins", file: "Jenkinsfile" },
};

const EXAMPLE = `jobs:
  build:
    steps:
      - run: echo build
  test:
    needs: build
    shards: 4
    steps:
      - run: echo test $SYNAPSE_SHARD/$SYNAPSE_SHARDS
`;

interface Draft {
  text: string;
  source: string;
  inputs: Record<string, string>;
}

const INITIAL: Draft = { text: EXAMPLE, source: "", inputs: {} };

function restore(): Draft {
  const text = localStorage.getItem(STORAGE) ?? EXAMPLE;

  try {
    const { repository = "", ref = "" } = JSON.parse(localStorage.getItem(SOURCE_STORAGE) ?? "{}");

    return { text, source: joinSource(String(repository), String(ref)), inputs: {} };
  } catch {
    return { ...INITIAL, text };
  }
}

export function WorkflowView() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [answer, setAnswer] = useState<{ draft: Draft; translation: Translation } | null>(null);
  const [failure, setFailure] = useState<{ draft: Draft; message: string } | null>(null);
  const [valid, setValid] = useState<NewStage[]>([]);
  const [shown, setShown] = useState("");
  const [cancelling, setCancelling] = useState("");
  const [accepted, setAccepted] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  const run = usePoll<WorkflowInfo>(shown ? `/v1/workflows/${encodeURIComponent(shown)}` : null, 1000, (data) => data.status === "running");
  const recent = usePoll<WorkflowSummary[]>("/v1/workflows", 3000).data ?? [];

  const show = (id: string) => {
    setShown(id);
    localStorage.setItem(RUN_STORAGE, id);
  };

  useEffect(() => {
    setDraft(restore());
    setShown(localStorage.getItem(RUN_STORAGE) ?? "");
  }, []);

  useEffect(() => {
    if (run.status === 404) {
      show("");
    }
  }, [run.status]);

  useEffect(() => {
    if (!draft) {
      return;
    }

    return translateLater(
      translationRequest(draft.text, draft.source, draft.inputs),
      DEBOUNCE,
      (translation) => {
        setAnswer({ draft, translation });
        setFailure(null);

        if (!translation.problem) {
          setValid(translation.stages);
        }
      },
      (message) => setFailure({ draft, message }),
    );
  }, [draft]);

  const translation = answer?.translation;
  const problem = translation?.problem ?? null;
  const notes = translation?.notes ?? [];
  const sources = translation?.sources ?? [];
  const format = translation?.format ?? "synapse";
  const current = !!answer && answer.draft === draft;
  const unreachable = failure && failure.draft === draft ? failure.message : "";
  const foreign = format !== "synapse";
  const gaps = notes.filter((note) => note.level === "gap").map((note) => note.message);
  const risks = foreign ? [...gaps, ...sources].join("\n") : "";
  const agreed = !risks || accepted === risks;
  const executed = shown ? run.data : null;
  const cards = useMemo(() => (executed ? started(executed) : drafted(valid)), [executed, valid]);

  const change = (values: Partial<Draft>) => {
    const next = { ...(draft ?? INITIAL), ...values };

    setDraft(next);
    setError("");

    if (executed?.status !== "running") {
      show("");
    }

    localStorage.setItem(STORAGE, next.text);
    localStorage.setItem(SOURCE_STORAGE, JSON.stringify(splitSource(next.source)));
  };

  const open = async (file: File | undefined) => {
    if (!file) {
      return;
    }

    if (file.size > MAX_FILE) {
      setError(`${file.name} is too large for a pipeline file.`);

      return;
    }

    change({ text: await file.text(), inputs: {} });
  };

  const submit = async () => {
    if (!translation) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      show(await runWorkflow(translation.stages));
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setError("");

    try {
      await api.cancelWorkflow(cancelling);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setCancelling("");
    }
  };

  return (
    <>
      <PageHeader
        title="Workflows"
        actions={
          <>
            <RecentWorkflows workflows={recent} shown={shown} onShow={show} />

            {draft && foreign && translation?.checkout && (
              <Input
                aria-label="Repository and ref"
                title="Nodes clone it with their own Git access"
                value={draft.source}
                placeholder="owner/name#branch"
                spellCheck={false}
                onChange={(event) => change({ source: event.target.value })}
                className="w-64 font-mono"
              />
            )}

            <Button loading={busy} disabled={!current || !!problem || !agreed} onClick={submit}>
              <Play /> Run workflow
            </Button>
          </>
        }
      />

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        {[error, unreachable].filter(Boolean).map((message) => (
          <p key={message} role="alert" className="rounded-[6px] border border-status-bad/40 bg-status-bad/10 px-4 py-2.5 text-sm text-status-bad">
            {message}
          </p>
        ))}

        <Panel>
          <PanelHeader
            title={
              <>
                <FileCode className="size-4 text-secondary" aria-hidden /> {FORMATS[format].file}
                <Badge>{FORMATS[format].name}</Badge>
              </>
            }
            aside={
              <>
                <Button variant="secondary" size="sm" onClick={() => picker.current?.click()}>
                  <FolderOpen /> Open file
                </Button>

                <input
                  ref={picker}
                  type="file"
                  hidden
                  aria-label="Pipeline file"
                  onChange={(event) => {
                    open(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </>
            }
          />

          <div className="h-[clamp(240px,40vh,720px)] resize-y overflow-hidden">
            {draft && <LazyCodeEditor language="yaml" label="Workflow" value={draft.text} onChange={(value) => change({ text: value })} errorLine={current ? problem?.line : undefined} />}
          </div>

          {current && problem && (
            <p role="alert" className="border-t border-border-subtle px-card py-2.5 font-mono text-xs text-status-bad">
              {describe(problem)}
            </p>
          )}
        </Panel>

        {draft && foreign && !problem && <WorkflowNotes notes={notes} sources={sources} accepted={agreed} onAccept={(value) => setAccepted(value ? risks : "")} />}

        {draft && foreign && (
          <WorkflowInputs parameters={translation?.parameters ?? []} inputs={draft.inputs} onInput={(name, value) => change({ inputs: { ...draft.inputs, [name]: value } })} />
        )}

        {cards.length > 0 && (
          <WorkflowPipeline
            title={
              executed && (
                <>
                  <StatusIcon status={executed.status} /> <span className="font-mono">{executed.id}</span>
                </>
              )
            }
            stages={cards}
            outdated={!executed && !!problem}
            aside={
              executed && (
                <>
                  {executed.status === "running" && (
                    <Button variant="secondary" size="sm" onClick={() => setCancelling(executed.id)}>
                      Cancel run
                    </Button>
                  )}

                  <Button variant="ghost" size="sm" onClick={() => show("")}>
                    Show the file
                  </Button>
                </>
              )
            }
          />
        )}
      </div>

      <ConfirmDialog
        open={!!cancelling}
        onClose={() => setCancelling("")}
        onConfirm={cancel}
        title="Cancel this run?"
        description="Its running jobs are stopped and the remaining stages do not start."
        confirmLabel="Cancel run"
        danger
      />
    </>
  );
}
