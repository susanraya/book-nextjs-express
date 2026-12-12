"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect } from "react";

import "@/index.css";

import { useAuthGuard } from "@/lib/auth-guard";

const LINKS = [
  { href: "/shelves", label: "My shelves" },
  { href: "/shelf-detail", label: "Shelf" },
];

const linkClass = (isActive: boolean) =>
  [
    "block rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");

// `trailingSlash` is on for the static export, so the browser is at `/orders/`
// while the link says `/orders`. Comparing them raw would leave every link
// inactive.
const samePath = (a: string, b: string) =>
  (a.replace(/\/+$/, "") || "/") === (b.replace(/\/+$/, "") || "/");

// Login and the other screens shown before sign-in render on their own, with
// no menu around them.
const STANDALONE = ["/sign-in"];

export default function RootLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const standalone = STANDALONE.some((path) => samePath(pathname, path));
  const { status } = useAuthGuard(pathname);

  useEffect(() => {
    if (!standalone && status === "signed-out") router.push("/sign-in");
  }, [standalone, status, router]);

  return (
    <html lang="en">
      <body>
        <title>{"book nextjs express"}</title>
        {standalone ? (
          children
        ) : status !== "authenticated" ? (
          // AC-008: no protected screen or its data renders while the session is
          // unconfirmed, and none renders once it is known to be signed out (the
          // redirect above is already under way).
          <div className="flex min-h-screen items-center justify-center" />
        ) : (
          <div className="flex min-h-screen">
            <aside
              className="w-56 shrink-0 border-r p-4"
              style={{
                backgroundColor: "var(--brand-surface)",
                borderColor: "var(--brand-border)",
              }}
            >
              <p
                className="mb-4 px-3 text-sm font-semibold"
                style={{ fontFamily: "var(--brand-font-heading)" }}
              >
                {"book nextjs express"}
              </p>
              <nav className="flex flex-col gap-1">
                {LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={linkClass(samePath(pathname, link.href))}
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </aside>
            <main className="flex-1 overflow-auto">{children}</main>
          </div>
        )}
      </body>
    </html>
  );
}
