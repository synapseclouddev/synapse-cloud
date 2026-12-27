import { Input } from "@/components/ui/input";

import type { Parameter } from "./translate";

interface FieldProps {
  field: Parameter;
  value: string;
  onChange: (value: string) => void;
}

function ParameterField({ field, value, onChange }: FieldProps) {
  if (field.type === "boolean") {
    return (
      <label className="flex min-h-control items-center gap-2 self-end text-sm">
        <input type="checkbox" checked={value === "true"} onChange={(event) => onChange(String(event.target.checked))} className="size-4 accent-foreground" />
        <span className="font-mono">{field.name}</span>
      </label>
    );
  }

  return (
    <label className="block min-w-0 text-sm">
      <span className="mb-1 block text-[13px] text-secondary">
        {field.required ? `${field.name} (required)` : field.name}
      </span>

      {field.type === "choice" ? (
        <select value={value} onChange={(event) => onChange(event.target.value)} className="h-control w-full rounded-control bg-input px-3 font-mono text-sm">
          {field.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : (
        <Input value={value} onChange={(event) => onChange(event.target.value)} className="font-mono" />
      )}

      {field.description && <span className="mt-1 block text-xs text-muted-foreground">{field.description}</span>}
    </label>
  );
}

interface Props {
  parameters: Parameter[];
  inputs: Record<string, string>;
  onInput: (name: string, value: string) => void;
}

export function WorkflowInputs({ parameters, inputs, onInput }: Props) {
  if (!parameters.length) {
    return null;
  }

  return (
    <details className="text-sm" open={parameters.some((field) => field.required && !(inputs[field.name] ?? field.value)) || undefined}>
      <summary className="cursor-pointer text-secondary">
        {parameters.length} {parameters.length === 1 ? "input" : "inputs"}
      </summary>

      <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {parameters.map((field) => (
          <ParameterField key={field.name} field={field} value={inputs[field.name] ?? field.value} onChange={(value) => onInput(field.name, value)} />
        ))}
      </div>
    </details>
  );
}
