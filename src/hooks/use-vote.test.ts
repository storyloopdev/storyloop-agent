/**
 * Tests for useVote hook
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useVote } from './use-vote'
import * as actions from '@/app/(app)/review/actions'

// Mock the actions
vi.mock('@/app/(app)/review/actions', () => ({
  voteYes: vi.fn(),
  voteNo: vi.fn(),
}))

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('useVote', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should initialize with correct default state', () => {
    const { result } = renderHook(() => useVote())

    expect(result.current.isPending).toBe(false)
    expect(result.current.error).toBeNull()
    expect(typeof result.current.vote).toBe('function')
    expect(typeof result.current.clearError).toBe('function')
  })

  it('should handle successful YES vote', async () => {
    const mockNextCandidate = {
      id: 'next-candidate',
      title: 'Next Item',
    }

    vi.mocked(actions.voteYes).mockResolvedValue({
      data: {
        nextCandidate: mockNextCandidate,
        pointsAwarded: 10,
      },
    } as any)

    const onVoteSuccess = vi.fn()
    const { result } = renderHook(() => useVote({ onVoteSuccess }))

    await result.current.vote('candidate-1', 'TITLE', 'YES')

    await waitFor(() => {
      expect(onVoteSuccess).toHaveBeenCalledWith(mockNextCandidate, 10)
    })

    expect(result.current.error).toBeNull()
  })

  it('should handle successful NO vote', async () => {
    vi.mocked(actions.voteNo).mockResolvedValue({
      data: {
        nextCandidate: null,
        pointsAwarded: 5,
      },
    } as any)

    const onVoteSuccess = vi.fn()
    const { result } = renderHook(() => useVote({ onVoteSuccess }))

    await result.current.vote('candidate-1', 'TITLE', 'NO')

    await waitFor(() => {
      expect(onVoteSuccess).toHaveBeenCalledWith(null, 5)
    })
  })

  it('should handle server error', async () => {
    const errorMessage = 'Server error occurred'

    vi.mocked(actions.voteYes).mockResolvedValue({
      serverError: errorMessage,
    } as any)

    const onVoteError = vi.fn()
    const { result } = renderHook(() => useVote({ onVoteError }))

    await result.current.vote('candidate-1', 'TITLE', 'YES')

    await waitFor(() => {
      expect(onVoteError).toHaveBeenCalledWith(errorMessage)
    })

    expect(result.current.error).toBe(errorMessage)
  })

  it('should handle validation error', async () => {
    vi.mocked(actions.voteYes).mockResolvedValue({
      validationErrors: { field: 'Invalid field' },
    } as any)

    const { result } = renderHook(() => useVote())

    await result.current.vote('candidate-1', 'INVALID', 'YES')

    await waitFor(() => {
      expect(result.current.error).toBe('Invalid vote data. Please try again.')
    })
  })

  it('should prevent concurrent votes', async () => {
    vi.mocked(actions.voteYes).mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    )

    const { result } = renderHook(() => useVote())

    // Start first vote
    result.current.vote('candidate-1', 'TITLE', 'YES')

    // Try to vote again immediately
    await result.current.vote('candidate-2', 'TITLE', 'YES')

    // Only first vote should be called
    expect(actions.voteYes).toHaveBeenCalledTimes(1)
  })

  it('should clear error when clearError is called', async () => {
    vi.mocked(actions.voteYes).mockResolvedValue({
      serverError: 'Test error',
    } as any)

    const { result } = renderHook(() => useVote())

    await result.current.vote('candidate-1', 'TITLE', 'YES')

    await waitFor(() => {
      expect(result.current.error).toBe('Test error')
    })

    result.current.clearError()

    expect(result.current.error).toBeNull()
  })
})
