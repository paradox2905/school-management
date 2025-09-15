import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT, hashPassword } from '@/lib/auth'
import { UserRole, UserStatus, StaffDesignation } from '@prisma/client'
import { z } from 'zod'

// Create User Schema
const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.nativeEnum(UserRole),
  status: z.nativeEnum(UserStatus).optional(),
  // Student specific fields
  studentData: z.object({
    studentId: z.string(),
    class: z.string(),
    section: z.string(),
    rollNo: z.string(),
    guardianName: z.string(),
    contact: z.string(),
    address: z.string().optional(),
    dateOfBirth: z.string().optional(),
  }).optional(),
  // Teacher specific fields
  teacherData: z.object({
    teacherId: z.string(),
    subject: z.string(),
    classAssigned: z.string(),
    contact: z.string(),
    qualification: z.string().optional(),
    experience: z.number().optional(),
  }).optional(),
  // Staff specific fields
  staffData: z.object({
    staffId: z.string(),
    designation: z.nativeEnum(StaffDesignation),
    department: z.string(),
    contact: z.string(),
    salary: z.number().optional(),
  }).optional(),
})

// Update User Schema
const updateUserSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  email: z.string().email('Invalid email address').optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  status: z.nativeEnum(UserStatus).optional(),
  // Role-specific data updates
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

// GET - List all users with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user || user.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const role = searchParams.get('role') as UserRole
    const status = searchParams.get('status') as UserStatus
    const search = searchParams.get('search')

    const skip = (page - 1) * limit
    
    // Build where clause
    const where: any = {}
    if (role) where.role = role
    if (status) where.status = status
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          student: true,
          teacher: true,
          staff: true,
        },
        omit: {
          password: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ])

    return NextResponse.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })

  } catch (error) {
    console.error('Get users error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create new user
export async function POST(request: NextRequest) {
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
    const result = createUserSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({
        error: 'Invalid input',
        details: result.error.issues,
      }, { status: 400 })
    }

    const { name, email, password, role, status, studentData, teacherData, staffData } = result.data

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({ where: { email } })
    if (existingUser) {
      return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Create user with role-specific data
    const userData: any = {
      name,
      email,
      password: hashedPassword,
      role,
      status: status || UserStatus.ACTIVE,
    }

    // Add role-specific data
    if (role === UserRole.STUDENT && studentData) {
      userData.student = {
        create: {
          ...studentData,
          dateOfBirth: studentData.dateOfBirth ? new Date(studentData.dateOfBirth) : undefined,
        },
      }
    } else if (role === UserRole.TEACHER && teacherData) {
      userData.teacher = {
        create: teacherData,
      }
    } else if (role === UserRole.STAFF && staffData) {
      userData.staff = {
        create: staffData,
      }
    }

    const newUser = await prisma.user.create({
      data: userData,
      include: {
        student: true,
        teacher: true,
        staff: true,
      },
      omit: {
        password: true,
      },
    })

    // Log user creation
    await prisma.systemLog.create({
      data: {
        userId: adminUser.userId,
        action: 'USER_CREATE',
        details: `Admin ${adminUser.email} created user ${newUser.email} with role ${newUser.role}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({ user: newUser }, { status: 201 })

  } catch (error) {
    console.error('Create user error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}