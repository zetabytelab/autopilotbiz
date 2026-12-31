import test from "node:test";
import assert from "node:assert/strict";
import { LOG_ENTRIES } from "../../content/log/entries.ts";
import { validateLogEntries, isValidLogDate, resolveLogEntries, sortLogEntries } from "../../lib/log.ts";

const good = {
  id: "2026-10-01-sample-entry",
  date: "2026-10-01",
  title: "Sample",
  summary: "One line.",
  type: "launch",
  subject: "Sample Co",
  source: { name: "Example News", url: "https://news.example-site.io/a" },
};

test("every seeded Log entry is valid (real https source, real date, known tags)", () => {
  assert.deepEqual(validateLogEntries(LOG_ENTRIES), []);
  assert.ok(LOG_ENTRIES.length > 0);
});

test("validator rejects missing/bad sources, dates and unknown tags", () => {
  const bad = (patch) => validateLogEntries([{ ...good, ...patch }]);
  assert.deepEqual(validateLogEntries([good]), []);
  assert.ok(bad({ source: { name: "x", url: "" } }).length);
  assert.ok(bad({ source: { name: "x", url: "http://insecure.io/a" } }).length);
  assert.ok(bad({ source: { name: "", url: "https://a.io/x" } }).length);
  assert.ok(bad({ date: "2026-02-31" }).length);
  assert.ok(bad({ date: "Oct 2026" }).length);
  assert.ok(bad({ date: "2999-01-01" }).length);
  assert.ok(bad({ type: "rumor" }).length);
  assert.ok(bad({ layer: "nope" }).length);
  assert.ok(bad({ company: "not-a-company" }).length);
  assert.ok(bad({ tool: "Not A Tool" }).length);
  assert.ok(bad({ subject: undefined }).length);
  assert.ok(bad({ summary: "two\nlines" }).length);
  assert.ok(validateLogEntries([good, good]).some((e) => /duplicate/.test(e)));
});

test("layer must match the tool's stack category", () => {
  assert.deepEqual(validateLogEntries([{ ...good, tool: "Pion", layer: "agents" }]), []);
  assert.ok(validateLogEntries([{ ...good, tool: "Pion", layer: "data" }]).length);
});

test("the Log never mentions Dealroom, or Autopilot Index's own sale or exit", () => {
  // Dealroom is always blocked, including in a third-party entry.
  assert.ok(validateLogEntries([{ ...good, summary: "Dealroom listing update." }]).length);
  assert.ok(validateLogEntries([{ ...good, company: "base44", title: "Base44 on Dealroom" }]).length);
  // Our own sale/exit is blocked, even if a company/subject is also set.
  assert.ok(validateLogEntries([{ ...good, title: "Autopilot Index plans an exit" }]).length);
  assert.ok(validateLogEntries([{ ...good, subject: "The Autopilot Index", title: "Plans a sale" }]).length);
  assert.ok(validateLogEntries([{ ...good, summary: "Details of our sale." }]).length);
  // Third-party sales and reported acquisition talks are allowed.
  assert.deepEqual(
    validateLogEntries([{ ...good, company: "base44", title: "Base44 sale to Wix", summary: "A completed exit, per the source." }]),
    [],
  );
  assert.deepEqual(
    validateLogEntries([{ ...good, company: "listen-labs", title: "Reportedly in talks to be acquired", summary: "Talks are not a closed deal." }]),
    [],
  );
  // Seeded entries may mention third-party sales, but never Dealroom or our own sale/exit.
  for (const e of LOG_ENTRIES) {
    const text = `${e.title} ${e.summary} ${e.subject ?? ""} ${e.source?.name ?? ""} ${e.source?.url ?? ""}`;
    assert.doesNotMatch(text, /dealroom/i);
    assert.doesNotMatch(text, /autopilot\s*index/i);
    assert.doesNotMatch(text, /\bour\s+(own\s+)?(sale|exit)\b/i);
  }
});

test("date helper accepts YYYY-MM-DD and YYYY-MM only", () => {
  assert.ok(isValidLogDate("2026-10-08"));
  assert.ok(isValidLogDate("2026-10"));
  assert.ok(!isValidLogDate("2026-13"));
  assert.ok(!isValidLogDate("2026-10-8"));
});

test("entries sort newest-first; month-only dates follow dated days of that month", () => {
  const order = sortLogEntries([
    { ...good, id: "a-month-only", date: "2026-10" },
    { ...good, id: "b-early", date: "2026-10-02" },
    { ...good, id: "c-late", date: "2026-10-20" },
    { ...good, id: "d-nov", date: "2026-11-01" },
  ]).map((e) => e.id);
  assert.deepEqual(order, ["d-nov", "c-late", "b-early", "a-month-only"]);
  const resolved = resolveLogEntries(LOG_ENTRIES);
  assert.equal(resolved.length, LOG_ENTRIES.length);
  assert.ok(resolved.every((e) => e.entity));
  assert.ok(resolved.filter((e) => e.company).every((e) => e.indexPath === `/companies/${e.company}`));
});
