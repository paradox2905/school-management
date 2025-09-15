import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT, hashPassword } from '@/lib/auth'
import { UserRole, UserStatus, StaffDesignation } from '@prisma/client'
import { z } from 'zod'

const updateUserSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  email: z.string().email('Invalid email address').optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  status: z.nativeEnum(UserStatus).optional(),
  studentData: z.object({
    class: z.string().optional(),
    section: z.string().optional(),
    rollNo: z.string().optional(),
    guardianName: z.string().optional(),
    contact: z.string().optional(),
    address: z.string().optional(),
    dateOfBirth: z.string().optional(),
  }).optional(),
  teacherData: z.object({
    subject: z.string().optional(),
    classAssigned: z.string().optional(),
    contact: z.string().optional(),
    qualification: z.string().optional(),
    experience: z.number().optional(),
  }).optional(),
  staffData: z.object({
    designation: z.nativeEnum(StaffDesignation).optional(),
    department: z.string().optional(),
    contact: z.string().optional(),
    salary: z.number().optional(),
  }).optional(),
})

// GET - Get single user by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user || user.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        student: true,
        teacher: true,
        staff: true,
      },
      omit: {
        password: true,
      },
    })

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ user: targetUser })

  } catch (error) {
    console.error('Get user error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update user
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const adminUser = verifyJWT(token)
    if (!adminUser || adminUser.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const result = updateUserSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({
        error: 'Invalid input',
        details: result.error.issues,
      }, { status: 400 })
    }

    const { name, email, password, status, studentData, teacherData, staffData } = result.data

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: { student: true, teacher: true, staff: true },
    })

    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if email is being changed and already exists
    if (email && email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({ where: { email } })
      if (emailExists) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
      }
    }

    // Prepare update data
    const updateData: any = {}
    if (name) updateData.name = name
    if (email) updateData.email = email
    if (status) updateData.status = status
    if (password) updateData.password = await hashPassword(password)

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: params.id },
      data: updateData,
      include: {
        student: true,
        teacher: true,
        staff: true,
      },
      omit: {
        password: true,
      },
    })

    // Update role-specific data
    if (studentData && existingUser.student) {
      await prisma.student.update({
        where: { userId: params.id },
        data: {
          ...studentData,
          dateOfBirth: studentData.dateOfBirth ? new Date(studentData.dateOfBirth) : undefined,
        },
      })
    }

    if (teacherData && existingUser.teacher) {
      await prisma.teacher.update({
        where: { userId: params.id },
        data: teacherData,
      })
    }

    if (staffData && existingUser.staff) {
      await prisma.staff.update({
        where: { userId: params.id },
        data: staffData,
      })
    }

    // Get updated user with latest data
    const finalUser = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        student: true,
        teacher: true,
        staff: true,
      },
      omit: {
        password: true,
      },
    })

    // Log user update
    await prisma.systemLog.create({
      data: {
        userId: adminUser.userId,
        action: 'USER_UPDATE',
        details: `Admin ${adminUser.email} updated user ${updatedUser.email}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({ user: finalUser })

  } catch (error) {
    console.error('Update user error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete user
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const adminUser = verifyJWT(token)
    if (!adminUser || adminUser.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: params.id },
    })

    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Prevent admin from deleting themselves
    if (params.id === adminUser.userId) {
      return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 })
    }

    // Delete user (cascading deletes will handle related records)
    await prisma.user.delete({
      where: { id: params.id },
    })

    // Log user deletion
    await prisma.systemLog.create({
      data: {
        userId: adminUser.userId,
        action: 'USER_DELETE',
        details: `Admin ${adminUser.email} deleted user ${existingUser.email}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({ message: 'User deleted successfully' })

  } catch (error) {
    console.error('Delete user error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}