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
    { href: "/rooms", label: "Rooms", icon: Users },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-cinema-surface/95 backdrop-blur-sm border-b border-cinema-border">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/library" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-cinema-accent-red rounded-lg flex items-center justify-center group-hover:bg-cinema-accent-red-hover transition-colors">
            <Film className="w-4 h-4 text-white" />
          </div>
          <span className="text-cinema-accent-gold font-bold text-xl tracking-tight">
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
                  ? "bg-cinema-card text-cinema-text-primary"
                  : "text-cinema-text-muted hover:text-cinema-text-primary hover:bg-cinema-card/50"
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </div>

        {/* User area */}
        {username && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <UserAvatar username={username} size="sm" />
              <span className="text-sm text-cinema-text-muted hidden sm:block">
                {username}
              </span>
            </div>
            <button
              onClick={handleSignOut}
              className="p-2 text-cinema-text-dim hover:text-cinema-text-muted transition-colors rounded-lg hover:bg-cinema-card/50"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
