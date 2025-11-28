/**
 * RFC 9457 Problem Details for HTTP APIs
 * @see https://www.rfc-editor.org/rfc/rfc9457.html
 */

import { NextResponse } from 'next/server'

export interface ProblemDetails {
  /** Short, human-readable summary of the problem type */
  title: string
  /** HTTP status code */
  status: number
  /** Human-readable explanation specific to this occurrence */
  detail?: string
}

/**
 * Create an RFC 9457 compliant error response
 */
export function problem(
  title: string,
  status: number,
  detail?: string
): NextResponse<ProblemDetails> {
  const body: ProblemDetails = {
    title,
    status,
    ...(detail && { detail }),
  }

  return NextResponse.json(body, {
    status,
    headers: {
      'Content-Type': 'application/problem+json',
    },
  })
}
