import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateJWT, verifyJWT } from '@/lib/auth'
import { UserRole } from '@prisma/client'

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      )
    }
    
    const adminUser = verifyJWT(token)
    
    if (!adminUser || adminUser.role !== UserRole.ADMIN) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }
    
    const { userId } = await request.json()
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }
    
    // Get the target user to impersonate
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        student: true,
        teacher: true,
        staff: true,
      },
    })
    
    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }
    
    if (targetUser.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Cannot impersonate inactive user' },
        { status: 400 }
      )
    }
    
    // Generate impersonation token
    const impersonationToken = generateJWT({
      userId: targetUser.id,
      email: targetUser.email,
      role: targetUser.role,
    })
    
    // Log the impersonation
    await prisma.systemLog.create({
      data: {
        userId: adminUser.userId,
        action: 'IMPERSONATE_START',
        details: `Admin ${adminUser.email} started impersonating ${targetUser.email}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })
    
    // Prepare user data (without password)
    const userData = {
      id: targetUser.id,
      email: targetUser.email,
      name: targetUser.name,
      role: targetUser.role,
      status: targetUser.status,
      student: targetUser.student,
      teacher: targetUser.teacher,
      staff: targetUser.staff,
      isImpersonating: true,
      originalAdminId: adminUser.userId,
    }
    
    // Set impersonation cookie
    const response = NextResponse.json({
      message: 'Impersonation started',
      user: userData,
      token: impersonationToken,
    })
    
    response.cookies.set('auth-token', impersonationToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24 hours
    })
    
    // Store original admin token for reverting
    response.cookies.set('original-admin-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 24 * 60 * 60, // 24 hours
    })
    
    return response
    
  } catch (error) {
    console.error('Impersonation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}