'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from '@/components/features/ThemeToggle';
import { useAuthState } from "@/hooks/useAuthState";

export function Navbar() {
  const pathname = usePathname();
  const { session, role } = useAuthState();
  const isLoggedIn = Boolean(session);

  if (pathname.startsWith("/login") || pathname.startsWith("/signup") || pathname.startsWith("/share/")) return null;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/55 backdrop-blur-2xl supports-[backdrop-filter]:bg-slate-950/45">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="animated-gradient-text text-lg font-semibold tracking-tight">
          Syncell
        </Link>
        <nav className="flex items-center gap-2">
          <Link href="/pricing">
            <Button variant="ghost" size="sm">
              Pricing
            </Button>
          </Link>
          {isLoggedIn ? (
            <Link href={role === "doctor" ? "/doctor/dashboard" : role === "lab" ? "/lab" : "/dashboard"}>
              <Button size="sm">Dashboard</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

