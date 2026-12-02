"use client";
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { categories, tools, type Category } from "@/lib/catalog";
import { ToolIcon } from "./icons";
export function Catalog({ initial = "All" }: { initial?: Category | "All" }) {
  const [category, setCategory] = useState(initial);
  const [query, setQuery] = useState("");
  const matches = tools.filter(
    (t) =>
      (category === "All" || t.category === category) &&
      (t.title + " " + t.description)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="launcher">
      <label className="search">
        <Search size={18} aria-hidden />
        <input
          type="search"
          aria-label="Search tools"
          placeholder="Search tools"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="filters" aria-label="Tool categories">
        {(["All", ...categories] as const).map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>
      {categories.map((c) => {
        const items = matches.filter((t) => t.category === c);
        return (
          items.length > 0 && (
            <section key={c} className="toolgroup">
              <h2>{c}</h2>
              <div className="launchgrid">
                {items.map((t) => (
                  <Link
                    prefetch={false}
                    key={t.slug}
                    href={"/tools/" + t.slug + "/"}
                    className="launchtool"
                    title={t.description}
                  >
                    <span className={"tile " + c.toLowerCase()}>
                      <ToolIcon slug={t.slug} size={27} />
                    </span>
                    <span>{t.title}</span>
                  </Link>
                ))}
              </div>
            </section>
          )
        );
      })}
      {!matches.length && <p role="status">No matching tools.</p>}
    </section>
  );
}
