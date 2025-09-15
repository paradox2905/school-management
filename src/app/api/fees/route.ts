import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT } from '@/lib/auth'
import { UserRole, FeeType, FeeStatus, StaffDesignation } from '@prisma/client'
import { z } from 'zod'

// Create fee schema
const createFeeSchema = z.object({
  studentId: z.string(),
  feeType: z.nativeEnum(FeeType),
  amount: z.number().min(0, 'Amount must be greater than or equal to 0'),
  dueDate: z.string(),
  description: z.string().optional(),
})

// Update fee schema
const updateFeeSchema = z.object({
  status: z.nativeEnum(FeeStatus).optional(),
  paidDate: z.string().optional(),
  description: z.string().optional(),
})

// GET - Get fees with filtering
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
    const studentId = searchParams.get('studentId')
    const feeType = searchParams.get('feeType') as FeeType
    const status = searchParams.get('status') as FeeStatus
    const class_ = searchParams.get('class')
    const overdue = searchParams.get('overdue') === 'true'

    // Build where clause based on user role
    const where: any = {}
    
    if (user.role === UserRole.STUDENT) {
      // Students can only see their own fees
      const student = await prisma.student.findFirst({
        where: { userId: user.userId }
      })
      if (student) {
        where.studentId = student.id
      }
    } else if (user.role === UserRole.STAFF) {
      // Staff (accountants) can see all fees
      const staff = await prisma.staff.findFirst({
        where: { userId: user.userId }
      })
      if (staff && staff.designation !== StaffDesignation.ACCOUNTANT) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    }
    
    // Apply additional filters
    if (studentId) where.studentId = studentId
    if (feeType) where.feeType = feeType
    if (status) where.status = status
    
    if (class_) {
      where.student = {
        class: class_
      }
    }
    
    if (overdue) {
      where.dueDate = {
        lt: new Date()
      }
      where.status = {
        not: FeeStatus.PAID
      }
    }

    const fees = await prisma.fee.findMany({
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
        }
      },
      orderBy: [
        { dueDate: 'desc' },
        { createdAt: 'desc' }
      ]
    })

    // Calculate summary statistics
    const summary = {
      totalFees: fees.length,
      totalAmount: fees.reduce((sum, fee) => sum + Number(fee.amount), 0),
      paidAmount: fees.filter(fee => fee.status === FeeStatus.PAID).reduce((sum, fee) => sum + Number(fee.amount), 0),
      pendingAmount: fees.filter(fee => fee.status === FeeStatus.PENDING).reduce((sum, fee) => sum + Number(fee.amount), 0),
      overdueAmount: fees.filter(fee => fee.status !== FeeStatus.PAID && new Date(fee.dueDate) < new Date()).reduce((sum, fee) => sum + Number(fee.amount), 0),
      paidCount: fees.filter(fee => fee.status === FeeStatus.PAID).length,
      pendingCount: fees.filter(fee => fee.status === FeeStatus.PENDING).length,
      overdueCount: fees.filter(fee => fee.status !== FeeStatus.PAID && new Date(fee.dueDate) < new Date()).length,
    }

    return NextResponse.json({ fees, summary })

  } catch (error) {
    console.error('Get fees error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create new fee (Admin and Staff only)
export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.STAFF)) {
      return NextResponse.json({ error: 'Admin or staff access required' }, { status: 403 })
    }

    // For staff, check if they are accountant
    if (user.role === UserRole.STAFF) {
      const staff = await prisma.staff.findFirst({
        where: { userId: user.userId }
      })
      if (!staff || staff.designation !== StaffDesignation.ACCOUNTANT) {
        return NextResponse.json({ error: 'Accountant access required' }, { status: 403 })
      }
    }

    const body = await request.json()
    const result = createFeeSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({
        error: 'Invalid input',
        details: result.error.issues,
      }, { status: 400 })
    }

    const { studentId, feeType, amount, dueDate, description } = result.data

    // Verify student exists
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        user: true,
      }
    })

    if (!student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 })
    }

    const fee = await prisma.fee.create({
      data: {
        studentId,
        feeType,
        amount,
        dueDate: new Date(dueDate),
        description,
        status: FeeStatus.PENDING,
      },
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
        }
      }
    })

    // Log fee creation
    await prisma.systemLog.create({
      data: {
        userId: user.userId,
        action: 'FEE_CREATE',
        details: `${user.role} ${user.email} created ${feeType} fee of $${amount} for student ${student.user.name}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({ fee }, { status: 201 })

  } catch (error) {
    console.error('Create fee error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}