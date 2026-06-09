import { type NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Public routes
  const publicRoutes = ['/', '/sign-in', '/sign-up']

  // Protected routes
  const protectedRoutes = ['/dashboard', '/wheels', '/quiz', '/profile', '/leaderboard', '/analytics', '/history']

  // Check if pathname is protected
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route))

  if (isProtectedRoute) {
    // For now, we'll let auth-client handle this on the client side
    // In a production app, you'd verify the session here
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
