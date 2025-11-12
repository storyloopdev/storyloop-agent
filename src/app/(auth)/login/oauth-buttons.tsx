'use client'

import { Button } from '@/components/button'
import { createBrowserClient } from '@supabase/ssr'
import { Github } from 'lucide-react'

export function OAuthButtons() {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  async function signInWithGitHub() {
    await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
  }

  async function signInWithMicrosoft() {
    await supabase.auth.signInWithOAuth({
      provider: 'azure',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: 'email openid profile',
      },
    })
  }

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={signInWithGitHub}
      >
        <Github className="mr-2 h-4 w-4" />
        Continue with GitHub
      </Button>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={signInWithMicrosoft}
      >
        <svg className="mr-2 h-4 w-4" viewBox="0 0 23 23">
          <path fill="#f35325" d="M0 0h11v11H0z" />
          <path fill="#81bc06" d="M12 0h11v11H12z" />
          <path fill="#05a6f0" d="M0 12h11v11H0z" />
          <path fill="#ffba08" d="M12 12h11v11H12z" />
        </svg>
        Continue with Microsoft
      </Button>
    </div>
  )
}
