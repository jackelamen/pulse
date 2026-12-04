"use client";

import Link from "next/link";
import type { Route } from "next";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Sun,
  Inbox,
  CalendarDays,
  FolderOpen,
  Menu,
  Repeat,
  Calendar,
  Timer,
  Layers,
  ArchiveRestore,
  BookOpenCheck,
  Archive,
  Hash,
  Search,
  Settings,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUi } from "@/lib/ui/store";

type Icon = React.ComponentType<{ className?: string }>;

// `also` marks routes that belong to a tab without sharing its prefix: an
// opened project lives at /lists/<id>.
const TABS: Array<{ href: Route; label: string; icon: Icon; also?: string[] }> = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/upcoming", label: "Upcoming", icon: CalendarDays },
  { href: "/projects", label: "Projects", icon: FolderOpen, also: ["/lists"] },
];

/*
 * Everything the desktop sidebar reaches that the four tabs don't. Before this
 * sheet existed, Settings, Focus, Calendar, search and the task archives had
 * no entry point on a phone at all. Grouped by how often they're used, with
 * Settings last and set apart.
 */
const MORE_GROUPS: Array<Array<{ href: Route; label: string; icon: Icon }>> = [
  [
    { href: "/habits", label: "Habits", icon: Repeat },
    { href: "/calendar", label: "Calendar", icon: Calendar },
    { href: "/focus", label: "Focus", icon: Timer },
  ],
  [
    { href: "/anytime", label: "Anytime", icon: Layers },
    { href: "/someday", label: "Someday", icon: ArchiveRestore },
    { href: "/logbook", label: "Logbook", icon: BookOpenCheck },
    { href: "/archive", label: "Archive", icon: Archive },
    { href: "/tags", label: "Tags", icon: Hash },
  ],
];

const MORE_ROUTES = [...MORE_GROUPS.flat().map((item) => item.href), "/settings", "/timeline"];

export function MobileTabBar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const setPaletteOpen = useUi((s) => s.setPaletteOpen);
  const sheetRef = useRef<HTMLDivElement>(null);
  const moreActive = MORE_ROUTES.some((href) => path.startsWith(href));

  // Close when the route changes (a link in the sheet was followed).
  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-20 bg-black/25 dark:bg-black/55 md:hidden"
        />
      )}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/95 px-2 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {open && (
          <div
            ref={sheetRef}
            id="mobile-more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="More"
            className="pulse-mobile-scroll absolute inset-x-2 bottom-full mb-2 max-h-[70dvh] overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-overlay"
          >
            {MORE_GROUPS.map((group, i) => (
              <ul key={i} className={cn(i > 0 && "mt-2 border-t border-border pt-2")}>
                {group.map((item) => (
                  <li key={item.href}>
                    <SheetLink item={item} active={path.startsWith(item.href)} />
                  </li>
                ))}
              </ul>
            ))}
            <div className="mt-2 border-t border-border pt-2">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setPaletteOpen(true);
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-[15px] text-foreground hover:bg-muted"
              >
                <Search className="h-5 w-5 text-muted-foreground" />
                Search
              </button>
              <SheetLink
                item={{ href: "/settings", label: "Settings", icon: Settings }}
                active={path.startsWith("/settings")}
              />
            </div>
          </div>
        )}

        <ul className="grid grid-cols-5">
          {TABS.map(({ href, label, icon: TabIcon, also = [] }) => {
            const active = !open && [href, ...also].some((p) => path.startsWith(p));
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(tabClass, active ? tabActive : tabIdle)}
                  aria-current={active ? "page" : undefined}
                >
                  <TabIcon className="h-5 w-5" />
                  <span>{label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-more-sheet"
              className={cn(tabClass, "w-full", open || moreActive ? tabActive : tabIdle)}
            >
              <Menu className="h-5 w-5" />
              <span>More</span>
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}

const tabClass =
  "my-1 flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg py-2 text-[11px] transition-colors";
const tabActive = "bg-primary/10 font-medium text-primary";
const tabIdle = "text-muted-foreground hover:bg-muted/60 hover:text-foreground";

function SheetLink({
  item,
  active,
}: {
  item: { href: Route; label: string; icon: Icon };
  active: boolean;
}) {
  const ItemIcon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] transition-colors",
        active ? "bg-muted font-medium text-foreground" : "text-foreground hover:bg-muted"
      )}
    >
      <ItemIcon className={cn("h-5 w-5", active ? "text-primary" : "text-muted-foreground")} />
      <span className="flex-1">{item.label}</span>
      <ChevronRight className="h-4 w-4 text-muted-foreground/60" />
    </Link>
  );
}
