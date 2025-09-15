'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { UserRole } from '@prisma/client'
import Link from 'next/link'
import { 
  Users, 
  UserCheck, 
  GraduationCap, 
  Calendar, 
  DollarSign, 
  BookOpen, 
  MessageSquare, 
  Settings, 
  BarChart3,
  Shield,
  Download,
  Upload,
  UserCog
} from 'lucide-react'

interface User {
  id: string
  name: string
  email: string
  role: UserRole
  status: string
}

export default function AdminDashboard() {
  const { user, logout } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [selectedUser, setSelectedUser] = useState<string>('')
  const [isImpersonating, setIsImpersonating] = useState(false)

  useEffect(() => {
    fetchUsers()
    // Check if currently impersonating
    setIsImpersonating(!!user?.isImpersonating)
  }, [user])

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users')
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users)
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    }
  }

  const handleImpersonate = async () => {
    if (!selectedUser) return

    try {
      const response = await fetch('/api/admin/impersonate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: selectedUser }),
      })

      if (response.ok) {
        window.location.reload() // Refresh to update user context
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to impersonate user')
      }
    } catch (error) {
      console.error('Error impersonating user:', error)
      alert('Failed to impersonate user')
    }
  }

  const handleStopImpersonation = async () => {
    try {
      const response = await fetch('/api/admin/stop-impersonate', {
        method: 'POST',
      })

      if (response.ok) {
        window.location.reload() // Refresh to update user context
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to stop impersonation')
      }
    } catch (error) {
      console.error('Error stopping impersonation:', error)
      alert('Failed to stop impersonation')
    }
  }

  const adminModules = [
    { title: 'User Management', icon: Users, href: '/admin/users', description: 'Manage students, teachers, and staff' },
    { title: 'Attendance Reports', icon: UserCheck, href: '/admin/attendance', description: 'View attendance statistics' },
    { title: 'Exam & Results', icon: GraduationCap, href: '/admin/exams', description: 'Manage exams and results' },
    { title: 'Fee Management', icon: DollarSign, href: '/admin/fees', description: 'Handle fee collections' },
    { title: 'Timetable', icon: Calendar, href: '/admin/timetable', description: 'Create and manage schedules' },
    { title: 'Library', icon: BookOpen, href: '/admin/library', description: 'Manage books and issues' },
    { title: 'Announcements', icon: MessageSquare, href: '/admin/announcements', description: 'System-wide announcements' },
    { title: 'System Logs', icon: BarChart3, href: '/admin/logs', description: 'View system activity' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Shield className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                Admin Dashboard
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {isImpersonating && (
                <button
                  onClick={handleStopImpersonation}
                  className="bg-orange-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-orange-700"
                >
                  Stop Impersonation
                </button>
              )}
              
              <span className="text-sm text-gray-700">
                Welcome, {user?.name}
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
        {/* Impersonation Panel */}
        {!isImpersonating && (
          <div className="bg-white rounded-lg shadow mb-8 p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <UserCog className="h-5 w-5 mr-2" />
              User Impersonation
            </h2>
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select User to Impersonate
                </label>
                <select
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Choose a user...</option>
                  {users.filter(u => u.role !== UserRole.ADMIN).map(user => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email}) - {user.role}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleImpersonate}
                disabled={!selectedUser}
                className="bg-indigo-600 text-white px-4 py-2 rounded-md font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Impersonation
              </button>
            </div>
          </div>
        )}

        {/* System Actions */}
        <div className="bg-white rounded-lg shadow mb-8 p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Settings className="h-5 w-5 mr-2" />
            System Actions
          </h2>
          <div className="flex gap-4">
            <button className="flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700">
              <Download className="h-4 w-4 mr-2" />
              Backup System
            </button>
            <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
              <Upload className="h-4 w-4 mr-2" />
              Restore System
            </button>
          </div>
        </div>

        {/* Admin Modules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {adminModules.map((module, index) => (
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

        {/* Quick Stats */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-semibold text-gray-900">{users.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <GraduationCap className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Students</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {users.filter(u => u.role === UserRole.STUDENT).length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <UserCheck className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Teachers</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {users.filter(u => u.role === UserRole.TEACHER).length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Settings className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Staff</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {users.filter(u => u.role === UserRole.STAFF).length}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}