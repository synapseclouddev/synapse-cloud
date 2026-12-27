import type { ReactNode } from "react";

export function PageHeader({ title, badge, description, actions }: { title: string; badge?: ReactNode; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-col gap-4 md:mb-6 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-0 break-words text-[26px] font-semibold leading-8">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1.5 text-[15px] text-secondary">{description}</p>}
      </div>
      {actions && <div className="flex min-w-0 flex-wrap gap-2 md:shrink-0">{actions}</div>}
    </div>
  );
}
