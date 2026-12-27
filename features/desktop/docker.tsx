"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { desktop, type Docker } from "@/lib/desktop";
import { poll } from "@/lib/use-poll";

const POLL_MS = 5000;
const INSTRUCTIONS = "https://docs.docker.com/engine/install/";

const COPY = {
  install: {
    button: "Install Docker",
    title: "Install Docker Desktop?",
    description:
      "A console opens and runs winget install --exact --id Docker.DockerDesktop. Answer its questions and the ones of the installer. Docker Desktop has its own license terms, and Windows may need a restart before it works.",
    done: "Follow the console and the installer. Restart the computer if asked, then open Docker Desktop once and accept its terms.",
  },
  start: {
    button: "Start Docker",
    title: "Start Docker?",
    description: "Synapse asks the system to start Docker. The system may ask for your password.",
    done: "Docker is starting. It can take a minute.",
  },
} as const;

export function DockerCard() {
  const [docker, setDocker] = useState<Docker | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [note, setNote] = useState("");

  useEffect(
    () =>
      poll(async () => {
        setDocker(await desktop.docker().catch(() => null));

        return true;
      }, POLL_MS),
    [],
  );

  if (!docker?.supported || docker.state === "running") {
    return null;
  }

  const { action } = docker;
  const copy = action && COPY[action];

  const confirm = async () => {
    if (!action) {
      return;
    }

    setBusy(true);
    setProblem("");
    setNote("");

    try {
      setDocker(await desktop.dockerAction(action));
      setNote(COPY[action].done);
    } catch (failure) {
      setProblem((failure as Error).message);
    }

    setBusy(false);
    setAsking(false);
  };

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>Docker</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-sm text-secondary">
          {docker.state === "missing" ? "Docker is not installed." : "Docker is installed and does not answer."} Tasks that run in an image go to other machines until it does. Synapse notices it by itself.
        </p>

        {!action && (
          <p className="text-sm text-secondary">
            Install Docker Engine with the instructions for your distribution: <span className="break-all select-all">{INSTRUCTIONS}</span>
          </p>
        )}

        {docker.os === "linux" && action === "start" && (
          <p className="text-sm text-secondary">If it runs and still does not answer, add your user to the docker group and log in again.</p>
        )}

        {note && (
          <p role="status" className="text-sm">
            {note}
          </p>
        )}

        {problem && (
          <p role="alert" className="text-sm text-status-bad">
            {problem}
          </p>
        )}

        {copy && <Button onClick={() => setAsking(true)}>{copy.button}</Button>}
      </CardContent>

      {copy && <ConfirmDialog open={asking} onClose={() => setAsking(false)} onConfirm={confirm} title={copy.title} description={copy.description} confirmLabel={copy.button} pending={busy} />}
    </Card>
  );
}
