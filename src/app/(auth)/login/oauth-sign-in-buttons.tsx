/**
 * OAuthSignInButtons - Server Component
 *
 * Renders OAuth authentication provider buttons for GitHub and Microsoft.
 * Uses server actions for OAuth flow initiation.
 */

import { Button } from '@/components/button'
import { Github } from 'lucide-react'
import { signInWithGitHub, signInWithMicrosoft } from './oauth-actions'

interface OAuthSignInButtonsProps {
  variant?: 'default' | 'invitation'
}

export function OAuthSignInButtons({ variant = 'default' }: OAuthSignInButtonsProps) {
  const buttonVariant = variant === 'invitation' ? 'default' : 'outline'
  const buttonSize = variant === 'invitation' ? 'lg' : 'default'
  const iconSize = variant === 'invitation' ? 'h-5 w-5' : 'h-4 w-4'

  return (
    <div className="space-y-3">
      <form action={signInWithGitHub}>
        <Button
          type="submit"
          variant={buttonVariant}
          size={buttonSize}
          className="w-full"
          aria-label="Sign in with GitHub"
        >
          <Github className={`mr-2 ${iconSize}`} />
          Continue with GitHub
        </Button>
      </form>

      <form action={signInWithMicrosoft}>
        <Button
          type="submit"
          variant={buttonVariant}
          size={buttonSize}
          className="w-full"
          aria-label="Sign in with Microsoft"
        >
          <svg className={`mr-2 ${iconSize}`} viewBox="0 0 23 23">
            <path fill="#f35325" d="M0 0h11v11H0z" />
            <path fill="#81bc06" d="M12 0h11v11H12z" />
            <path fill="#05a6f0" d="M0 12h11v11H0z" />
            <path fill="#ffba08" d="M12 12h11v11H12z" />
          </svg>
          Continue with Microsoft
        </Button>
      </form>
    </div>
  )
}