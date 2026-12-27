import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useCluster } from "@/lib/cluster";

export function RunForm({ hidden, invalid, send, children }: { hidden: boolean; invalid: boolean; send: () => Promise<string>; children: ReactNode }) {
  const router = useRouter();
  const { refresh } = useCluster();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    if (sending.current || invalid) {
      return;
    }

    sending.current = true;
    setBusy(true);
    setError("");

    try {
      const jobId = await send();

      await refresh();
      router.push(`/dashboard/jobs?job=${encodeURIComponent(jobId)}`);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <form hidden={hidden} onSubmit={submit} noValidate>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 p-card">{children}</div>

      <footer className="flex flex-col gap-3 border-t border-border-subtle p-card sm:flex-row sm:items-center sm:justify-end">
        {error && (
          <p role="alert" className="min-w-0 flex-1 text-sm text-status-bad">
            {error}
          </p>
        )}

        <Button type="submit" loading={busy} disabled={invalid} className="w-full px-6 sm:w-auto">
          {!busy && <Play />}
          <span>{busy ? "Submitting..." : "Run"}</span>
        </Button>
      </footer>
    </form>
  );
}
