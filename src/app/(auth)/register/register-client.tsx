'use client'

import { useState } from 'react'
import { useAction } from 'next-safe-action/hooks'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

import { register } from './actions'

export default function RegisterClient() {
  const router = useRouter()
  const supabase = createClient()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const { execute, result } = useAction(register, {
    onExecute: () => setIsLoading(true),
    onSettled: () => setIsLoading(false),
    onSuccess: async ({ data }) => {
      if (data?.success) {
        // Sign in with Supabase after successful registration
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (signInError) {
          console.error('Sign in error after registration:', signInError)
          // Registration succeeded but auto-login failed - redirect to login
          router.push('/login')
        } else {
          router.push('/settings')
        }

        router.refresh()
      }
    },
  })

  const error = result.serverError || result.validationErrors

  return (
    <div className="w-full max-w-lg rounded-lg bg-white p-10 shadow-lg">
      <header className="mb-8 text-center">
        <h1 className="text-2xl font-semibold text-zinc-900">Create the first administrator</h1>
        <p className="mt-2 text-sm text-zinc-500">
          This account will have full access and can invite your team later.
        </p>
      </header>

      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          execute({ name, username, email, password, passwordConfirm })
        }}
      >
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium text-zinc-700">
            Full name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            disabled={isLoading}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-zinc-900"
            placeholder="Pat Smith"
          />
          {result.validationErrors?.name && (
            <p className="mt-1 text-xs text-red-600">{result.validationErrors.name._errors?.[0]}</p>
          )}
        </div>

        <div>
          <label htmlFor="username" className="mb-1 block text-sm font-medium text-zinc-700">
            Username
          </label>
          <input
            id="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            disabled={isLoading}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-zinc-900"
            placeholder="admin"
          />
          {result.validationErrors?.username && (
            <p className="mt-1 text-xs text-red-600">{result.validationErrors.username._errors?.[0]}</p>
          )}
        </div>

        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-zinc-700">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={isLoading}
            className="w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-zinc-900"
            placeholder="admin@example.com"
          />
          {result.validationErrors?.email && (
            <p className="mt-1 text-xs text-red-600">{result.validationErrors.email._errors?.[0]}</p>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-zinc-700">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={isLoading}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-zinc-900"
              placeholder="Minimum 8 characters"
            />
            {result.validationErrors?.password && (
              <p className="mt-1 text-xs text-red-600">{result.validationErrors.password._errors?.[0]}</p>
            )}
          </div>
          <div>
            <label htmlFor="passwordConfirm" className="mb-1 block text-sm font-medium text-zinc-700">
              Confirm password
            </label>
            <input
              id="passwordConfirm"
              type="password"
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(event) => setPasswordConfirm(event.target.value)}
              required
              disabled={isLoading}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 focus:border-transparent focus:ring-2 focus:ring-zinc-900"
              placeholder="Repeat password"
            />
            {result.validationErrors?.passwordConfirm && (
              <p className="mt-1 text-xs text-red-600">
                {result.validationErrors.passwordConfirm._errors?.[0]}
              </p>
            )}
          </div>
        </div>

        {error && typeof error === 'string' && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-md bg-zinc-900 py-3 font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? 'Creating account…' : 'Create administrator'}
        </button>
      </form>
    </div>
  )
}

