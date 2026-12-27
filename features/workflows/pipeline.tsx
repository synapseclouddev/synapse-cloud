"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Panel, PanelHeader } from "@/components/ui/panel";

import type { Card } from "./card";
import { StageDetail } from "./detail";
import { CARD_HEIGHT, layout } from "./graph";
import { WorkflowStage } from "./stage";

interface Props {
  title?: ReactNode;
  stages: Card[];
  outdated: boolean;
  aside?: ReactNode;
}

export function WorkflowPipeline({ title, stages, outdated, aside }: Props) {
  const viewport = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const [opened, setOpened] = useState("");

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));

    observer.observe(viewport.current!);

    return () => observer.disconnect();
  }, []);

  const graph = useMemo(() => layout(stages, available), [stages, available]);

  const done = new Set(stages.filter((stage) => stage.state === "done").map((stage) => stage.name));

  return (
    <Panel>
      {(title || outdated) && (
        <PanelHeader
          title={title}
          aside={
            <span className="flex items-center gap-3 text-sm text-secondary">
              {outdated && <span className="text-status-warn">Outdated until the file is valid</span>}
              {aside}
            </span>
          }
        />
      )}

      <div className="max-h-[560px] overflow-auto p-4">
        <div ref={viewport} className="min-w-0">
          <div className="relative mx-auto" style={{ width: graph.width, height: graph.height }}>
            <svg width={graph.width} height={graph.height} className="absolute inset-0 overflow-visible" aria-hidden>
              <defs>
                <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                  <path d="M 0 0 L 8 4 L 0 8 z" fill="#71717a" />
                </marker>
              </defs>

              {graph.edges.map((edge) => (
                <path
                  key={`${edge.from}>${edge.to}`}
                  d={edge.path}
                  fill="none"
                  strokeWidth={1.5}
                  markerEnd="url(#arrow)"
                  className={done.has(edge.from) ? "stroke-status-ok/60" : "stroke-border-hover"}
                />
              ))}
            </svg>

            <ol>
              {stages.map((stage) => {
                const { x, y } = graph.positions.get(stage.name)!;

                return <WorkflowStage key={stage.name} stage={stage} x={x} y={y} width={graph.cardWidth} height={CARD_HEIGHT} onOpen={setOpened} />;
              })}
            </ol>
          </div>
        </div>
      </div>

      <StageDetail stage={stages.find((stage) => stage.name === opened) ?? null} onClose={() => setOpened("")} />
    </Panel>
  );
}
