"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function Motion({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;

    if (!element || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(([entry]) => element.toggleAttribute("data-paused", !entry.isIntersecting));
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;

    if (!element || !("IntersectionObserver" in window) || element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.reveal = "pending";

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;

      element.dataset.reveal = "shown";
      observer.disconnect();
    }, { rootMargin: "0px 0px -8% 0px" });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return <div ref={ref} className={cn("reveal", className)}>{children}</div>;
}
