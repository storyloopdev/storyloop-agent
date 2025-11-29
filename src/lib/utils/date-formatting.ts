/**
 * Format a date as relative time (e.g., "in 3 days", "tomorrow")
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return 'expired'
  if (diffDays === 0) return 'today'
  if (diffDays === 1) return 'tomorrow'
  return `in ${diffDays} days`
}

/**
 * Get expiry message with urgency variant for badge display
 */
export function getExpiryMessage(expiresAt: string): {
  text: string
  variant: 'solid' | 'soft' | 'outline' | 'default' | 'secondary'
  urgency: 'high' | 'medium' | 'low'
} {
  const date = new Date(expiresAt)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (days < 0) {
    return { text: 'Expired', variant: 'solid', urgency: 'high' }
  }
  if (days === 0) {
    return { text: 'Expires today', variant: 'solid', urgency: 'high' }
  }
  if (days === 1) {
    return { text: 'Expires tomorrow', variant: 'outline', urgency: 'medium' }
  }
  if (days <= 3) {
    return { text: `Expires in ${days} days`, variant: 'outline', urgency: 'medium' }
  }
  return { text: `Valid for ${days} more days`, variant: 'secondary', urgency: 'low' }
}

/**
 * Get number of days until a date
 */
export function getDaysUntilExpiry(dateString: string): number {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

/**
 * Format date for full display (e.g., "January 15, 2025 at 3:30 PM")
 */
export function formatFullDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Format a past date as compact relative time for log viewers
 * Examples: "2m", "8h", "3d", "2w"
 * Designed for dense, scannable log displays
 */
export function formatCompactTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()

  // Handle future dates (shouldn't happen for logs)
  if (diffMs < 0) return 'now'

  const seconds = Math.floor(diffMs / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  const weeks = Math.floor(days / 7)

  if (seconds < 60) return 'now'
  if (minutes < 60) return `${minutes}m`
  if (hours < 24) return `${hours}h`
  if (days < 7) return `${days}d`
  if (weeks < 52) return `${weeks}w`

  return `${Math.floor(days / 365)}y`
}
