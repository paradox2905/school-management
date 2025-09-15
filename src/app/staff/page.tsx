'use client'

import { useAuth } from '@/contexts/AuthContext'
import { UserRole, StaffDesignation } from '@prisma/client'
import Link from 'next/link'
import { 
  FileText, 
  BookOpen, 
  DollarSign, 
  MessageSquare, 
  BarChart3,
  User,
  ClipboardList,
  Users
} from 'lucide-react'

export default function StaffDashboard() {
  const { user, logout } = useAuth()

  if (!user || user.role !== UserRole.STAFF) {
    return <div>Access denied</div>
  }

  // Role-based modules based on staff designation
  const getStaffModules = (designation: string) => {
    const baseModules = [
      { title: 'Messages', icon: MessageSquare, href: '/staff/messages', description: 'View messages and notifications' },
      { title: 'Reports', icon: BarChart3, href: '/staff/reports', description: 'Generate and view reports' },
    ]

    switch (designation) {
      case StaffDesignation.CLERK:
        return [
          { title: 'Admissions', icon: Users, href: '/staff/admissions', description: 'Manage student admissions' },
          { title: 'Records', icon: FileText, href: '/staff/records', description: 'Manage student records' },
          ...baseModules,
        ]
      case StaffDesignation.LIBRARIAN:
        return [
          { title: 'Library Management', icon: BookOpen, href: '/staff/library', description: 'Manage books and issues' },
          { title: 'Book Issues', icon: ClipboardList, href: '/staff/library/issues', description: 'Handle book issues and returns' },
          { title: 'Fines', icon: DollarSign, href: '/staff/library/fines', description: 'Manage library fines' },
          ...baseModules,
        ]
      case StaffDesignation.ACCOUNTANT:
        return [
          { title: 'Fee Management', icon: DollarSign, href: '/staff/fees', description: 'Manage student fees' },
          { title: 'Salary Management', icon: DollarSign, href: '/staff/salaries', description: 'Handle staff salaries' },
          { title: 'Financial Reports', icon: BarChart3, href: '/staff/financial-reports', description: 'Generate financial reports' },
          ...baseModules,
        ]
      default:
        return [
          { title: 'Duties', icon: ClipboardList, href: '/staff/duties', description: 'View duty assignments' },
          ...baseModules,
        ]
    }
  }

  const staffModules = getStaffModules(user.staff?.designation)

  const getDesignationTitle = (designation: string) => {
    switch (designation) {
      case StaffDesignation.CLERK:
        return 'Administrative Clerk'
      case StaffDesignation.LIBRARIAN:
        return 'Library Staff'
      case StaffDesignation.ACCOUNTANT:
        return 'Accounts Staff'
      default:
        return 'Staff Member'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <ClipboardList className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                {getDesignationTitle(user.staff?.designation)} Dashboard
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
        {/* Staff Info Card */}
        <div className="bg-white rounded-lg shadow mb-8 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <User className="h-5 w-5 mr-2" />
            Staff Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-gray-600">Staff ID</p>
              <p className="text-lg text-gray-900">{user.staff?.staffId}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Designation</p>
              <p className="text-lg text-gray-900">{user.staff?.designation}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600">Department</p>
              <p className="text-lg text-gray-900">{user.staff?.department}</p>
            </div>
          </div>
        </div>

        {/* Quick Actions based on role */}
        <div className="bg-white rounded-lg shadow mb-8 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <ClipboardList className="h-5 w-5 mr-2" />
            Quick Actions
          </h2>
          <div className="flex gap-4 flex-wrap">
            {user.staff?.designation === StaffDesignation.LIBRARIAN && (
              <>
                <Link 
                  href="/staff/library/issue-book" 
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  <BookOpen className="h-4 w-4 mr-2" />
                  Issue Book
                </Link>
                <Link 
                  href="/staff/library/return-book" 
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <ClipboardList className="h-4 w-4 mr-2" />
                  Return Book
                </Link>
              </>
            )}
            {user.staff?.designation === StaffDesignation.ACCOUNTANT && (
              <>
                <Link 
                  href="/staff/fees/collect" 
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  <DollarSign className="h-4 w-4 mr-2" />
                  Collect Fee
                </Link>
                <Link 
                  href="/staff/reports/financial" 
                  className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
                >
                  <BarChart3 className="h-4 w-4 mr-2" />
                  Generate Report
                </Link>
              </>
            )}
            {user.staff?.designation === StaffDesignation.CLERK && (
              <>
                <Link 
                  href="/staff/admissions/new" 
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  <Users className="h-4 w-4 mr-2" />
                  New Admission
                </Link>
                <Link 
                  href="/staff/records/update" 
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Update Records
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Navigation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {staffModules.map((module, index) => (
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

        {/* Stats based on role */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {user.staff?.designation === StaffDesignation.LIBRARIAN && (
            <>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <BookOpen className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Books</p>
                    <p className="text-2xl font-semibold text-gray-900">1,250</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <ClipboardList className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Issued Today</p>
                    <p className="text-2xl font-semibold text-gray-900">15</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <DollarSign className="h-8 w-8 text-red-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Pending Fines</p>
                    <p className="text-2xl font-semibold text-gray-900">$245</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <BarChart3 className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Overdue Books</p>
                    <p className="text-2xl font-semibold text-gray-900">8</p>
                  </div>
                </div>
              </div>
            </>
          )}
          
          {user.staff?.designation === StaffDesignation.ACCOUNTANT && (
            <>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <DollarSign className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Today's Collection</p>
                    <p className="text-2xl font-semibold text-gray-900">$5,230</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <FileText className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Pending Fees</p>
                    <p className="text-2xl font-semibold text-gray-900">$12,450</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <BarChart3 className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">This Month</p>
                    <p className="text-2xl font-semibold text-gray-900">$85,670</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Defaulters</p>
                    <p className="text-2xl font-semibold text-gray-900">23</p>
                  </div>
                </div>
              </div>
            </>
          )}
          
          {user.staff?.designation === StaffDesignation.CLERK && (
            <>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">New Admissions</p>
                    <p className="text-2xl font-semibold text-gray-900">45</p>
                    <p className="text-xs text-gray-500">This month</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <FileText className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Records Updated</p>
                    <p className="text-2xl font-semibold text-gray-900">128</p>
                    <p className="text-xs text-gray-500">This week</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <ClipboardList className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Pending Tasks</p>
                    <p className="text-2xl font-semibold text-gray-900">7</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <MessageSquare className="h-8 w-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Messages</p>
                    <p className="text-2xl font-semibold text-gray-900">12</p>
                    <p className="text-xs text-gray-500">Unread</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Today's Tasks */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <ClipboardList className="h-5 w-5 mr-2" />
            Today's Tasks
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div>
                <h3 className="font-medium text-gray-900">Update student records</h3>
                <p className="text-gray-600 text-sm">Review and update pending student information</p>
              </div>
              <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
                In Progress
              </span>
            </div>
            <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div>
                <h3 className="font-medium text-gray-900">Generate monthly report</h3>
                <p className="text-gray-600 text-sm">Prepare monthly departmental report</p>
              </div>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                Pending
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}