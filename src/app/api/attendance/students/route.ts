import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyJWT } from '@/lib/auth'
import { UserRole } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user || (user.role !== UserRole.TEACHER && user.role !== UserRole.ADMIN)) {
      return NextResponse.json({ error: 'Teacher or admin access required' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const class_ = searchParams.get('class')
    const section = searchParams.get('section')

    if (!class_) {
      return NextResponse.json({ error: 'Class is required' }, { status: 400 })
    }

    // Build where clause
    const where: any = {
      class: class_,
      user: {
        status: 'ACTIVE'
      }
    }
    
    if (section) {
      where.section = section
    }

    // For teachers, verify they can access this class
    if (user.role === UserRole.TEACHER) {
      const teacher = await prisma.teacher.findFirst({
        where: { userId: user.userId }
      })
      
      if (teacher && teacher.classAssigned !== class_) {
        return NextResponse.json({ error: 'Access denied for this class' }, { status: 403 })
      }
    }

    const students = await prisma.student.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            status: true,
          }
        }
      },
      orderBy: {
        rollNo: 'asc'
      }
    })

    return NextResponse.json({ students })

  } catch (error) {
    console.error('Get students error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}