import { File as FileIcon, Upload, X } from "lucide-react";
import { useState, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

const VISIBLE = 50;

interface Props {
  label: string;
  hint: string;
  files: File[];
  onChange: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
}

export function FileUpload({ label, hint, files, onChange, accept, multiple }: Props) {
  const [over, setOver] = useState(false);

  const pick = (list: FileList | null) => {
    const picked = [...(list ?? [])].filter((file) => !accept || file.name.endsWith(accept));

    if (picked.length) {
      onChange(multiple ? picked : picked.slice(0, 1));
    }
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    pick(event.dataTransfer.files);
  };

  return (
    <div className="min-w-0 text-sm">
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          "flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-3 text-center transition-colors focus-within:border-foreground hover:border-border-hover hover:bg-surface-hover",
          over ? "border-foreground bg-surface-hover" : "border-border",
        )}
      >
        <Upload className="size-4 text-secondary" aria-hidden />
        <span className="text-secondary">{files.length ? `Replace ${label.toLowerCase()}` : hint}</span>

        <input
          type="file"
          aria-label={label}
          accept={accept}
          multiple={multiple}
          onChange={(event) => {
            pick(event.target.files);
            event.target.value = "";
          }}
          className="sr-only"
        />
      </label>

      {!!files.length && (
        <ul className="mt-2 max-h-40 divide-y divide-border-subtle overflow-auto rounded-control border border-border">
          {files.slice(0, VISIBLE).map((file, index) => (
            <li key={`${file.name}-${index}`} className="flex items-center gap-3 px-3 py-1.5">
              <FileIcon className="size-4 shrink-0 text-secondary" aria-hidden />
              <span title={file.name} className="min-w-0 flex-1 truncate font-mono text-xs">
                {file.name}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-secondary">{size(file.size)}</span>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${file.name}`} onClick={() => onChange(files.filter((_, at) => at !== index))}>
                <X />
              </Button>
            </li>
          ))}

          {files.length > VISIBLE && <li className="px-3 py-1.5 text-xs text-secondary">and {files.length - VISIBLE} more files</li>}
        </ul>
      )}
    </div>
  );
}
