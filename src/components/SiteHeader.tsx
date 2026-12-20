"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

type SiteHeaderProps = {
  active?: "home" | "analyze" | "history" | "shared";
};

export default function SiteHeader({ active = "home" }: SiteHeaderProps) {
  const handleHomeClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    if (typeof window !== "undefined" && window.location.pathname === "/") {
      e.preventDefault();
      if (window.location.hash) {
        window.history.replaceState(null, "", "/");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const linkClass = (isActive: boolean) =>
    `text-sm transition ${
      isActive
        ? "font-medium text-[var(--foreground)]"
        : "text-[var(--muted)] hover:text-[var(--foreground)]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-6">
        <Link
          href="/"
          onClick={handleHomeClick}
          className="flex items-baseline gap-2.5"
        >
          <span className="flex items-center gap-2 font-semibold tracking-tight text-[var(--foreground)]">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--accent)]"
              aria-hidden="true"
            />
            TokenTally
          </span>
          <span className="hidden text-xs text-[var(--muted)] sm:inline">
            by Meterline
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="flex items-center gap-5 sm:gap-6"
        >
          <Link href="/analyze" className={linkClass(active === "analyze")}>
            Calculator
          </Link>
          <Link
            href="/#faq"
            className="hidden text-sm text-[var(--muted)] transition hover:text-[var(--foreground)] sm:inline"
          >
            FAQ
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
