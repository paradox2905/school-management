import { NextRequest, NextResponse } from 'next/server'
import { verifyJWT } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { UserRole } from '@prisma/client'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')
    const category = searchParams.get('category')

    const where: any = {}
    
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        { isbn: { contains: search, mode: 'insensitive' } }
      ]
    }
    
    if (category) {
      where.category = category
    }

    const books = await prisma.libraryBook.findMany({
      where,
      orderBy: { title: 'asc' }
    })

    return NextResponse.json(books)
  } catch (error) {
    console.error('Error fetching books:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get('auth-token')?.value
    
    if (!token) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }
    
    const user = verifyJWT(token)
    if (!user || ![UserRole.ADMIN, UserRole.STAFF].includes(user.role as UserRole)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { title, author, isbn, category, totalCopies } = await req.json()

    if (!title || !author || !isbn || !category || !totalCopies) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Check if ISBN already exists
    const existingBook = await prisma.libraryBook.findUnique({
      where: { isbn }
    })

    if (existingBook) {
      return NextResponse.json({ error: 'Book with this ISBN already exists' }, { status: 400 })
    }

    const book = await prisma.libraryBook.create({
      data: {
        title,
        author,
        isbn,
        category,
        totalCopies: parseInt(totalCopies),
        available: parseInt(totalCopies)
      }
    })

    return NextResponse.json(book)
  } catch (error) {
    console.error('Error creating book:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}