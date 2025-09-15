'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { UserRole, AttendanceStatus } from '@prisma/client'
import { 
  UserCheck, 
  Calendar, 
  Save,
  Users
} from 'lucide-react'

interface Student {
  id: string
  studentId: string
  class: string
  section: string
  rollNo: string
  user: {
    id: string
    name: string
    email: string
    status: string
  }
}

interface AttendanceRecord {
  studentId: string
  status: AttendanceStatus
  remarks?: string
}

export default function MarkAttendancePage() {
  const { user } = useAuth()
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedSection, setSelectedSection] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [students, setStudents] = useState<Student[]>([])
  const [attendance, setAttendance] = useState<Record<string, AttendanceRecord>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Get available classes based on user role
  const getAvailableClasses = () => {
    if (user?.role === UserRole.TEACHER && user.teacher) {
      return [user.teacher.classAssigned]
    }
    // For admin, return common classes
    return ['9A', '9B', '10A', '10B', '11A', '11B', '12A', '12B']
  }

  const fetchStudents = async () => {
    if (!selectedClass) return

    try {
      setLoading(true)
      const params = new URLSearchParams({
        class: selectedClass,
      })
      
      if (selectedSection) {
        params.append('section', selectedSection)
      }

      const response = await fetch(`/api/attendance/students?${params}`)
      
      if (response.ok) {
        const data = await response.json()
        setStudents(data.students)
        
        // Initialize attendance records
        const initialAttendance: Record<string, AttendanceRecord> = {}
        data.students.forEach((student: Student) => {
          initialAttendance[student.id] = {
            studentId: student.id,
            status: AttendanceStatus.PRESENT,
            remarks: '',
          }
        })
        setAttendance(initialAttendance)
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to fetch students')
      }
    } catch (error) {
      console.error('Error fetching students:', error)
      alert('Failed to fetch students')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.role === UserRole.TEACHER && user.teacher) {
      const classAssigned = user.teacher.classAssigned
      if (classAssigned.includes('-')) {
        const [className, section] = classAssigned.split('-')
        setSelectedClass(className)
        setSelectedSection(section)
      } else {
        setSelectedClass(classAssigned)
      }
    }
  }, [user])

  useEffect(() => {
    if (selectedClass) {
      fetchStudents()
    }
  }, [selectedClass, selectedSection])

  const updateAttendance = (studentId: string, field: keyof AttendanceRecord, value: any) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value,
      }
    }))
  }

  const markAllAs = (status: AttendanceStatus) => {
    const updatedAttendance = { ...attendance }
    Object.keys(updatedAttendance).forEach(studentId => {
      updatedAttendance[studentId].status = status
    })
    setAttendance(updatedAttendance)
  }

  const saveAttendance = async () => {
    try {
      setSaving(true)
      
      const attendanceData = Object.values(attendance)
      
      const response = await fetch('/api/attendance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          date: selectedDate,
          studentAttendance: attendanceData,
        }),
      })

      if (response.ok) {
        alert('Attendance marked successfully!')
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to save attendance')
      }
    } catch (error) {
      console.error('Error saving attendance:', error)
      alert('Failed to save attendance')
    } finally {
      setSaving(false)
    }
  }

  const getStatusColor = (status: AttendanceStatus) => {
    switch (status) {
      case AttendanceStatus.PRESENT: return 'bg-green-100 text-green-800'
      case AttendanceStatus.ABSENT: return 'bg-red-100 text-red-800'
      case AttendanceStatus.LATE: return 'bg-yellow-100 text-yellow-800'
      case AttendanceStatus.HALF_DAY: return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <UserCheck className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                Mark Attendance
              </h1>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Controls */}
        <div className="bg-white rounded-lg shadow mb-6 p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Class
              </label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                disabled={user?.role === UserRole.TEACHER}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100"
              >
                <option value="">Select Class</option>
                {getAvailableClasses().map(className => (
                  <option key={className} value={className}>
                    {className}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Section
              </label>
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
            </div>

            <div className="flex items-end space-x-2">
              <button
                onClick={() => markAllAs(AttendanceStatus.PRESENT)}
                className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
              >
                All Present
              </button>
              <button
                onClick={() => markAllAs(AttendanceStatus.ABSENT)}
                className="px-3 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
              >
                All Absent
              </button>
            </div>
          </div>
        </div>

        {/* Students List */}
        {loading ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading students...</p>
          </div>
        ) : students.length > 0 ? (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <div className="flex items-center">
                <Users className="h-5 w-5 text-gray-400 mr-2" />
                <h2 className="text-lg font-medium text-gray-900">
                  Students ({students.length})
                </h2>
              </div>
              <button
                onClick={saveAttendance}
                disabled={saving}
                className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Roll No
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Remarks
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {students.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {student.rollNo}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {student.user.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {student.studentId}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <select
                          value={attendance[student.id]?.status || AttendanceStatus.PRESENT}
                          onChange={(e) => updateAttendance(student.id, 'status', e.target.value as AttendanceStatus)}
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(attendance[student.id]?.status || AttendanceStatus.PRESENT)}`}
                        >
                          <option value={AttendanceStatus.PRESENT}>Present</option>
                          <option value={AttendanceStatus.ABSENT}>Absent</option>
                          <option value={AttendanceStatus.LATE}>Late</option>
                          <option value={AttendanceStatus.HALF_DAY}>Half Day</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="text"
                          value={attendance[student.id]?.remarks || ''}
                          onChange={(e) => updateAttendance(student.id, 'remarks', e.target.value)}
                          placeholder="Optional remarks..."
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">
              {selectedClass ? 'No students found for selected class.' : 'Please select a class to mark attendance.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}