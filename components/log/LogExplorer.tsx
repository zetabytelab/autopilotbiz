"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LOG_TYPES, LOG_TYPE_LABELS, dayLabel, monthHeading, type LogType, type ResolvedLogEntry } from "@/lib/log";

type Props = {
  entries: ResolvedLogEntry[];
  layers: { key: string; label: string }[];
};

const TYPE_STYLE: Record<LogType, string> = {
  launch: "border-lime-400/40 bg-lime-400/10 text-lime-300",
  funding: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  pricing: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  acquisition: "border-fuchsia-400/40 bg-fuchsia-400/10 text-fuchsia-300",
  "index-added": "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  experiment: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  report: "border-zinc-600 bg-zinc-800/60 text-zinc-300",
  milestone: "border-orange-400/40 bg-orange-400/10 text-orange-300",
};

function toggle(set: Set<string>, value: string): Set<string> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function FilterGroup({
  legend,
  options,
  selected,
  onToggle,
  scroll,
}: {
  legend: string;
  options: { value: string; label: string; count: number }[];
  selected: Set<string>;
  onToggle: (value: string) => void;
  scroll?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-mono text-[11px] uppercase tracking-[0.15em] text-zinc-500">{legend}</legend>
      <div className={`space-y-1 ${scroll ? "max-h-56 overflow-y-auto pr-1" : ""}`}>
        {options.map((o) => {
          const disabled = o.count === 0 && !selected.has(o.value);
          return (
            <label
              key={o.value}
              className={`flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-sm hover:bg-zinc-900 ${
                disabled ? "cursor-default opacity-40 hover:bg-transparent" : "text-zinc-300"
              }`}
            >
              <input
                type="checkbox"
                className="h-3.5 w-3.5 shrink-0 accent-lime-400"
                checked={selected.has(o.value)}
                disabled={disabled}
                onChange={() => onToggle(o.value)}
              />
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
              <span className="font-mono text-[11px] text-zinc-500">{o.count}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function LogExplorer({ entries, layers }: Props) {
  const [query, setQuery] = useState("");
  const [typeSel, setTypeSel] = useState<Set<string>>(new Set());
  const [layerSel, setLayerSel] = useState<Set<string>>(new Set());
  const [entitySel, setEntitySel] = useState<Set<string>>(new Set());

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (e: ResolvedLogEntry, skip?: "type" | "layer" | "entity") =>
      (skip === "type" || typeSel.size === 0 || typeSel.has(e.type)) &&
      (skip === "layer" || layerSel.size === 0 || (e.layer !== undefined && layerSel.has(e.layer))) &&
      (skip === "entity" || entitySel.size === 0 || entitySel.has(e.entity)) &&
      (q === "" ||
        `${e.title} ${e.summary} ${e.entity} ${e.typeLabel} ${e.layerLabel ?? ""} ${e.source.name}`.toLowerCase().includes(q));
  }, [query, typeSel, layerSel, entitySel]);

  const visible = useMemo(() => entries.filter((e) => matches(e)), [entries, matches]);

  // Facet counts: how many entries each option would show given the other filters.
  const typeOptions = LOG_TYPES.map((t) => ({
    value: t,
    label: LOG_TYPE_LABELS[t],
    count: entries.filter((e) => e.type === t && matches(e, "type")).length,
  }));
  const layerOptions = layers.map((l) => ({
    value: l.key,
    label: l.label.split(" — ")[0],
    count: entries.filter((e) => e.layer === l.key && matches(e, "layer")).length,
  }));
  const entityOptions = useMemo(() => {
    const names = [...new Set(entries.map((e) => e.entity))].sort((a, b) => a.localeCompare(b));
    return names.map((n) => ({
      value: n,
      label: n,
      count: entries.filter((e) => e.entity === n && matches(e, "entity")).length,
    }));
  }, [entries, matches]);

  const months = useMemo(() => {
    const out: { key: string; items: ResolvedLogEntry[] }[] = [];
    for (const e of visible) {
      const last = out[out.length - 1];
      if (last && last.key === e.monthKey) last.items.push(e);
      else out.push({ key: e.monthKey, items: [e] });
    }
    return out;
  }, [visible]);

  const filtering = query !== "" || typeSel.size + layerSel.size + entitySel.size > 0;
  const clear = () => {
    setQuery("");
    setTypeSel(new Set());
    setLayerSel(new Set());
    setEntitySel(new Set());
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside aria-label="Filters" className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <div>
          <label htmlFor="log-search" className="mb-2 block font-mono text-[11px] uppercase tracking-[0.15em] text-zinc-500">
            Search
          </label>
          <input
            id="log-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Company, tool, keyword…"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-lime-400/60 focus:outline-none"
          />
        </div>
        <FilterGroup legend="Change type" options={typeOptions} selected={typeSel} onToggle={(v) => setTypeSel(toggle(typeSel, v))} />
        <FilterGroup legend="Stack layer" options={layerOptions} selected={layerSel} onToggle={(v) => setLayerSel(toggle(layerSel, v))} />
        <FilterGroup legend="Company / tool" options={entityOptions} selected={entitySel} onToggle={(v) => setEntitySel(toggle(entitySel, v))} scroll />
        {filtering && (
          <button type="button" onClick={clear} className="font-mono text-xs text-lime-400 underline hover:text-lime-300">
            Clear all filters
          </button>
        )}
      </aside>

      <div>
        <p className="mb-6 font-mono text-xs text-zinc-500" aria-live="polite">
          {filtering ? `${visible.length} of ${entries.length} entries` : `${entries.length} entries`}
        </p>

        {months.length === 0 && (
          <p className="rounded-xl border border-dashed border-zinc-800 p-6 text-sm text-zinc-500">
            {entries.length === 0
              ? "No entries yet. Every entry needs a real source, so the Log stays empty until one is added."
              : "No entries match these filters."}
          </p>
        )}

        {months.map((m) => (
          <section key={m.key} aria-labelledby={`month-${m.key}`} className="mb-12">
            <h2 id={`month-${m.key}`} className="mb-4 border-b border-zinc-800 pb-2 text-lg font-bold text-zinc-100">
              {monthHeading(m.key)}
            </h2>
            <ol className="space-y-5">
              {m.items.map((e) => (
                <li key={e.id} id={e.id} className="grid scroll-mt-24 gap-1 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-4">
                  <time dateTime={e.date} className="pt-1 font-mono text-xs text-zinc-500">
                    {dayLabel(e.date)}
                  </time>
                  <article className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <h3 className="text-base font-semibold leading-snug text-zinc-100">{e.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400">{e.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className={`rounded-full border px-2.5 py-0.5 ${TYPE_STYLE[e.type]}`}>{e.typeLabel}</span>
                      <span className="rounded-full border border-zinc-800 px-2.5 py-0.5 text-lime-400">{e.entity}</span>
                      {e.layerLabel && (
                        <span className="rounded-full border border-zinc-800 px-2.5 py-0.5 text-zinc-400">
                          {e.layerLabel.split(" — ")[0]}
                        </span>
                      )}
                      <a
                        href={e.source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-lime-400 underline decoration-lime-400/30 hover:text-lime-300"
                      >
                        Source: {e.source.name} ↗
                      </a>
                      {e.indexPath && (
                        <Link href={e.indexPath} className="text-zinc-400 underline decoration-zinc-700 hover:text-lime-400">
                          View in the index →
                        </Link>
                      )}
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
