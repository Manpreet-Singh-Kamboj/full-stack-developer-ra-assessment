import { LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Navigate, NavLink, Outlet, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getUser, isLoggedIn, logout } from "@/lib/auth";

export default function AppLayout() {
  const navigate = useNavigate();
  const { setTheme } = useTheme();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  const user = getUser();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <div className="min-h-svh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
          <span className="mr-2 font-semibold sm:mr-4">Task Manager</span>

          <nav className="flex gap-1">
            <Button variant="ghost" size="sm" className="aria-[current=page]:bg-muted" asChild>
              <NavLink to="/" end>
                Dashboard
              </NavLink>
            </Button>
            <Button variant="ghost" size="sm" className="aria-[current=page]:bg-muted" asChild>
              <NavLink to="/tasks">Tasks</NavLink>
            </Button>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground md:inline">{user?.email}</span>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon-sm" aria-label="Change theme">
                  <Sun className="scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
                  <Moon className="absolute scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setTheme("light")}>Light</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setTheme("dark")}>Dark</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setTheme("system")}>System</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}
