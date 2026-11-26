"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, PlusIcon, ProfileIcon, ProgressIcon, TargetIcon } from "./icons";
import { useLiveSessionContext } from "./LiveSessionProvider";
import { useLogFood } from "./LogFoodProvider";

const TABS = [
  { href: "/", label: "Today", icon: HomeIcon, match: (p: string) => p === "/" },
  { href: "/insights", label: "Progress", icon: ProgressIcon, match: (p: string) => p.startsWith("/insights") },
  { href: "/onboarding", label: "Goals", icon: TargetIcon, match: (p: string) => p.startsWith("/onboarding") },
  { href: "/settings", label: "Profile", icon: ProfileIcon, match: (p: string) => p.startsWith("/settings") },
] as const;

/**
 * Tab bar: Today · Progress · [+] · Goals · Profile. The raised + in the middle
 * opens the Log food sheet from any page, where the thumb already rests.
 * Pages pad by `--nav-clearance` so nothing sits under the bar.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { state } = useLiveSessionContext();
  const { openLogFood } = useLogFood();

  // The live screen is full-bleed with its own controls; sign-in stands alone.
  if (pathname === "/login" || state.status !== "idle") return null;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface"
      style={{ paddingBottom: "var(--nav-safe)" }}
    >
      <ul className="mx-auto grid w-full max-w-md grid-cols-5 items-start px-1 pt-1.5">
        <NavTab {...TABS[0]} active={TABS[0].match(pathname)} />
        <NavTab {...TABS[1]} active={TABS[1].match(pathname)} />
        <li className="flex justify-center">
          <button
            type="button"
            onClick={() => openLogFood()}
            aria-label="Log food"
            className="press -mt-7 flex size-16 items-center justify-center rounded-full border-4 border-background bg-primary text-on-primary shadow-[0_8px_20px_rgb(15_59_44/0.3)]"
          >
            <PlusIcon width={28} height={28} strokeWidth={2.6} />
          </button>
        </li>
        <NavTab {...TABS[2]} active={TABS[2].match(pathname)} />
        <NavTab {...TABS[3]} active={TABS[3].match(pathname)} />
      </ul>
    </nav>
  );
}

function NavTab({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof HomeIcon;
  active: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 transition ${
          active ? "text-primary" : "text-muted hover:text-foreground"
        }`}
      >
        <Icon width={24} height={24} strokeWidth={active ? 2.3 : 1.9} />
        <span className={`text-[11px] ${active ? "font-bold" : "font-semibold"}`}>{label}</span>
      </Link>
    </li>
  );
}
