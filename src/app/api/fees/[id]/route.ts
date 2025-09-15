import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT } from '@/lib/auth'
import { UserRole, FeeStatus, StaffDesignation } from '@prisma/client'
import { z } from 'zod'

const updateFeeSchema = z.object({
  status: z.nativeEnum(FeeStatus).optional(),
  paidDate: z.string().optional(),
  description: z.string().optional(),
})

// GET - Get single fee by ID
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
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const fee = await prisma.fee.findUnique({
      where: { id: params.id },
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

    if (!fee) {
      return NextResponse.json({ error: 'Fee not found' }, { status: 404 })
    }

    // Check permissions
    if (user.role === UserRole.STUDENT) {
      const student = await prisma.student.findFirst({
        where: { userId: user.userId }
      })
      if (!student || fee.studentId !== student.id) {
        return NextResponse.json({ error: 'Access denied' }, { status: 403 })
      }
    }

    return NextResponse.json({ fee })

  } catch (error) {
    console.error('Get fee error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update fee (mark as paid, etc.)
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const result = updateFeeSchema.safeParse(body)
    
    if (!result.success) {
      return NextResponse.json({
        error: 'Invalid input',
        details: result.error.issues,
      }, { status: 400 })
    }

    const { status, paidDate, description } = result.data

    // Check if fee exists
    const existingFee = await prisma.fee.findUnique({
      where: { id: params.id },
      include: {
        student: {
          include: {
            user: true,
          }
        }
      }
    })

    if (!existingFee) {
      return NextResponse.json({ error: 'Fee not found' }, { status: 404 })
    }

    // Prepare update data
    const updateData: any = {}
    if (status) updateData.status = status
    if (description !== undefined) updateData.description = description
    
    // Set paid date when marking as paid
    if (status === FeeStatus.PAID && !paidDate) {
      updateData.paidDate = new Date()
    } else if (paidDate) {
      updateData.paidDate = new Date(paidDate)
    }

    const updatedFee = await prisma.fee.update({
      where: { id: params.id },
      data: updateData,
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

    // Log fee update
    await prisma.systemLog.create({
      data: {
        userId: user.userId,
        action: 'FEE_UPDATE',
        details: `${user.role} ${user.email} updated fee for student ${existingFee.student.user.name} - Status: ${status || 'no change'}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({ fee: updatedFee })

  } catch (error) {
    console.error('Update fee error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete fee
export async function DELETE(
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

    // Check if fee exists
    const existingFee = await prisma.fee.findUnique({
      where: { id: params.id },
      include: {
        student: {
          include: {
            user: true,
          }
        }
      }
    })

    if (!existingFee) {
      return NextResponse.json({ error: 'Fee not found' }, { status: 404 })
    }

    // Delete fee
    await prisma.fee.delete({
      where: { id: params.id },
    })

    // Log fee deletion
    await prisma.systemLog.create({
      data: {
        userId: user.userId,
        action: 'FEE_DELETE',
        details: `Admin ${user.email} deleted fee for student ${existingFee.student.user.name}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    })

    return NextResponse.json({ message: 'Fee deleted successfully' })

  } catch (error) {
    console.error('Delete fee error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}