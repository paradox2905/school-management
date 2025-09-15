import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const originalAdminToken = request.cookies.get('original-admin-token')?.value
    const currentToken = request.cookies.get('auth-token')?.value
    
    if (!originalAdminToken || !currentToken) {
      return NextResponse.json(
        { error: 'No active impersonation session' },
        { status: 400 }
      )
    }
    
    const adminUser = verifyJWT(originalAdminToken)
    const currentUser = verifyJWT(currentToken)
    
    if (!adminUser || !currentUser) {
      return NextResponse.json(
        { error: 'Invalid tokens' },
        { status: 400 }
      )
    }
    
    // Get admin user details
    const admin = await prisma.user.findUnique({
      where: { id: adminUser.userId },
      include: {
        student: true,
        teacher: true,
        staff: true,
      },
    })
    
    if (!admin) {
      return NextResponse.json(
        { error: 'Admin user not found' },
        { status: 404 }
      )
    }
    
    // Log the end of impersonation
    await prisma.systemLog.create({
      data: {
        userId: adminUser.userId,
        action: 'IMPERSONATE_END',
        details: `Admin ${adminUser.email} stopped impersonating ${currentUser.email}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })
    
    // Prepare admin user data
    const userData = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      status: admin.status,
      student: admin.student,
      teacher: admin.teacher,
      staff: admin.staff,
      isImpersonating: false,
    }
    
    // Restore original admin session
    const response = NextResponse.json({
      message: 'Impersonation ended',
      user: userData,
      token: originalAdminToken,
    })
    
    response.cookies.set('auth-token', originalAdminToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24 hours
    })
    
    // Clear the original admin token cookie
    response.cookies.set('original-admin-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // Expire immediately
    })
    
    return response
    
  } catch (error) {
    console.error('Stop impersonation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}