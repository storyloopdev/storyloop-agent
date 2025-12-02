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
 * Format timestamp for log viewers - absolute time
 * Shows HH:mm:ss for today, or MM/DD HH:mm for older logs
 * Designed for scannable log displays like Splunk/Datadog
 */
export function formatLogTimestamp(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const isToday = date.toDateString() === now.toDateString()

  if (isToday) {
    // Today: just show time HH:mm:ss
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
  }

  // Older: show MM/DD HH:mm
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const mins = String(date.getMinutes()).padStart(2, '0')
  return `${month}/${day} ${hours}:${mins}`
}

/**
 * Format timestamp for comment display - relative past time
 * Shows "just now", "5m ago", "2h ago", "3d ago", or "Jan 15" for older
 * Designed for scannable comment lists
 */
export function formatCommentTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`

  // For older comments, show abbreviated date
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}
