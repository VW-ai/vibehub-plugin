import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  parseRecord,
  validateSchema,
  validateSemantics,
  verifyContractFixtures
} from "../docs/proposals/personal-ticket-hub/scripts/contract-validator.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTRACT_ROOT = path.join(ROOT, "docs/proposals/personal-ticket-hub");
const CONTRACTS = path.join(CONTRACT_ROOT, "contracts");
const FIXTURES = path.join(CONTRACT_ROOT, "fixtures");

function json(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(CONTRACT_ROOT, relativePath), "utf8"));
}

function walkFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(filePath) : [filePath];
  });
}

test("Personal Hub schema and semantic fixtures have their declared outcomes", () => {
  assert.deepEqual(verifyContractFixtures(CONTRACT_ROOT), { ok: true, failures: [] });
});

test("all valid records pass their strict schema and store-wide semantic checks", () => {
  const projectSchema = json("contracts/personal-project.schema.json");
  const ticketSchema = json("contracts/personal-ticket.schema.json");
  const paths = [
    path.join(FIXTURES, "valid/sample-app.yaml"),
    ...walkFiles(path.join(FIXTURES, "valid")).filter((filePath) => path.basename(filePath).startsWith("pt-"))
  ];

  for (const filePath of paths) {
    const record = parseRecord(filePath);
    const schema = record.kind === "personal_project" ? projectSchema : ticketSchema;
    assert.deepEqual(validateSchema(record, schema), [], filePath);
  }
  assert.deepEqual(validateSemantics(paths), []);
});

test("semantic authority is versioned and separate from structural schemas", () => {
  const semantics = json("contracts/semantic-contract.json");
  assert.equal(semantics.schema_version, 1);
  assert.equal(semantics.kind, "personal_ticket_semantics");
  assert.deepEqual(semantics.lifecycle.states, ["inbox", "draft", "ready", "archived"]);
  assert.deepEqual(semantics.lifecycle.readiness_affecting_fields, [
    "title",
    "desired_outcome",
    "source_refs",
    "source_excerpt",
    "acceptance",
    "next_gate"
  ]);
  assert.deepEqual(semantics.projections.active.state_in, ["inbox", "draft", "ready"]);
  assert.equal(semantics.projections.unassigned.project_refs_length, 0);
  assert.equal(semantics.source_policy.prior_transcript_harvest, false);
  assert.equal(semantics.source_policy.implicit_repository_scan, false);
});

test("configuration pointer and store marker have distinct strict authority", () => {
  const configSchema = json("contracts/personal-hub-config.schema.json");
  const storeSchema = json("contracts/personal-ticket-store.schema.json");
  const semantics = json("contracts/semantic-contract.json");

  assert.equal(configSchema.additionalProperties, false);
  assert.deepEqual(configSchema.required, ["schema_version", "kind", "data_root"]);
  assert.equal(storeSchema.additionalProperties, false);
  assert.deepEqual(storeSchema.required, ["schema_version", "kind", "format_version"]);
  assert.deepEqual(semantics.configuration.pointer_owns, ["data_root"]);
  assert.equal(semantics.configuration.store_marker_filename, "store.yaml");
  assert.equal(semantics.configuration.provider_secrets_allowed, false);
  assert.equal(semantics.configuration.project_context_allowed, false);
});

test("contract and fixture bytes contain no known private pilot identifiers", () => {
  const forbidden = [
    ["mint", "y"].join(""),
    ["Mint", "y-Dental"].join(""),
    ["C", "RM-"].join(""),
    ["SCR", "APE-"].join(""),
    ["F", "B-"].join("")
  ];
  const files = [...walkFiles(CONTRACTS), ...walkFiles(FIXTURES)];

  for (const filePath of files) {
    const contents = fs.readFileSync(filePath, "utf8");
    for (const pattern of forbidden) {
      assert.equal(contents.includes(pattern), false, `${filePath} contains a private pilot identifier`);
    }
  }
});
