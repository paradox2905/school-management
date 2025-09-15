'use client'

import { useAuth } from '@/contexts/AuthContext'
import { UserRole } from '@prisma/client'
import Link from 'next/link'
import { 
  Users, 
  UserCheck, 
  GraduationCap, 
  FileText, 
  Calendar, 
  MessageSquare,
  BookOpen,
  User,
  ClipboardList
} from 'lucide-react'

export default function TeacherDashboard() {
  const { user, logout } = useAuth()

  if (!user || user.role !== UserRole.TEACHER) {
    return <div>Access denied</div>
  }

  const teacherModules = [
    { title: 'My Classes', icon: Users, href: '/teacher/classes', description: 'Manage your assigned classes' },
    { title: 'Attendance', icon: UserCheck, href: '/teacher/attendance', description: 'Mark and view attendance' },
    { title: 'Exams & Results', icon: GraduationCap, href: '/teacher/exams', description: 'Create exams and upload results' },
    { title: 'Study Materials', icon: FileText, href: '/teacher/materials', description: 'Upload and manage materials' },
    { title: 'Timetable', icon: Calendar, href: '/teacher/timetable', description: 'View your teaching schedule' },
    { title: 'Messages', icon: MessageSquare, href: '/teacher/messages', description: 'Communicate with students' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <BookOpen className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                Teacher Dashboard
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700">
                Welcome, {user.name}
              </span>
              
              <button
                onClick={logout}
                className="bg-gray-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-gray-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Teacher Info Card */}
        <div className="bg-white rounded-lg shadow mb-8 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <User className="h-5 w-5 mr-2" />
            Teacher Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Teacher ID</p>
              <p className="text-lg text-gray-900">{user.teacher?.teacherId}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Subject</p>
              <p className="text-lg text-gray-900">{user.teacher?.subject}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Assigned Class</p>
              <p className="text-lg text-gray-900">{user.teacher?.classAssigned}</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow mb-8 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <ClipboardList className="h-5 w-5 mr-2" />
            Quick Actions
          </h2>
          <div className="flex gap-4 flex-wrap">
            <Link 
              href="/teacher/attendance/mark" 
              className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              <UserCheck className="h-4 w-4 mr-2" />
              Mark Attendance
            </Link>
            <Link 
              href="/teacher/exams/create" 
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              <GraduationCap className="h-4 w-4 mr-2" />
              Create Exam
            </Link>
            <Link 
              href="/teacher/materials/upload" 
              className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
            >
              <FileText className="h-4 w-4 mr-2" />
              Upload Material
            </Link>
          </div>
        </div>

        {/* Navigation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {teacherModules.map((module, index) => (
            <Link
              key={index}
              href={module.href}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200 border border-gray-200"
            >
              <div className="flex items-center justify-center w-12 h-12 bg-indigo-100 rounded-lg mb-4">
                <module.icon className="h-6 w-6 text-indigo-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {module.title}
              </h3>
              <p className="text-gray-600 text-sm">
                {module.description}
              </p>
            </Link>
          ))}
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-2xl font-semibold text-gray-900">45</p>
                <p className="text-xs text-gray-500">In your classes</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <UserCheck className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Attendance</p>
                <p className="text-2xl font-semibold text-gray-900">88%</p>
                <p className="text-xs text-gray-500">This month</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <GraduationCap className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Results</p>
                <p className="text-2xl font-semibold text-gray-900">3</p>
                <p className="text-xs text-gray-500">Exams to grade</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Materials</p>
                <p className="text-2xl font-semibold text-gray-900">12</p>
                <p className="text-xs text-gray-500">Uploaded</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Calendar className="h-5 w-5 mr-2" />
            Today's Schedule
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div>
                <h3 className="font-medium text-gray-900">Mathematics - 10A</h3>
                <p className="text-gray-600 text-sm">Period 2 (9:30 AM - 10:15 AM)</p>
              </div>
              <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                Next
              </span>
            </div>
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div>
                <h3 className="font-medium text-gray-900">Mathematics - 10B</h3>
                <p className="text-gray-600 text-sm">Period 4 (11:15 AM - 12:00 PM)</p>
              </div>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                Upcoming
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}