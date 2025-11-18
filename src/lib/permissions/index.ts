/**
 * Centralized Permission System
 *
 * All role checks MUST go through these helpers.
 * Never use direct role comparisons elsewhere.
 *
 * @example
 * // ✅ Correct
 * import { WorkspacePermissions } from '@/lib/permissions'
 * if (WorkspacePermissions.canManageSettings(role)) { ... }
 *
 * // ❌ Incorrect
 * if (role === 'ADMIN' || role === 'OWNER') { ... }
 */

import type { WorkspaceRole } from '@/lib/db/queries/workspaces'

export type UserRole = 'USER' | 'ADMIN'
export { type WorkspaceRole } from '@/lib/db/queries/workspaces'

/**
 * Workspace-level permissions
 *
 * These control what users can do within a specific workspace.
 */
export const WorkspacePermissions = {
  /**
   * Check if user is a workspace admin (ADMIN or OWNER)
   */
  isAdmin(role: WorkspaceRole | null | undefined): boolean {
    return role === 'ADMIN' || role === 'OWNER'
  },

  /**
   * Check if user is workspace owner
   */
  isOwner(role: WorkspaceRole | null | undefined): boolean {
    return role === 'OWNER'
  },

  /**
   * Check if user is workspace member (any role)
   */
  isMember(role: WorkspaceRole | null | undefined): boolean {
    return role !== null && role !== undefined
  },

  /**
   * Check if user can manage workspace settings
   */
  canManageSettings(role: WorkspaceRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can manage members
   */
  canManageMembers(role: WorkspaceRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can manage invitations
   */
  canManageInvitations(role: WorkspaceRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can configure ADO
   */
  canConfigureADO(role: WorkspaceRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can trigger manual sync
   */
  canTriggerSync(role: WorkspaceRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can view settings page
   */
  canViewSettings(role: WorkspaceRole | null | undefined): boolean {
    return this.isAdmin(role)
  },

  /**
   * Check if user can delete workspace
   */
  canDeleteWorkspace(role: WorkspaceRole | null | undefined): boolean {
    return this.isOwner(role)
  },

  /**
   * Check if user can change another user's role
   */
  canChangeRole(
    actorRole: WorkspaceRole | null | undefined,
    targetRole: WorkspaceRole | null | undefined
  ): boolean {
    if (!this.isAdmin(actorRole)) return false
    if (targetRole === 'OWNER') return false
    return true
  },

  /**
   * Check if user can remove another user
   */
  canRemoveMember(
    actorRole: WorkspaceRole | null | undefined,
    targetRole: WorkspaceRole | null | undefined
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
