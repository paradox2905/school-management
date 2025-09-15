import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT } from '@/lib/auth'
import { UserRole } from '@prisma/client'
import { z } from 'zod'

// Upload results schema
const uploadResultsSchema = z.object({
  examId: z.string(),
  results: z.array(z.object({
    studentId: z.string(),
    marksObtained: z.number().min(0),
    grade: z.string().optional(),
    remarks: z.string().optional(),
  })),
})

// GET - Get results with filtering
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
    const examId = searchParams.get('examId')
    const studentId = searchParams.get('studentId')
    const class_ = searchParams.get('class')
    const subject = searchParams.get('subject')

    // Build where clause based on user role
    const where: any = {}
    
    if (user.role === UserRole.STUDENT) {
      // Students can only see their own results
      const student = await prisma.student.findFirst({
        where: { userId: user.userId }
      })
      if (student) {
        where.studentId = student.id
      }
    } else if (user.role === UserRole.TEACHER) {
      // Teachers can see results for their exams
      const teacher = await prisma.teacher.findFirst({
        where: { userId: user.userId }
      })
      if (teacher) {
        where.exam = {
          teacherId: teacher.id
        }
      }
    }
    
    // Apply additional filters
    if (examId) where.examId = examId
    if (studentId) where.studentId = studentId
    
    if (class_) {
      where.exam = {
        ...where.exam,
        class: class_,
      }
    }
    
    if (subject) {
      where.exam = {
        ...where.exam,
        subject: subject,
      }
    }

    const results = await prisma.result.findMany({
      where,
      include: {
        exam: {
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
        },
        student: {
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
        { exam: { date: 'desc' } },
        { student: { rollNo: 'asc' } }
      ]
    })

    return NextResponse.json({ results })

  } catch (error) {
    console.error('Get results error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Upload results (Teachers and Admin only)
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
    const result = uploadResultsSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({
        error: 'Invalid input',
        details: result.error.issues,
      }, { status: 400 })
    }

    const { examId, results } = result.data

    // Verify exam exists and user has permission
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        teacher: true,
      }
    })

    if (!exam) {
      return NextResponse.json({ error: 'Exam not found' }, { status: 404 })
    }

    // Check if teacher owns this exam
    if (user.role === UserRole.TEACHER) {
      const teacher = await prisma.teacher.findFirst({
        where: { userId: user.userId }
      })
      if (!teacher || exam.teacherId !== teacher.id) {
        return NextResponse.json({ error: 'Access denied for this exam' }, { status: 403 })
      }
    }

    // Calculate grades for each result
    const resultsWithGrades = results.map(r => ({
      ...r,
      grade: calculateGrade(r.marksObtained, exam.maxMarks),
    }))

    // Upload results
    const uploadedResults = []
    
    for (const resultData of resultsWithGrades) {
      // Check if result already exists
      const existingResult = await prisma.result.findUnique({
        where: {
          examId_studentId: {
            examId,
            studentId: resultData.studentId,
          }
        }
      })

      if (existingResult) {
        // Update existing result
        const updated = await prisma.result.update({
          where: {
            examId_studentId: {
              examId,
              studentId: resultData.studentId,
            }
          },
          data: {
            marksObtained: resultData.marksObtained,
            grade: resultData.grade,
            remarks: resultData.remarks,
          }
        })
        uploadedResults.push(updated)
      } else {
        // Create new result
        const created = await prisma.result.create({
          data: {
            examId,
            studentId: resultData.studentId,
            marksObtained: resultData.marksObtained,
            grade: resultData.grade,
            remarks: resultData.remarks,
          }
        })
        uploadedResults.push(created)
      }
    }

    // Log results upload
    await prisma.systemLog.create({
      data: {
        userId: user.userId,
        action: 'RESULTS_UPLOAD',
        details: `${user.role} ${user.email} uploaded results for exam "${exam.title}" (${results.length} students)`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({
      message: 'Results uploaded successfully',
      results: uploadedResults,
    })

  } catch (error) {
    console.error('Upload results error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Helper function to calculate grade
function calculateGrade(marksObtained: number, maxMarks: number): string {
  const percentage = (marksObtained / maxMarks) * 100
  
  if (percentage >= 90) return 'A+'
  if (percentage >= 80) return 'A'
  if (percentage >= 70) return 'B+'
  if (percentage >= 60) return 'B'
  if (percentage >= 50) return 'C+'
  if (percentage >= 40) return 'C'
  if (percentage >= 33) return 'D'
  return 'F'
}