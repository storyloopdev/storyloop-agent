import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ============================================================================
// UI CONSTANTS
// ============================================================================

/** Delay before closing dropdown on blur to allow click events to fire */
export const BLUR_DELAY_MS = 200
