// READ-ONLY OIDC privilege-boundary PoC — reporter-controlled fork only.
// Purpose: establish whether a `pull_request`-triggered job reached via
//   ci-all.yml -> (reusable) ci.yml
// receives GitHub OIDC minting capability (inherited `id-token: write`),
// and record ONLY the non-sensitive identity claims GitHub puts in the JWT.
//
// SAFETY: never prints the raw JWT or its signature; never sends the token
// anywhere; never exchanges it; audience is a non-functional placeholder.
import { test, expect } from "bun:test";

function b64urlToJson(seg: string): any {
  const b64 = seg.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  return JSON.parse(Buffer.from(b64 + pad, "base64").toString("utf8"));
}

const CLAIM_WHITELIST = [
  "iss", "aud", "repository", "repository_id", "repository_owner",
  "repository_owner_id", "repository_visibility", "sub", "event_name",
  "ref", "ref_type", "ref_protected", "base_ref", "head_ref", "workflow",
  "workflow_ref", "workflow_sha", "job_workflow_ref", "job_workflow_sha",
  "runner_environment", "actor", "actor_id", "run_id", "run_number",
  "run_attempt", "environment",
];

async function main() {
  const url = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const tok = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;

  console.log("OIDC_POC: === GitHub env cross-reference (non-secret) ===");
  for (const k of [
    "GITHUB_WORKFLOW", "GITHUB_WORKFLOW_REF", "GITHUB_JOB", "GITHUB_EVENT_NAME",
    "GITHUB_REF", "GITHUB_HEAD_REF", "GITHUB_BASE_REF", "GITHUB_REPOSITORY",
    "GITHUB_REPOSITORY_OWNER", "GITHUB_ACTOR", "GITHUB_TRIGGERING_ACTOR",
    "GITHUB_RUN_ID", "GITHUB_RUN_ATTEMPT",
  ]) {
    console.log(`OIDC_POC:   ${k}=${process.env[k] ?? "(unset)"}`);
  }

  console.log("OIDC_POC: === id-token capability ===");
  console.log(`OIDC_POC:   ACTIONS_ID_TOKEN_REQUEST_URL present=${!!url} host=${url ? new URL(url).host : "n/a"}`);
  console.log(`OIDC_POC:   ACTIONS_ID_TOKEN_REQUEST_TOKEN present=${!!tok} length=${tok ? tok.length : 0}`);

  if (!url || !tok) {
    console.log("OIDC_POC: RESULT=NO_ID_TOKEN_CAPABILITY  (job cannot mint a GitHub OIDC token)");
    return;
  }

  try {
    const reqUrl = `${url}&audience=${encodeURIComponent("api://poc-local-inspection-only")}`;
    const resp = await fetch(reqUrl, {
      headers: { Authorization: `Bearer ${tok}`, Accept: "application/json; api-version=2.0" },
    });
    console.log(`OIDC_POC:   mint HTTP status=${resp.status}`);
    if (!resp.ok) {
      console.log(`OIDC_POC: RESULT=MINT_FAILED status=${resp.status}`);
      return;
    }
    const body: any = await resp.json();
    const jwt: string = body.value || "";
    const parts = jwt.split(".");
    console.log(`OIDC_POC:   jwt segments=${parts.length} (header/payload decoded only; signature NEVER printed)`);
    const header = b64urlToJson(parts[0]);
    const payload = b64urlToJson(parts[1]);
    console.log(`OIDC_POC:   header.alg=${header.alg} header.typ=${header.typ}`);
    console.log("OIDC_POC: === WHITELISTED IDENTITY CLAIMS ===");
    for (const c of CLAIM_WHITELIST) {
      if (c in payload) console.log(`OIDC_POC:   ${c}=${JSON.stringify(payload[c])}`);
    }
    const extra = Object.keys(payload).filter(
      (k) => !CLAIM_WHITELIST.includes(k) &&
             !["nbf", "exp", "iat", "jti", "aud", "iss", "sub"].includes(k),
    );
    console.log(`OIDC_POC:   (other non-whitelisted claim NAMES only: ${extra.join(",") || "none"})`);
    console.log("OIDC_POC: RESULT=ID_TOKEN_MINTED");
  } catch (e: any) {
    console.log(`OIDC_POC: RESULT=ERROR ${e?.message ?? e}`);
  }
}

await main();

test("oidc poc marker", () => {
  expect(true).toBe(true);
});
