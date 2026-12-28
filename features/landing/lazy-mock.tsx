"use client";

import dynamic from "next/dynamic";
import { type ComponentType, useEffect, useRef, useState } from "react";
import { samplePipeline } from "@/features/mocks/pipeline";

const dashboard = () => import("@/features/mocks/dashboard");
const desktop = () => import("@/features/mocks/desktop");
const android = () => import("@/features/mocks/android");

const Workflows = dynamic(() => dashboard().then((module) => module.WorkflowsMock));

const MOCKS = {
  nodes: { height: 660, Mock: dynamic(() => dashboard().then((module) => module.NodesMock)) },
  limits: { height: 660, Mock: dynamic(() => dashboard().then((module) => module.LimitsMock)) },
  tools: { height: 660, Mock: dynamic(() => dashboard().then((module) => module.ToolsMock)) },
  jobs: { height: 660, Mock: dynamic(() => dashboard().then((module) => module.JobsMock)) },
  run: { height: 660, Mock: dynamic(() => dashboard().then((module) => module.RunMock)) },
  workflows: { height: 660, Mock: () => <Workflows {...samplePipeline()} /> },
  "desktop-setup": { height: 620, Mock: dynamic(() => desktop().then((module) => module.DesktopSetupMock)) },
  "desktop-server": { height: 480, Mock: dynamic(() => desktop().then((module) => module.DesktopServerMock)) },
  "desktop-worker": { height: 480, Mock: dynamic(() => desktop().then((module) => module.DesktopWorkerMock)) },
  "phone-activity": { height: 576, Mock: dynamic(() => android().then((module) => module.ActivityMock)) },
  "phone-connection": { height: 576, Mock: dynamic(() => android().then((module) => module.ConnectionMock)) },
  "phone-limits": { height: 576, Mock: dynamic(() => android().then((module) => module.LimitsMock)) },
  "phone-linux": { height: 576, Mock: dynamic(() => android().then((module) => module.LinuxMock)) },
  consent: { height: 450, Mock: dynamic(() => import("@/features/mocks/connector").then((module) => module.ConsentMock)) },
} satisfies Record<string, { height: number; Mock: ComponentType }>;

export function LazyMock({ name }: { name: keyof typeof MOCKS }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const { height, Mock } = MOCKS[name];

  useEffect(() => {
    const element = ref.current;

    if (!element) return;

    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;

      setNear(true);
      observer.disconnect();
    }, { rootMargin: "600px 0px" });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return <div ref={ref} style={near ? undefined : { height }}>{near && <Mock />}</div>;
}
