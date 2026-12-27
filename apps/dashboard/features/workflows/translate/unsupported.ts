import { Unsupported } from "./shell";

export function unsupported(failure: unknown): Unsupported {
  if (!(failure instanceof Unsupported)) {
    throw failure;
  }

  return failure;
}
