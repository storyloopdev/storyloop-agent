/**
 * Custom React Hooks
 *
 * Reusable hooks for common patterns throughout the application.
 */

export { useVote } from './use-vote'
export type { UseVoteOptions, UseVoteReturn, VoteSuccessData } from './use-vote'

export { useKeyboardShortcuts, useReviewKeyboardShortcuts } from './use-keyboard-shortcuts'
export type { KeyboardShortcut } from './use-keyboard-shortcuts'

export { useSuggestionScore } from './use-suggestion-score'
export type { UseSuggestionScoreOptions, UseSuggestionScoreReturn } from './use-suggestion-score'

export { useQualityHints } from './use-quality-hints'
