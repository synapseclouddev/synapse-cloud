import { useState, type FormEvent } from "react";

/** Runs the action of a form once at a time and keeps the reason when it fails. */
export function useSubmit(action: () => Promise<void>, check: () => string = () => "") {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    const found = check();

    setProblem(found);

    if (found || busy) {
      return;
    }

    setBusy(true);

    try {
      await action();
    } catch (failure) {
      setProblem((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return { busy, problem, submit };
}
