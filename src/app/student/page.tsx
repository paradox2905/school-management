'use client'

import { useAuth } from '@/contexts/AuthContext'
import { UserRole } from '@prisma/client'
import Link from 'next/link'
import { 
  Calendar, 
  UserCheck, 
  GraduationCap, 
  DollarSign, 
  BookOpen, 
  MessageSquare, 
  FileText,
  Home,
  User
} from 'lucide-react'

export default function StudentDashboard() {
  const { user, logout } = useAuth()

  if (!user || user.role !== UserRole.STUDENT) {
    return <div>Access denied</div>
  }

  const studentModules = [
    { title: 'Timetable', icon: Calendar, href: '/student/timetable', description: 'View your class schedule' },
    { title: 'Attendance', icon: UserCheck, href: '/student/attendance', description: 'Check your attendance record' },
    { title: 'Results', icon: GraduationCap, href: '/student/results', description: 'View exam results and grades' },
    { title: 'Fees', icon: DollarSign, href: '/student/fees', description: 'Check fee status and payments' },
    { title: 'Study Materials', icon: FileText, href: '/student/materials', description: 'Access course materials' },
    { title: 'Library', icon: BookOpen, href: '/student/library', description: 'Browse and manage book issues' },
    { title: 'Messages', icon: MessageSquare, href: '/student/messages', description: 'View messages and announcements' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <GraduationCap className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                Student Dashboard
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
        {/* Student Info Card */}
        <div className="bg-white rounded-lg shadow mb-8 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <User className="h-5 w-5 mr-2" />
            Student Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Student ID</p>
              <p className="text-lg text-gray-900">{user.student?.studentId}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Class</p>
              <p className="text-lg text-gray-900">{user.student?.class} - {user.student?.section}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Roll Number</p>
              <p className="text-lg text-gray-900">{user.student?.rollNo}</p>
            </div>
          </div>
        </div>

        {/* Navigation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {studentModules.map((module, index) => (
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

        {/* Quick Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <UserCheck className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Attendance</p>
                <p className="text-2xl font-semibold text-gray-900">85%</p>
                <p className="text-xs text-gray-500">This month</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <GraduationCap className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Last Grade</p>
                <p className="text-2xl font-semibold text-gray-900">A</p>
                <p className="text-xs text-gray-500">Mathematics</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-red-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Fees</p>
                <p className="text-2xl font-semibold text-gray-900">$0</p>
                <p className="text-xs text-gray-500">All paid</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <BookOpen className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Books Issued</p>
                <p className="text-2xl font-semibold text-gray-900">2</p>
                <p className="text-xs text-gray-500">Return by Dec 30</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Announcements */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <MessageSquare className="h-5 w-5 mr-2" />
            Recent Announcements
          </h2>
          <div className="space-y-4">
            <div className="border-l-4 border-blue-500 pl-4">
              <h3 className="font-medium text-gray-900">Welcome to New Academic Year</h3>
              <p className="text-gray-600 text-sm">We welcome all students and staff to the new academic year 2025-26.</p>
              <p className="text-xs text-gray-500 mt-1">2 hours ago</p>
            </div>
            <div className="border-l-4 border-green-500 pl-4">
              <h3 className="font-medium text-gray-900">Library Hours Update</h3>
              <p className="text-gray-600 text-sm">The library will now be open from 8 AM to 6 PM on weekdays.</p>
              <p className="text-xs text-gray-500 mt-1">1 day ago</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}