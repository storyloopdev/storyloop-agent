/**
 * Shared invitation types and constants
 * Can be imported by both client and server components
 */

// Invitation status constants
export const InvitationStatus = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
} as const

export type InvitationStatus = typeof InvitationStatus[keyof typeof InvitationStatus]

// Helper to check if a status represents a historical (non-active) invitation
export function isHistoricalStatus(status: InvitationStatus): boolean {
  return status !== InvitationStatus.PENDING
}

// Invitation expiry period in milliseconds (7 days)
export const INVITATION_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000
