import NextAuth, { type DefaultSession } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'

import { getWebEnv } from '@shared/env'

// Extend the built-in session types
declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: 'ADMIN' | 'USER'
    } & DefaultSession['user']
  }

  interface User {
    id: string
    email: string
    name?: string | null
    role: 'ADMIN' | 'USER'
  }
}

const { NEXTAUTH_SECRET, NEXTAUTH_URL } = getWebEnv()

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        usernameOrEmail: { label: 'Username or Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.usernameOrEmail || !credentials?.password) {
          return null
        }

        // Dynamic import to avoid bundling argon2 in Edge Runtime (middleware)
        const { authService } = await import('@shared/services/auth.service')

        const user = await authService.authenticateUser(
          credentials.usernameOrEmail as string,
          credentials.password as string
        )

        if (!user) {
          return null
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as 'ADMIN' | 'USER'
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
  },
  secret: NEXTAUTH_SECRET,
  trustHost: Boolean(NEXTAUTH_URL),
})
