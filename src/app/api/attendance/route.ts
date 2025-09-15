import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT } from '@/lib/auth'
import { UserRole, AttendanceStatus } from '@prisma/client'
import { z } from 'zod'

// Mark attendance schema
const markAttendanceSchema = z.object({
  date: z.string(),
  studentAttendance: z.array(z.object({
    studentId: z.string(),
    status: z.nativeEnum(AttendanceStatus),
    remarks: z.string().optional(),
  })),
})

// GET - Get attendance records with filtering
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
    const date = searchParams.get('date')
    const studentId = searchParams.get('studentId')
    const class_ = searchParams.get('class')
    const section = searchParams.get('section')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    // Build where clause based on user role
    const where: any = {}
    
    if (user.role === UserRole.STUDENT) {
      // Students can only see their own attendance
      const student = await prisma.student.findFirst({
        where: { userId: user.userId }
      })
      if (student) {
        where.studentId = student.id
      }
    } else if (user.role === UserRole.TEACHER) {
      // Teachers can see attendance for their classes
      const teacher = await prisma.teacher.findFirst({
        where: { userId: user.userId }
      })
      if (teacher && class_) {
        where.student = {
          class: class_
        }
      }
    }
    
    // Apply additional filters
    if (date) {
      where.date = new Date(date)
    }
    
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      }
    }
    
    if (studentId) {
      where.studentId = studentId
    }
    
    if (class_ && section) {
      where.student = {
        ...where.student,
        class: class_,
        section: section,
      }
    }

    const attendance = await prisma.attendance.findMany({
      where,
      include: {
        student: {
          include: {
            user: {
              select: {
                name: true,
                email: true,
              }
            }
          }
        },
        teacher: {
          include: {
            user: {
              select: {
                name: true,
              }
            }
          }
        }
      },
      orderBy: [
        { date: 'desc' },
        { student: { rollNo: 'asc' } }
      ]
    })

    return NextResponse.json({ attendance })

  } catch (error) {
    console.error('Get attendance error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Mark attendance (Teachers and Admin only)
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
    const result = markAttendanceSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({
        error: 'Invalid input',
        details: result.error.issues,
      }, { status: 400 })
    }

    const { date, studentAttendance } = result.data
    const attendanceDate = new Date(date)

    // Get teacher info if user is a teacher
    let teacherId = null
    if (user.role === UserRole.TEACHER) {
      const teacher = await prisma.teacher.findFirst({
        where: { userId: user.userId }
      })
      if (teacher) {
        teacherId = teacher.id
      }
    }

    // Process each student's attendance
    const attendanceRecords = []
    
    for (const studentAttendanceRecord of studentAttendance) {
      // Check if attendance already exists for this date
      const existingAttendance = await prisma.attendance.findUnique({
        where: {
          studentId_date: {
            studentId: studentAttendanceRecord.studentId,
            date: attendanceDate,
          }
        }
      })

      if (existingAttendance) {
        // Update existing attendance
        const updated = await prisma.attendance.update({
          where: {
            studentId_date: {
              studentId: studentAttendanceRecord.studentId,
              date: attendanceDate,
            }
          },
          data: {
            status: studentAttendanceRecord.status,
            remarks: studentAttendanceRecord.remarks,
            markedBy: teacherId,
          }
        })
        attendanceRecords.push(updated)
      } else {
        // Create new attendance record
        const created = await prisma.attendance.create({
          data: {
            studentId: studentAttendanceRecord.studentId,
            date: attendanceDate,
            status: studentAttendanceRecord.status,
            remarks: studentAttendanceRecord.remarks,
            markedBy: teacherId,
          }
        })
        attendanceRecords.push(created)
      }
    }

    // Log attendance marking
    await prisma.systemLog.create({
      data: {
        userId: user.userId,
        action: 'MARK_ATTENDANCE',
        details: `${user.role} ${user.email} marked attendance for ${studentAttendance.length} students on ${date}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({
      message: 'Attendance marked successfully',
      records: attendanceRecords,
    })

  } catch (error) {
    console.error('Mark attendance error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}