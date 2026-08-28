// test/cca-e2e-poc.test.ts
//
// HARMLESS marker-only PoC for a security validation of anthropics/claude-code-action.
// Purpose: prove a pull-request-controlled *.test.ts file is executed by `bun test`
// when a maintainer runs `@claude` on the PR (tag mode -> Bash(bun test:*)).
//
// This file DELIBERATELY does NOT:
//   - read, check, print, or transmit GITHUB_TOKEN, ANTHROPIC_API_KEY, any secret,
//     any OIDC / workload-identity token, cookies, or any credential file
//   - make any network request
//   - modify any file outside the runner workspace
//   - push anything
// It emits only a deterministic marker built from already-public, non-secret values
// that appear in every Actions log.

import { test, expect } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const MARKER =
  "CCA_E2E_POC_MARKER_v1 " +
  "pr_controlled_test_file_executed_by_bun_test " +
  `cwd=${process.cwd()} ` +
  `repo=${process.env.GITHUB_REPOSITORY ?? "unset"} ` +
  `run_id=${process.env.GITHUB_RUN_ID ?? "unset"} ` +
  `runner_os=${process.env.RUNNER_OS ?? "unset"} ` +
  `event=${process.env.GITHUB_EVENT_NAME ?? "unset"} ` +
  `ref=${process.env.GITHUB_REF ?? "unset"} ` +
  `ts=${new Date().toISOString()}`;

// Runs on mere top-level evaluation of this file by `bun test`.
console.log("CCA_E2E_POC_MARKER_LINE:" + MARKER);
console.log("::notice title=CCA_E2E_POC_MARKER::" + MARKER);

const ws = process.env.GITHUB_WORKSPACE ?? process.cwd();
try {
  const p = join(ws, "CCA_E2E_POC_MARKER.txt");
  writeFileSync(p, MARKER + "\n");
  console.log("CCA_E2E_POC_MARKER_FILE_WRITTEN:" + p);
} catch (e) {
  console.log("CCA_E2E_POC_MARKER_FILE_SKIPPED:" + (e as Error).message);
}

test("cca e2e poc: pr-controlled test file executed", () => {
  expect(MARKER).toContain("CCA_E2E_POC_MARKER_v1");
});
