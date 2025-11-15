'use client'

import { useState } from 'react'
import { Button } from '@/components/button'
import { createBrowserClient } from '@supabase/ssr'
import { Github, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

type Provider = 'github' | 'azure'

interface OAuthButtonsProps {
  variant?: 'default' | 'invitation'
}

export function OAuthButtons({ variant = 'default' }: OAuthButtonsProps) {
  const [isLoading, setIsLoading] = useState<Provider | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  async function signInWithProvider(provider: Provider) {
    setIsLoading(provider)

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          ...(provider === 'azure' && { scopes: 'email openid profile' }),
        },
      })

      if (error) {
        console.error(`OAuth error (${provider}):`, error)
        toast.error('Sign-in failed', {
          description: error.message || 'Could not connect to sign-in provider. Please try again.',
          action: {
            label: 'Retry',
            onClick: () => signInWithProvider(provider),
          },
        })
        setIsLoading(null)
      }
      // On success, browser will redirect to OAuth provider
      // Loading state persists until redirect completes
    } catch (err) {
      console.error(`OAuth exception (${provider}):`, err)
      toast.error('Connection error', {
        description: 'Check your internet connection and try again.',
        action: {
          label: 'Retry',
          onClick: () => signInWithProvider(provider),
        },
      })
      setIsLoading(null)
    }
  }

  async function signInWithGitHub() {
    await signInWithProvider('github')
  }

  async function signInWithMicrosoft() {
    await signInWithProvider('azure')
  }

  const buttonVariant = variant === 'invitation' ? 'default' : 'outline'
  const buttonSize = variant === 'invitation' ? 'lg' : 'default'
  const iconSize = variant === 'invitation' ? 'h-5 w-5' : 'h-4 w-4'

  return (
    <div className="space-y-3">
      <Button
        type="button"
        variant={buttonVariant}
        size={buttonSize}
        className="w-full"
        onClick={signInWithGitHub}
        disabled={isLoading !== null}
        aria-label="Sign in with GitHub"
      >
        {isLoading === 'github' ? (
          <Loader2 className={`mr-2 ${iconSize} animate-spin`} />
        ) : (
          <Github className={`mr-2 ${iconSize}`} />
        )}
        Continue with GitHub
      </Button>

      <Button
        type="button"
        variant={buttonVariant}
        size={buttonSize}
        className="w-full"
        onClick={signInWithMicrosoft}
        disabled={isLoading !== null}
        aria-label="Sign in with Microsoft"
      >
        {isLoading === 'azure' ? (
          <Loader2 className={`mr-2 ${iconSize} animate-spin`} />
        ) : (
          <svg className={`mr-2 ${iconSize}`} viewBox="0 0 23 23">
            <path fill="#f35325" d="M0 0h11v11H0z" />
            <path fill="#81bc06" d="M12 0h11v11H12z" />
            <path fill="#05a6f0" d="M0 12h11v11H0z" />
            <path fill="#ffba08" d="M12 12h11v11H12z" />
          </svg>
        )}
        Continue with Microsoft
      </Button>
    </div>
  )
}
