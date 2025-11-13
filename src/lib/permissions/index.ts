/**
 * Centralized Permission System
 *
 * All role checks MUST go through these helpers.
 * Never use direct role comparisons elsewhere.
 *
 * @example
 * // ✅ Correct
 * import { OrgPermissions } from '@/lib/permissions'
 * if (OrgPermissions.canManageSettings(role)) { ... }
 *
 * // ❌ Incorrect
 * if (role === 'ADMIN' || role === 'OWNER') { ... }
 */

import type { OrganizationRole } from '@/lib/db/queries/organizations'

export type UserRole = 'USER' | 'ADMIN'
export { type OrganizationRole } from '@/lib/db/queries/organizations'

/**
 * Organization-level permissions
 *
 * These control what users can do within a specific organization.
 */
export const OrgPermissions = {
  /**
   * Check if user is an organization admin (ADMIN or OWNER)
   */
  isAdmin(role: OrganizationRole | null | undefined): boolean {
    return role === 'ADMIN' || role === 'OWNER'
  },

  /**
   * Check if user is organization owner
   */
  isOwner(role: OrganizationRole | null | undefined): boolean {
    return role === 'OWNER'
  },

  /**
   * Check if user is organization member (any role)
   */
  isMember(role: OrganizationRole | null | undefined): boolean {
    return role !== null && role !== undefined
  },

  /**
   * Check if user can manage organization settings
   */
  canManageSettings(role: OrganizationRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can manage members
   */
  canManageMembers(role: OrganizationRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can manage invitations
   */
  canManageInvitations(role: OrganizationRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can configure ADO
   */
  canConfigureADO(role: OrganizationRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can trigger manual sync
   */
  canTriggerSync(role: OrganizationRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can view settings page
   */
  canViewSettings(role: OrganizationRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can delete organization
   */
  canDeleteOrganization(role: OrganizationRole | null | undefined): boolean {
    return this.isOwner(role)
  },

  /**
   * Check if user can change another user's role
   */
  canChangeRole(
    actorRole: OrganizationRole | null | undefined,
    targetRole: OrganizationRole | null | undefined
  ): boolean {
    if (!this.isAdmin(actorRole)) return false
    if (targetRole === 'OWNER') return false
    return true
  },

  /**
   * Check if user can remove another user
   */
  canRemoveMember(
    actorRole: OrganizationRole | null | undefined,
    targetRole: OrganizationRole | null | undefined
  ): boolean {
    if (!this.isAdmin(actorRole)) return false
    if (targetRole === 'OWNER') return false
    return true
  },
} as const

/**
 * Platform-level permissions (global admin)
 *
 * These control platform-wide administrative capabilities.
 */
export const PlatformPermissions = {
  /**
   * Check if user is platform admin
   */
  isAdmin(role: UserRole | null | undefined): boolean {
    return role === 'ADMIN'
  },

  /**
   * Check if user can access admin routes
   */
  canAccessAdminRoutes(role: UserRole | null | undefined): boolean {
    return this.isAdmin(role)
  },
} as const

/**
 * Convenience exports for backward compatibility
 *
 * @deprecated Use OrgPermissions.isAdmin() instead
 */
export const isOrgAdmin = OrgPermissions.isAdmin

/**
 * @deprecated Use OrgPermissions.isOwner() instead
 */
export const isOrgOwner = OrgPermissions.isOwner

/**
 * @deprecated Use OrgPermissions.canManageMembers() instead
 */
export const canManageMembers = OrgPermissions.canManageMembers

/**
 * @deprecated Use OrgPermissions.canManageSettings() instead
 */
export const canManageSettings = OrgPermissions.canManageSettings
