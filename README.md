# School Management System

A comprehensive web-based School Management System built with Next.js 15, TypeScript, and Prisma ORM.

## Features

### 🔐 Authentication & Authorization
- JWT-based authentication with HTTP-only cookies
- Role-based access control (Admin, Teacher, Student, Staff)
- Admin impersonation functionality
- Secure session management

### 👨‍💼 Admin Features
- Complete user management (CRUD operations)
- System logs and monitoring
- Database backup and restore
- User impersonation
- System-wide announcements

### 👨‍🏫 Teacher Features
- Mark student attendance
- Create and manage exams
- Record student results
- View class timetables
- Library book management
- Send messages to students

### 👨‍🎓 Student Features
- View attendance records
- Check exam results and grades
- View fee status and payment history
- Access class timetables
- Browse and request library books
- Receive messages and announcements

### 👨‍💼 Staff Features
- Library management (for librarians)
- Fee collection and management (for accountants)
- Administrative tasks based on designation

### 📚 Core Modules
- **User Management**: Complete CRUD for all user types
- **Attendance System**: Daily attendance tracking
- **Exam & Results**: Exam creation and result management
- **Fee Management**: Fee collection and payment tracking
- **Timetable**: Class schedule management
- **Library**: Book catalog and issue/return system
- **Communication**: Messages and announcements

## Technology Stack

- **Frontend**: Next.js 15, React, TypeScript
- **Styling**: Tailwind CSS, Lucide React Icons
- **Backend**: Next.js API Routes
- **Database**: SQLite with Prisma ORM
- **Authentication**: JWT with HTTP-only cookies
- **Validation**: Zod schema validation
- **Password Hashing**: bcryptjs

## Getting Started

### Prerequisites
- Node.js 18+ installed
- npm or yarn package manager

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd school-management-system
```

2. **Install dependencies:**
```bash
npm install
```

3. **Set up environment variables:**
Create a `.env` file in the root directory:
```env
# Database
DATABASE_URL="file:./dev.db"

# JWT
JWT_SECRET="your-jwt-secret-here-change-in-production"

# Admin credentials (for initial setup)
ADMIN_EMAIL="admin@school.com"
ADMIN_PASSWORD="admin123"
```

4. **Set up the database:**
```bash
npx prisma db push
```

5. **Seed the database with test data:**
```bash
npx tsx prisma/seed.ts
```

6. **Start the development server:**
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Test Credentials

After seeding the database, you can use these credentials to test the application:

- **Admin**: `admin@school.com` / `admin123`
- **Teacher**: `teacher@school.com` / `teacher123`
- **Student**: `student@school.com` / `student123`
- **Staff**: `librarian@school.com` / `staff123`

## Database Schema

The system includes the following main entities:

- **Users**: Base user information with role-based access
- **Students**: Student-specific data (class, section, roll number)
- **Teachers**: Teacher information (subject, qualifications)
- **Staff**: Staff details (designation, department)
- **Attendance**: Daily attendance records
- **Exams**: Exam information and scheduling
- **Results**: Student exam results and grades
- **Fees**: Fee management and payment tracking
- **Library**: Book catalog and issue management
- **Messages**: Internal communication system
- **Timetable**: Class scheduling system

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/profile` - Get user profile

### Admin
- `GET /api/admin/users` - Get all users
- `POST /api/admin/users` - Create new user
- `PUT /api/admin/users/[id]` - Update user
- `DELETE /api/admin/users/[id]` - Delete user
- `POST /api/admin/impersonate` - Start impersonation
- `POST /api/admin/logs` - Get system logs
- `POST /api/admin/backup` - Database backup/restore

### Attendance
- `GET /api/attendance` - Get attendance records
- `POST /api/attendance` - Mark attendance

### Exams & Results
- `GET /api/exams` - Get exams
- `POST /api/exams` - Create exam
- `GET /api/results` - Get results
- `POST /api/results` - Submit results

### Fees
- `GET /api/fees` - Get fee records
- `POST /api/fees` - Create fee record
- `PUT /api/fees/[id]` - Update fee payment

### Library
- `GET /api/library/books` - Get books
- `POST /api/library/books` - Add book
- `GET /api/library/issues` - Get book issues
- `POST /api/library/issues` - Issue book

### Messages
- `GET /api/messages` - Get messages
- `POST /api/messages` - Send message

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npx prisma studio` - Open database browser
- `npx prisma db push` - Push schema changes

## Project Structure

```
src/
├── app/                 # Next.js app directory
│   ├── admin/          # Admin dashboard pages
│   ├── teacher/        # Teacher portal pages
│   ├── student/        # Student portal pages
│   ├── staff/          # Staff portal pages
│   ├── api/            # API routes
│   └── login/          # Login page
├── contexts/           # React contexts
├── lib/                # Utility functions
└── middleware.ts       # Next.js middleware

prisma/
├── schema.prisma       # Database schema
└── seed.ts            # Database seeding script
```

## Security Features

- JWT authentication with HTTP-only cookies
- Password hashing with bcrypt
- Role-based access control
- Input validation with Zod
- SQL injection prevention with Prisma
- XSS protection
- CSRF protection

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support and questions, please open an issue in the GitHub repository.
