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
  variant: 'default' | 'secondary' | 'destructive' | 'outline'
  urgency: 'high' | 'medium' | 'low'
} {
  const date = new Date(expiresAt)
  const now = new Date()
  const diffMs = date.getTime() - now.getTime()
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (days < 0) {
    return { text: 'Expired', variant: 'destructive', urgency: 'high' }
  }
  if (days === 0) {
    return { text: 'Expires today', variant: 'destructive', urgency: 'high' }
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
