import type { Metadata } from "next";
import Link from "next/link";
import LogExplorer from "@/components/log/LogExplorer";
import SubscribeForm from "@/components/SubscribeForm";
import { LOG_ENTRIES } from "@/content/log/entries";
import { LOG_LAYERS, assertValidLogEntries, resolveLogEntries } from "@/lib/log";

const TITLE = "The Autopilot Log — what changed across AI-run companies and their stack";
const DESCRIPTION =
  "A dated, sourced log of what changed across companies run by AI and the stack behind them: launches, funding, pricing and experiments. Every entry links to its source.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/log" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/log", type: "website", images: [{ url: "/og.png", width: 1200, height: 630, alt: "The Autopilot Index" }] },
  twitter: { title: TITLE, description: DESCRIPTION, card: "summary_large_image", images: ["/og.png"] },
};

export default function LogPage() {
  assertValidLogEntries(LOG_ENTRIES); // a bad entry fails the build
  const entries = resolveLogEntries(LOG_ENTRIES);
  const newest = entries[0]?.date;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "The Autopilot Log",
    url: "https://autopilotindex.com/log",
    description: DESCRIPTION,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: entries.length,
      itemListElement: entries.slice(0, 50).map((e, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: e.title,
        url: e.source.url,
      })),
    },
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="py-14">
        <Link href="/" className="font-mono text-xs text-zinc-500 hover:text-lime-400">
          ← Back to the tracker
        </Link>
        <p className="mb-2 mt-8 font-mono text-xs uppercase tracking-[0.2em] text-lime-400">The Autopilot Log</p>
        <h1 className="text-3xl font-black tracking-tight text-zinc-50 sm:text-4xl">What changed across the autopilot economy.</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-400">
          A dated feed of launches, funding rounds, pricing moves and experiments from AI-run companies and the stack behind
          them. Every entry carries a source link; where we have an index page, it links there too.
          {newest ? ` Latest entry: ${newest}.` : ""}
        </p>
      </header>
      <LogExplorer entries={entries} layers={LOG_LAYERS} />
      <section className="mt-12 border-t border-zinc-900 pt-8">
        <h2 className="text-lg font-bold text-zinc-100">Get the weekly edition</h2>
        <p className="mt-1 max-w-xl text-sm text-zinc-400">The Autopilot Pulse rounds up the signals that matter, sourced and free.</p>
        <SubscribeForm placement="log" />
      </section>
      <p className="mt-8 text-sm text-zinc-500">
        Know about a change we missed?{" "}
        <Link href="/contact" className="text-lime-400 underline hover:text-lime-300">
          Tell us
        </Link>{" "}
        — with a source.{" "}
        <a href="/api/v1/log" className="text-zinc-400 underline hover:text-lime-400">
          JSON feed
        </a>
      </p>
    </main>
  );
}
