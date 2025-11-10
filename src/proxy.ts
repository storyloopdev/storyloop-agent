import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/config'

/**
 * Proxy for route protection
 *
 * Protects routes based on authentication and role:
 * - (app) routes require authentication
 * - /settings/* routes require ADMIN role
 * - /api/admin/* routes require ADMIN role
 * - Allows public access to (auth) routes
 *
 * Note: Uses manual auth() call instead of wrapper pattern to avoid
 * bundling argon2 in Edge Runtime (middleware only checks sessions, never hashes passwords)
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public access to auth routes
  if (
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/api/auth')
  ) {
    return NextResponse.next()
  }

  // Get session
  const session = await auth()

  // Protect all /api/admin/* routes - require ADMIN role
  if (pathname.startsWith('/api/admin')) {
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })
    }
    return NextResponse.next()
  }

  // Protect all app routes - require authentication
  if (!session?.user) {
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  // Protect /settings/* routes - require ADMIN role
  if (pathname.startsWith('/settings')) {
    if (session.user.role !== 'ADMIN') {
      const reviewUrl = new URL('/review', request.url)
      return NextResponse.redirect(reviewUrl)
    }
  }

  return NextResponse.next()
}

/**
 * Matcher configuration
 * Run middleware on all routes except:
 * - Static files (_next/static, _next/image)
 * - Public files (favicon.ico, etc.)
 * - Image files
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     * - public files (images, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
