import { api, Failed, type Problem, type Translation, type TranslationRequest } from "@/lib/api";

import { splitSource } from "./card";

export function translationRequest(text: string, source: string, inputs: Record<string, string>): TranslationRequest {
  const { repository, ref } = splitSource(source);

  return {
    text,
    ...(repository ? { repository } : {}),
    ...(ref ? { ref } : {}),
    ...(Object.keys(inputs).length ? { inputs } : {}),
  };
}

function reason(failure: unknown) {
  if (failure instanceof Failed && (failure.status === 404 || failure.status === 405)) {
    return "This server cannot translate pipelines. Update it to the version of this page.";
  }

  return `The pipeline could not be checked: ${(failure as Error).message}`;
}

/** Asks the server after the delay. Once cancelled, no answer and no failure is delivered. */
export function translateLater(request: TranslationRequest, delay: number, answered: (translation: Translation) => void, failed: (message: string) => void) {
  const abort = new AbortController();

  const timer = setTimeout(async () => {
    try {
      const translation = await api.translate(request, abort.signal);

      if (!abort.signal.aborted) {
        answered(translation);
      }
    } catch (failure) {
      if (!abort.signal.aborted) {
        failed(reason(failure));
      }
    }
  }, delay);

  return () => {
    clearTimeout(timer);
    abort.abort();
  };
}

export const describe = ({ line, column, message }: Problem) => (line ? `Line ${line}${column ? `, column ${column}` : ""}: ${message}` : message);
