import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AURUM_CHAIN_ID } from "@/lib/contracts";

const navigation = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Faucet", to: "/faucet" },
  { label: "Standards", to: "/standards" },
  { label: "Explorer", to: "/explorer" },
] as const;

export function SiteLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 font-display text-lg font-bold">
            <span className="size-7 rounded-lg bg-gradient-brand" />
            Aurum Stake
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "text-sm text-foreground" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              asChild
              size="sm"
              className="hidden bg-gradient-brand text-primary-foreground md:inline-flex"
            >
              <Link to="/dashboard">Launch app</Link>
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="md:hidden"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-border bg-background px-6 py-3 md:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-1">
              {navigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                  activeProps={{
                    className: "rounded-md bg-muted px-3 py-2 text-sm text-foreground",
                  }}
                >
                  {item.label}
                </Link>
              ))}
              <Button asChild size="sm" className="mt-2 bg-gradient-brand text-primary-foreground">
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                  Launch app
                </Link>
              </Button>
            </div>
          </nav>
        )}
      </header>

      <main>{children}</main>

      <footer className="mt-12 border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <span>
            © 2026{" "}
            <a
              href="https://github.com/SuryaSan24x7"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground"
            >
              SuryaSan24x7
            </a>
            . All rights reserved. Hoodi testnet — test tokens only.
          </span>
          <span className="font-mono">Hoodi · Chain {AURUM_CHAIN_ID}</span>
        </div>
      </footer>
    </div>
  );
}
