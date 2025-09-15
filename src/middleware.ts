import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyJWT } from '@/lib/auth'
import { UserRole } from '@prisma/client'

// Routes that require authentication
const protectedRoutes = [
  '/dashboard',
  '/admin',
  '/teacher',
  '/student',
  '/staff',
  '/api/protected'
]

// Routes that require admin access
const adminRoutes = [
  '/admin',
  '/api/admin'
]

// Routes accessible by specific roles
const roleBasedRoutes: Record<string, UserRole[]> = {
  '/teacher': [UserRole.TEACHER, UserRole.ADMIN],
  '/student': [UserRole.STUDENT, UserRole.ADMIN],
  '/staff': [UserRole.STAFF, UserRole.ADMIN],
  '/api/teacher': [UserRole.TEACHER, UserRole.ADMIN],
  '/api/student': [UserRole.STUDENT, UserRole.ADMIN],
  '/api/staff': [UserRole.STAFF, UserRole.ADMIN],
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Check if route is protected
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  )
  
  if (isProtectedRoute) {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      // Redirect to login if no token
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    
    const user = verifyJWT(token)
    
    if (!user) {
      // Redirect to login if invalid token
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    
    // Check admin routes
    const isAdminRoute = adminRoutes.some(route => 
      pathname.startsWith(route)
    )
    
    if (isAdminRoute && user.role !== UserRole.ADMIN) {
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
    
    // Check role-based routes
    for (const [route, allowedRoles] of Object.entries(roleBasedRoutes)) {
      if (pathname.startsWith(route) && !allowedRoles.includes(user.role)) {
        return NextResponse.redirect(new URL('/unauthorized', request.url))
      }
    }
    
    // Add user info to headers for API routes
    const response = NextResponse.next()
    response.headers.set('x-user-id', user.userId)
    response.headers.set('x-user-email', user.email)
    response.headers.set('x-user-role', user.role)
    
    return response
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/admin/:path*',
    '/teacher/:path*',
    '/student/:path*',
    '/staff/:path*',
    '/api/protected/:path*',
    '/api/admin/:path*',
    '/api/teacher/:path*',
    '/api/student/:path*',
    '/api/staff/:path*',
  ]
}