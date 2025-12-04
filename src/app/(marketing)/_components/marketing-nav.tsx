import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function MarketingNav() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const isAuthenticated = !!session

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <Link
          href="/"
          className="text-xl font-semibold tracking-tight text-foreground"
        >
          Storyloop
        </Link>

        {/* Nav Links */}
        <div className="hidden items-center gap-8 md:flex">
          <a
            href="#how-it-works"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            How It Works
          </a>
          <a
            href="#features"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Features
          </a>
          <a
            href="#pricing"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Pricing
          </a>
        </div>

        {/* CTA */}
        {isAuthenticated ? (
          <Link
            href="/review"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Go to app
          </Link>
        ) : (
          <Link
            href="/login"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
        )}
      </nav>
    </header>
  )
}
