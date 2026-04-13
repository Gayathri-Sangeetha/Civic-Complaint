import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Map, MapPin, User as UserIcon, LogOut } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-white">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary font-bold text-xl hover:opacity-80 transition-opacity">
            <MapPin className="h-6 w-6" />
            <span>CivicConnect</span>
          </Link>

          <nav className="flex items-center gap-4">
            {user ? (
              <>
                <Link
                  href={user.role === "admin" ? "/admin" : "/dashboard"}
                  className={`text-sm font-medium transition-colors hover:text-primary ${
                    location === "/admin" || location === "/dashboard" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {user.role === "admin" ? "Admin Panel" : "My Dashboard"}
                </Link>
                <Link
                  href="/map"
                  className={`text-sm font-medium transition-colors hover:text-primary ${
                    location === "/map" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <span className="hidden sm:inline">Map View</span>
                  <Map className="h-4 w-4 sm:hidden" />
                </Link>
                <div className="flex items-center gap-2 pl-4 border-l">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground hidden sm:flex">
                    <UserIcon className="h-4 w-4" />
                    <span>{user.name}</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={logout} className="gap-2">
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Logout</span>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
                  Log in
                </Link>
                <Link href="/signup">
                  <Button size="sm" className="rounded-full px-6">Sign up</Button>
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {children}
      </main>
      
      <footer className="border-t py-8 bg-muted/30">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} CivicConnect. Building better cities together.</p>
        </div>
      </footer>
    </div>
  );
}
