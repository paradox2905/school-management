import { PrismaClient, UserRole } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@school.com' },
    update: {},
    create: {
      email: 'admin@school.com',
      name: 'System Administrator',
      password: adminPassword,
      role: UserRole.ADMIN,
    },
  })

  // Create sample teacher
  const teacherPassword = await bcrypt.hash('teacher123', 12)
  
  const teacher = await prisma.user.create({
    data: {
      email: 'teacher@school.com',
      name: 'John Smith',
      password: teacherPassword,
      role: UserRole.TEACHER,
      teacher: {
        create: {
          teacherId: 'T001',
          subject: 'Mathematics',
          classAssigned: '10A',
          contact: '+1234567890',
          qualification: 'M.Sc Mathematics',
          experience: 5,
        },
      },
    },
  })

  // Create sample student
  const studentPassword = await bcrypt.hash('student123', 12)
  
  const student = await prisma.user.create({
    data: {
      email: 'student@school.com',
      name: 'Jane Doe',
      password: studentPassword,
      role: UserRole.STUDENT,
      student: {
        create: {
          studentId: 'S001',
          class: '10A',
          section: 'A',
          rollNo: '001',
          guardianName: 'Robert Doe',
          contact: '+1234567891',
          address: '123 Main St, City',
        },
      },
    },
  })

  // Create sample staff
  const staffPassword = await bcrypt.hash('staff123', 12)
  
  const staff = await prisma.user.create({
    data: {
      email: 'librarian@school.com',
      name: 'Mary Johnson',
      password: staffPassword,
      role: UserRole.STAFF,
      staff: {
        create: {
          staffId: 'ST001',
          designation: 'LIBRARIAN',
          department: 'Library',
          contact: '+1234567892',
          salary: 35000,
        },
      },
    },
  })

  // Create sample library books
  await prisma.libraryBook.createMany({
    data: [
      {
        title: 'Introduction to Physics',
        author: 'Dr. Physics',
        isbn: '978-0123456789',
        category: 'Science',
        totalCopies: 10,
        available: 10,
      },
      {
        title: 'Advanced Mathematics',
        author: 'Prof. Math',
        isbn: '978-0123456790',
        category: 'Mathematics',
        totalCopies: 8,
        available: 8,
      },
    ],
  })

  // Create sample announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: 'Welcome to New Academic Year',
        content: 'We welcome all students and staff to the new academic year 2025-26.',
        priority: 'HIGH',
      },
      {
        title: 'Library Hours Update',
        content: 'The library will now be open from 8 AM to 6 PM on weekdays.',
        targetRole: UserRole.STUDENT,
        priority: 'NORMAL',
      },
    ],
  })

  console.log('Seed data created successfully!')
  console.log('Admin:', { email: 'admin@school.com', password: 'admin123' })
  console.log('Teacher:', { email: 'teacher@school.com', password: 'teacher123' })
  console.log('Student:', { email: 'student@school.com', password: 'student123' })
  console.log('Librarian:', { email: 'librarian@school.com', password: 'staff123' })
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })