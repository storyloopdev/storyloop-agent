/**
 * Test Utilities
 *
 * Helper functions for writing tests
 */

import { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { vi } from 'vitest'

/**
 * Custom render function that wraps components with providers
 */
export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  // Add any global providers here (e.g., ThemeProvider, QueryClientProvider)
  // For now, we'll use the default render
  return render(ui, { ...options })
}

/**
 * Mock Supabase client for testing
 */
export function createMockSupabaseClient() {
  return {
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
    })),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      signInWithPassword: vi.fn(),
      signInWithOAuth: vi.fn(),
      signOut: vi.fn(),
    },
  }
}

/**
 * Mock auth session
 */
export function createMockAuthSession(overrides?: Record<string, unknown>) {
  return {
    user: {
      id: 'test-user-id',
      email: 'test@example.com',
      user_metadata: {
        role: 'USER',
        name: 'Test User',
        username: 'testuser',
      },
    },
    role: 'USER',
    userId: 'test-user-id',
    workspaceId: 'test-workspace-id',
    workspaceRole: 'MEMBER',
    ...overrides,
  }
}

/**
 * Mock workspace
 */
export function createMockWorkspace(overrides?: Record<string, unknown>) {
  return {
    id: 'test-workspace-id',
    name: 'Test Workspace',
    slug: 'test-workspace',
    ado_organization: null,
    ado_project: null,
    ado_team: null,
    ado_pat_token_encrypted: null,
    ado_metadata_fields: null,
    ado_last_sync_at: null,
    ado_last_sync_item_count: null,
    suggestion_endpoint: null,
    suggestion_deployment: null,
    suggestion_api_key_encrypted: null,
    suggestion_rules: null,
    suggestion_updated_at: null,
    suggestion_vote_points: 1,
    approval_threshold: 3,
    suggestion_points: 10,
    first_approval_bonus: 5,
    current_onboarding_step: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: 'test-user-id',
    ...overrides,
  }
}

/**
 * Mock candidate
 */
export function createMockCandidate(overrides?: Record<string, unknown>) {
  return {
    id: 'test-candidate-id',
    slug: 'test-candidate',
    field: 'TITLE',
    title: 'Test Work Item',
    description: 'Test description',
    acceptance_criteria: 'Test acceptance criteria',
    context: {},
    status: 'PENDING',
    kind: 'ADO_WORK_ITEM',
    approval_count: 0,
    approval_reached: false,
    suggestion_score: null,
    suggestion_hash: null,
    suggestion_report: null,
    suggestion_updated_at: null,
    source_candidate_id: null,
    ado_work_item_id: '12345',
    workspace_id: 'test-workspace-id',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

/**
 * Wait for async operations to complete
 */
export function waitForAsync() {
  return new Promise((resolve) => setTimeout(resolve, 0))
}

// Re-export everything from React Testing Library
export * from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'
