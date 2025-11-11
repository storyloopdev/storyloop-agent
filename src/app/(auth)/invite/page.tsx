import { redirect } from 'next/navigation'

import { InviteClient } from './invite-client'
import { userRepository } from '@shared/repositories/user.repository'

interface InvitePageProps {
  searchParams: Promise<{ token?: string }>
}

export default async function InvitePage({ searchParams }: InvitePageProps) {
  const params = await searchParams
  const token = params.token

  if (!token) {
    redirect('/login?error=missing-token')
  }

  // Check if token is valid (using same verification token field for invitations)
  const user = await userRepository.findByVerificationToken(token)

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
              <svg
                className="h-6 w-6 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <h1 className="mt-4 text-2xl font-bold text-neutral-900">Invalid Invitation</h1>
            <p className="mt-2 text-neutral-600">
              This invitation link is invalid or has expired. Please contact your administrator for a new invitation.
            </p>
            <a
              href="/login"
              className="mt-6 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Go to Login
            </a>
          </div>
        </div>
      </div>
    )
  }

  // Check if token is expired
  if (user.emailVerificationExpires && new Date() > user.emailVerificationExpires) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100">
              <svg
                className="h-6 w-6 text-yellow-600"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h1 className="mt-4 text-2xl font-bold text-neutral-900">Invitation Expired</h1>
            <p className="mt-2 text-neutral-600">
              This invitation link has expired. Please contact your administrator to send you a new invitation.
            </p>
            <a
              href="/login"
              className="mt-6 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Go to Login
            </a>
          </div>
        </div>
      </div>
    )
  }

  // Check if user has already set a password (account activated)
  if (user.passwordHash) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <svg
                className="h-6 w-6 text-blue-600"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.5"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h1 className="mt-4 text-2xl font-bold text-neutral-900">Account Already Active</h1>
            <p className="mt-2 text-neutral-600">
              Your account has already been activated. You can sign in with your existing password.
            </p>
            <a
              href="/login"
              className="mt-6 inline-block rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Go to Login
            </a>
          </div>
        </div>
      </div>
    )
  }

  // Token is valid, show client component to set password
  return <InviteClient token={token} userName={user.name || user.username} userEmail={user.email} />
}
