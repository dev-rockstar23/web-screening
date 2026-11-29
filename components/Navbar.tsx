"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Film, Library, Users, LogOut } from "lucide-react";
import { UserAvatar } from "./UserAvatar";
import { useUser } from "@/hooks/useUser";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { username } = useUser();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
  };

  const navLinks = [
    { href: "/library", label: "Library", icon: Library },
    { href: "/rooms",   label: "Rooms",   icon: Users  },
  ];

  return (
    <>
      {/* ── Desktop top nav ── */}
      <nav className="hidden md:flex fixed top-0 left-0 right-0 z-50 bg-[#141414]/95 backdrop-blur-sm border-b border-[#2a2a2a]">
        <div className="max-w-7xl mx-auto px-4 h-16 w-full flex items-center justify-between">
          {/* Logo */}
          <Link href="/library" className="flex items-center gap-2 group">
            <div className="w-8 h-8 bg-[#e50914] rounded-lg flex items-center justify-center group-hover:bg-[#f40612] transition-colors">
              <Film className="w-4 h-4 text-white" />
            </div>
            <span className="text-[#f5c518] font-bold text-xl tracking-tight">
              CineSync
            </span>
          </Link>

          {/* Nav links */}
          <div className="flex items-center gap-1">
            {navLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                  pathname.startsWith(href)
                    ? "bg-[#1a1a1a] text-white"
                    : "text-[#9ca3af] hover:text-white hover:bg-[#1a1a1a]/50"
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            ))}
          </div>

          {/* User area */}
          {username && (
            <div className="flex items-center gap-3">
              <UserAvatar username={username} size="sm" />
              <span className="text-sm text-[#9ca3af]">{username}</span>
              <button
                onClick={handleSignOut}
                className="p-2 text-[#6b7280] hover:text-[#9ca3af] transition-colors rounded-lg hover:bg-[#1a1a1a]/50"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </nav>

      {/* ── Mobile top bar ── */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 bg-[#141414]/95 backdrop-blur-sm border-b border-[#2a2a2a] safe-top">
        <div className="h-14 px-4 flex items-center justify-between">
          <Link href="/library" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[#e50914] rounded-lg flex items-center justify-center">
              <Film className="w-4 h-4 text-white" />
            </div>
            <span className="text-[#f5c518] font-bold text-lg tracking-tight">
              CineSync
            </span>
          </Link>

          {username && (
            <div className="flex items-center gap-2">
              <UserAvatar username={username} size="xs" />
              <button
                onClick={handleSignOut}
                className="p-2 text-[#6b7280] active:text-[#9ca3af]"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ── Mobile bottom nav ── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#141414]/95 backdrop-blur-sm border-t border-[#2a2a2a]">
        <div
          className="flex items-stretch"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          {navLinks.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center gap-1 py-3 transition-colors active:bg-[#1a1a1a]",
                  active ? "text-[#e50914]" : "text-[#6b7280]"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
