'use client'

import { Info, AlertTriangle, X } from 'lucide-react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/button'
import { cn } from '@shared/utils'
import { AUTH_ERROR_DISPLAY_DURATION_MS } from '@/lib/constants'

type ErrorConfig = {
  title: string
  description: string
  variant: 'warning' | 'info' | 'error'
  icon: React.ReactNode
  bgColor: string
  borderColor: string
  textColor: string
  iconColor: string
}

const ERROR_CONFIG: Record<string, ErrorConfig> = {
  user_cancelled: {
    title: 'Sign-in cancelled',
    description: 'You cancelled the sign-in process. Please try again when ready.',
    variant: 'info',
    icon: <Info className="h-4 w-4" />,
    bgColor: 'bg-neutral-50',
    borderColor: 'border-neutral-200',
    textColor: 'text-neutral-900',
    iconColor: 'text-neutral-600',
  },
  oauth_error: {
    title: 'Sign-in failed',
    description: 'Could not complete sign-in with this provider. Please try another method or contact support.',
    variant: 'error',
    icon: <AlertTriangle className="h-4 w-4" />,
    bgColor: 'bg-red-50/50',
    borderColor: 'border-red-200',
    textColor: 'text-neutral-900',
    iconColor: 'text-red-700',
  },
  auth_failed: {
    title: 'Authentication failed',
    description: 'An unexpected error occurred. Please try again or contact support if this persists.',
    variant: 'error',
    icon: <AlertTriangle className="h-4 w-4" />,
    bgColor: 'bg-red-50/50',
    borderColor: 'border-red-200',
    textColor: 'text-neutral-900',
    iconColor: 'text-red-700',
  },
  database_error: {
    title: 'Setup error',
    description: 'Could not complete account setup. Please contact your administrator or try again.',
    variant: 'error',
    icon: <AlertTriangle className="h-4 w-4" />,
    bgColor: 'bg-red-50/50',
    borderColor: 'border-red-200',
    textColor: 'text-neutral-900',
    iconColor: 'text-red-700',
  },
  rate_limit: {
    title: 'Too many attempts',
    description: 'Please wait a moment before trying again.',
    variant: 'info',
    icon: <Info className="h-4 w-4" />,
    bgColor: 'bg-neutral-50',
    borderColor: 'border-neutral-200',
    textColor: 'text-neutral-900',
    iconColor: 'text-neutral-600',
  },
  network_error: {
    title: 'Connection error',
    description: 'Could not connect to authentication service. Check your internet connection and try again.',
    variant: 'error',
    icon: <AlertTriangle className="h-4 w-4" />,
    bgColor: 'bg-red-50/50',
    borderColor: 'border-red-200',
    textColor: 'text-neutral-900',
    iconColor: 'text-red-700',
  },
  oauth_config_error: {
    title: 'OAuth configuration error',
    description: 'There is a configuration issue with the OAuth provider. Please contact the administrator or try a different sign-in method.',
    variant: 'error',
    icon: <AlertTriangle className="h-4 w-4" />,
    bgColor: 'bg-red-50/50',
    borderColor: 'border-red-200',
    textColor: 'text-neutral-900',
    iconColor: 'text-red-700',
  },
}

export function AuthErrorDisplay() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [isVisible, setIsVisible] = useState(true)
  const alertRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Get error from query params
    const queryError = searchParams.get('error')
    
    // Check hash fragment for additional error details (from Supabase)
    // Hash is only available client-side
    if (typeof window !== 'undefined' && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1))
      const hashError = hashParams.get('error')
      const hashErrorDescription = hashParams.get('error_description')
      
      // If hash indicates database error, override query error
      if (hashErrorDescription?.toLowerCase().includes('database error') || 
          hashErrorDescription?.toLowerCase().includes('saving') ||
          hashError === 'server_error' || 
          hashError === 'unexpected_failure') {
        setErrorCode('database_error')
      } else if (queryError) {
        setErrorCode(queryError)
      }
    } else if (queryError) {
      setErrorCode(queryError)
    }
  }, [searchParams])

  useEffect(() => {
    // Announce error to screen readers immediately
    if (errorCode && alertRef.current && ERROR_CONFIG[errorCode]) {
      alertRef.current.focus()

      // ARIA live region announcement
      const announcement = document.createElement('div')
      announcement.setAttribute('role', 'status')
      announcement.setAttribute('aria-live', 'assertive')
      announcement.setAttribute('aria-atomic', 'true')
      announcement.textContent = `Sign-in error: ${ERROR_CONFIG[errorCode].description}`
      document.body.appendChild(announcement)

      setTimeout(() => announcement.remove(), AUTH_ERROR_DISPLAY_DURATION_MS)
    }
  }, [errorCode])

  if (!errorCode || !isVisible || !ERROR_CONFIG[errorCode]) {
    return null
  }

  const config = ERROR_CONFIG[errorCode]

  const handleDismiss = () => {
    setIsVisible(false)
    // Clear error param from URL and hash
    const newSearchParams = new URLSearchParams(searchParams.toString())
    newSearchParams.delete('error')
    const newUrl = newSearchParams.toString() ? `?${newSearchParams.toString()}` : window.location.pathname
    router.replace(newUrl)
    // Clear hash if present
    if (typeof window !== 'undefined' && window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + (newSearchParams.toString() ? `?${newSearchParams.toString()}` : ''))
    }
  }

  return (
    <div
      ref={alertRef}
      role="alert"
      aria-label={`${config.title}: ${config.description}`}
      tabIndex={-1}
      className={cn(
        'relative border px-4 py-3 mb-4',
        config.bgColor,
        config.borderColor
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn('shrink-0 mt-0.5', config.iconColor)}>
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className={cn('font-medium mb-1', config.textColor)}>
            {config.title}
          </div>
          <div className={cn('text-sm', config.textColor)}>
            {config.description}
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className={cn(
            'h-6 w-6 p-0 shrink-0 flex items-center justify-center',
            'hover:bg-neutral-100',
            config.textColor,
            'opacity-50 hover:opacity-100 transition-opacity'
          )}
          aria-label="Dismiss error"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
