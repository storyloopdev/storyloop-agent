import { cn } from '@/lib/utils'

interface AvatarProps {
  name: string | null
  username: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-20 w-20 text-xl',
}

function getInitials(name: string | null, username: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
  }
  return username.slice(0, 2).toUpperCase()
}

function getColorFromString(str: string): string {
  // Generate a consistent color based on the string
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash)
  }

  // Use predefined muted colors that work well with dark text
  const colors = [
    'bg-blue-100',
    'bg-green-100',
    'bg-purple-100',
    'bg-orange-100',
    'bg-pink-100',
    'bg-cyan-100',
    'bg-amber-100',
    'bg-indigo-100',
  ]

  return colors[Math.abs(hash) % colors.length]
}

export function Avatar({ name, username, size = 'md', className }: AvatarProps) {
  const initials = getInitials(name, username)
  const bgColor = getColorFromString(username)

  return (
    <div
      className={cn(
        'flex items-center justify-center rounded-full font-semibold text-neutral-700',
        sizeClasses[size],
        bgColor,
        className
      )}
    >
      {initials}
    </div>
  )
}
