import type {
  RunLLMParams,
  RunLLMResult,
} from "./types";
import { resolveRuntimeProfile } from "./runtime/router";
import { runWithFallback } from "./runtime/fallback";

export async function runLLM(
  params: RunLLMParams
): Promise<RunLLMResult> {
  const runtime = resolveRuntimeProfile(params);

  return runWithFallback(
    params,
    runtime.primary,
    runtime.fallback
  );
}