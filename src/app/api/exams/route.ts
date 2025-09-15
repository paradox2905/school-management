import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT } from '@/lib/auth'
import { UserRole } from '@prisma/client'
import { z } from 'zod'

// Create exam schema
const createExamSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  subject: z.string().min(1, 'Subject is required'),
  class: z.string().min(1, 'Class is required'),
  section: z.string().optional(),
  date: z.string(),
  maxMarks: z.number().min(1, 'Max marks must be greater than 0'),
  duration: z.number().min(1, 'Duration must be greater than 0'),
})

// GET - Get exams with filtering
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const class_ = searchParams.get('class')
    const subject = searchParams.get('subject')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build where clause based on user role
    const where: any = {}
    
    if (user.role === UserRole.TEACHER) {
      // Teachers can only see their own exams
      const teacher = await prisma.teacher.findFirst({
        where: { userId: user.userId }
      })
      if (teacher) {
        where.teacherId = teacher.id
      }
    } else if (user.role === UserRole.STUDENT) {
      // Students can see exams for their class
      const student = await prisma.student.findFirst({
        where: { userId: user.userId }
      })
      if (student) {
        where.class = student.class
        where.OR = [
          { section: student.section },
          { section: null },
        ]
      }
    }
    
    // Apply additional filters
    if (class_) where.class = class_
    if (subject) where.subject = subject
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      }
    }

    const exams = await prisma.exam.findMany({
      where,
      include: {
        teacher: {
          include: {
            user: {
              select: {
                name: true,
              }
            }
          }
        },
        results: {
          include: {
            student: {
              include: {
                user: {
                  select: {
                    name: true,
                  }
                }
              }
            }
          }
        },
        _count: {
          select: {
            results: true,
          }
        }
      },
      orderBy: { date: 'desc' }
    })

    return NextResponse.json({ exams })

  } catch (error) {
    console.error('Get exams error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create new exam (Teachers and Admin only)
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user || (user.role !== UserRole.TEACHER && user.role !== UserRole.ADMIN)) {
      return NextResponse.json({ error: 'Teacher or admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const result = createExamSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({
        error: 'Invalid input',
        details: result.error.issues,
      }, { status: 400 })
    }

    const { title, subject, class: examClass, section, date, maxMarks, duration } = result.data

    // Get teacher info
    let teacherId = null
    if (user.role === UserRole.TEACHER) {
      const teacher = await prisma.teacher.findFirst({
        where: { userId: user.userId }
      })
      if (teacher) {
        teacherId = teacher.id
      } else {
        return NextResponse.json({ error: 'Teacher profile not found' }, { status: 400 })
      }
    } else if (user.role === UserRole.ADMIN) {
      // For admin, we might need to specify teacher or use a default
      const teacherEmail = body.teacherEmail
      if (teacherEmail) {
        const teacherUser = await prisma.user.findUnique({
          where: { email: teacherEmail },
          include: { teacher: true },
        })
        if (teacherUser?.teacher) {
          teacherId = teacherUser.teacher.id
        }
      }
    }

    if (!teacherId) {
      return NextResponse.json({ error: 'Teacher ID is required' }, { status: 400 })
    }

    const exam = await prisma.exam.create({
      data: {
        title,
        subject,
        class: examClass,
        section,
        date: new Date(date),
        maxMarks,
        duration,
        teacherId,
      },
      include: {
        teacher: {
          include: {
            user: {
              select: {
                name: true,
              }
            }
          }
        }
      }
    })

    // Log exam creation
    await prisma.systemLog.create({
      data: {
        userId: user.userId,
        action: 'EXAM_CREATE',
        details: `${user.role} ${user.email} created exam "${title}" for class ${examClass}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({ exam }, { status: 201 })

  } catch (error) {
    console.error('Create exam error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}