import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { Play, Home, Library, Upload, Settings, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

const nav = [
  { to: "/", label: "Home", icon: Home },
  { to: "/browse", label: "Browse", icon: Library },
  { to: "/upload", label: "Upload", icon: Upload },
  { to: "/manage", label: "Manage", icon: Settings },
] as const;

export function AppLayout() {
  const loc = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="flex">
        {/* Sidebar (desktop) */}
        <aside className="hidden md:flex w-60 flex-col bg-zinc-950 border-r border-zinc-800 min-h-screen p-4 sticky top-0 z-20">
          {/* Logo */}
          <div className="flex items-center gap-2 px-2 mb-8">
            <div className="bg-red-600 rounded p-1.5">
              <Play className="size-4 text-white fill-white" />
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white">StreamVault</h1>
          </div>

          {/* Nav links */}
          <nav className="flex flex-col gap-1 flex-1">
            {nav.map((n) => {
              const Icon = n.icon;
              const active = loc.pathname === n.to || (n.to !== "/" && loc.pathname.startsWith(n.to));
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-zinc-800 text-white"
                      : "text-zinc-400 hover:bg-zinc-800/60 hover:text-white",
                  )}
                >
                  <Icon className="size-4" />
                  {n.label}
                </Link>
              );
            })}
          </nav>

          {/* User / sign out */}
          <div className="border-t border-zinc-800 pt-3 mt-2 space-y-2">
            {user?.email && (
              <p className="text-xs text-zinc-500 truncate px-2" title={user.email}>
                {user.email}
              </p>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-zinc-400 hover:text-white hover:bg-zinc-800"
              onClick={signOut}
            >
              <LogOut className="size-4 mr-2" /> Sign out
            </Button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 bg-zinc-900 pb-24 md:pb-0">
          {/* Mobile header */}
          <div className="md:hidden flex items-center justify-between px-4 py-3 bg-zinc-950 border-b border-zinc-800 sticky top-0 z-30">
            <div className="flex items-center gap-2">
              <div className="bg-red-600 rounded p-1">
                <Play className="size-3.5 text-white fill-white" />
              </div>
              <h1 className="text-sm font-bold text-white">StreamVault</h1>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-zinc-400 hover:text-white hover:bg-zinc-800"
              onClick={signOut}
            >
              <LogOut className="size-4" />
            </Button>
          </div>

          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-zinc-950 border-t border-zinc-800 z-40">
        <div className="grid grid-cols-4">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = loc.pathname === n.to || (n.to !== "/" && loc.pathname.startsWith(n.to));
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-3 text-[10px] font-medium transition-colors",
                  active ? "text-red-500" : "text-zinc-500",
                )}
              >
                <Icon className="size-5" />
                <span className="leading-none">{n.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
