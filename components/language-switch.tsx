"use client";

import Link from "next/link";
import { useEffect } from "react";

type Lang = "fr" | "en";

const STORAGE_KEY = "blog-lang";

const LABELS: Record<Lang, string> = {
  fr: "Lire en français",
  en: "Read in English",
};

// The first language of the browser (or of the system, which browsers report
// the same way) that the blog is written in. A reader who reads neither is
// more likely to read English than French.
function preferredLang(): Lang {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of languages) {
    const base = tag?.toLowerCase().split("-")[0];
    if (base === "fr" || base === "en") return base;
  }
  return "en";
}

// Sends a reader to the other language when their browser asks for it and the
// text exists there. A reader who picks a language with the link keeps it: the
// choice is stored and wins over the browser from then on.
export function LanguageSwitch({ lang, alternateHref }: { lang: Lang; alternateHref?: string }) {
  const other: Lang = lang === "fr" ? "en" : "fr";

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // Storage can be blocked; fall back to the browser language.
    }
    const wanted = stored === "fr" || stored === "en" ? stored : preferredLang();
    if (alternateHref && wanted === other) {
      window.location.replace(alternateHref);
    }
  }, [alternateHref, other]);

  if (!alternateHref) return null;

  return (
    <Link
      href={alternateHref}
      hrefLang={other}
      lang={other}
      onClick={() => {
        try {
          localStorage.setItem(STORAGE_KEY, other);
        } catch {
          // Without storage the link still works, the choice is just not kept.
        }
      }}
      className="text-beige hover:text-dark-blue font-medium transition-colors duration-200"
    >
      {LABELS[other]}
    </Link>
  );
}
