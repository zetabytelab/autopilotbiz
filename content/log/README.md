# The Autopilot Log — how to add an entry

Entries live in **one file**: `content/log/entries.ts` (the `LOG_ENTRIES` array). Append a new
object anywhere in the array — the page at `/log` and the API at `/api/v1/log` sort
newest-first. Types and validation are in `lib/log.ts`.

```ts
{
  id: "2026-11-15-example-launch",     // unique lowercase slug: YYYY-MM[-DD]-short-name
  date: "2026-11-15",                  // YYYY-MM-DD, or YYYY-MM if the day is not documented
  title: "Example launches X",         // what changed, max 140 chars
  summary: "One plain-text line.",     // max 280 chars, no line breaks
  type: "launch",                      // launch | funding | pricing | acquisition | index-added | experiment | report | milestone
  company: "polsia",                   // optional: index slug from lib/data.ts (adds the /companies/<slug> link)
  tool: "Pion",                        // optional: stack tool name exactly as in lib/data.ts
  layer: "agents",                     // optional: stack layer key; must match `tool`'s category if both set
  subject: "Guinndex",                 // entity label for things outside the index (needed if no company/tool)
  source: { name: "TechCrunch", url: "https://…" }, // REQUIRED: a real, public https source
}
```

## Rules

- **Every entry needs a real source URL.** No source, no entry. Never guess a date or a day.
- Use the original or best public source; say "per X" / "operator-reported" when a figure is self-reported.
- Nothing about Autopilot Index's own sale, exit or Dealroom (the validator always rejects Dealroom, and rejects sale/exit wording when the entry is about us). Third-party company sales and reported acquisition talks are allowed.
- Only add `company` for slugs that exist in `lib/data.ts`; only add `layer` where the entity is a stack tool.

## Checks

The page and API import `assertValidLogEntries`, so `next build` fails on a bad entry. You can
check earlier with `npm run test:pulse` (includes `scripts/tests/log.test.mjs`).
