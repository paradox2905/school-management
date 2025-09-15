'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { UserRole } from '@prisma/client'
import { 
  GraduationCap, 
  TrendingUp, 
  Award,
  Calendar,
  BookOpen,
  Filter
} from 'lucide-react'

interface Result {
  id: string
  marksObtained: number
  grade: string
  remarks?: string
  createdAt: string
  exam: {
    id: string
    title: string
    subject: string
    maxMarks: number
    date: string
    teacher: {
      user: {
        name: string
      }
    }
  }
}

interface Stats {
  totalExams: number
  averageMarks: number
  averagePercentage: number
  topGrade: string
  subjectStats: Record<string, {
    totalExams: number
    averageMarks: number
    averagePercentage: number
    bestGrade: string
  }>
}

export default function StudentResultsPage() {
  const { user } = useAuth()
  const [results, setResults] = useState<Result[]>([])
  const [filteredResults, setFilteredResults] = useState<Result[]>([])
  const [stats, setStats] = useState<Stats>({
    totalExams: 0,
    averageMarks: 0,
    averagePercentage: 0,
    topGrade: '',
    subjectStats: {},
  })
  const [loading, setLoading] = useState(true)
  const [subjectFilter, setSubjectFilter] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  useEffect(() => {
    fetchResults()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [results, subjectFilter, startDate, endDate])

  const fetchResults = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/results')
      
      if (response.ok) {
        const data = await response.json()
        setResults(data.results)
        calculateStats(data.results)
      } else {
        const data = await response.json()
        console.error('Failed to fetch results:', data.error)
      }
    } catch (error) {
      console.error('Error fetching results:', error)
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = [...results]

    if (subjectFilter) {
      filtered = filtered.filter(result => result.exam.subject === subjectFilter)
    }

    if (startDate && endDate) {
      filtered = filtered.filter(result => {
        const examDate = new Date(result.exam.date)
        return examDate >= new Date(startDate) && examDate <= new Date(endDate)
      })
    }

    setFilteredResults(filtered)
    calculateStats(filtered)
  }

  const calculateStats = (resultsData: Result[]) => {
    if (resultsData.length === 0) {
      setStats({
        totalExams: 0,
        averageMarks: 0,
        averagePercentage: 0,
        topGrade: '',
        subjectStats: {},
      })
      return
    }

    const totalExams = resultsData.length
    const totalMarks = resultsData.reduce((sum, result) => sum + result.marksObtained, 0)
    const totalMaxMarks = resultsData.reduce((sum, result) => sum + result.exam.maxMarks, 0)
    const averageMarks = totalMarks / totalExams
    const averagePercentage = (totalMarks / totalMaxMarks) * 100

    // Find top grade
    const gradeOrder = ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F']
    const topGrade = resultsData.reduce((best, result) => {
      const currentIndex = gradeOrder.indexOf(result.grade)
      const bestIndex = gradeOrder.indexOf(best)
      return currentIndex < bestIndex ? result.grade : best
    }, 'F')

    // Calculate subject-wise stats
    const subjectStats: Record<string, any> = {}
    resultsData.forEach(result => {
      const subject = result.exam.subject
      if (!subjectStats[subject]) {
        subjectStats[subject] = {
          results: [],
          totalMarks: 0,
          totalMaxMarks: 0,
        }
      }
      subjectStats[subject].results.push(result)
      subjectStats[subject].totalMarks += result.marksObtained
      subjectStats[subject].totalMaxMarks += result.exam.maxMarks
    })

    Object.keys(subjectStats).forEach(subject => {
      const subjectData = subjectStats[subject]
      const totalExams = subjectData.results.length
      const averageMarks = subjectData.totalMarks / totalExams
      const averagePercentage = (subjectData.totalMarks / subjectData.totalMaxMarks) * 100
      const bestGrade = subjectData.results.reduce((best: string, result: Result) => {
        const currentIndex = gradeOrder.indexOf(result.grade)
        const bestIndex = gradeOrder.indexOf(best)
        return currentIndex < bestIndex ? result.grade : best
      }, 'F')

      subjectStats[subject] = {
        totalExams,
        averageMarks: Math.round(averageMarks * 100) / 100,
        averagePercentage: Math.round(averagePercentage * 100) / 100,
        bestGrade,
      }
    })

    setStats({
      totalExams,
      averageMarks: Math.round(averageMarks * 100) / 100,
      averagePercentage: Math.round(averagePercentage * 100) / 100,
      topGrade,
      subjectStats,
    })
  }

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+': return 'bg-green-100 text-green-800'
      case 'A': return 'bg-green-100 text-green-700'
      case 'B+': return 'bg-blue-100 text-blue-800'
      case 'B': return 'bg-blue-100 text-blue-700'
      case 'C+': return 'bg-yellow-100 text-yellow-800'
      case 'C': return 'bg-yellow-100 text-yellow-700'
      case 'D': return 'bg-orange-100 text-orange-800'
      case 'F': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getPercentageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600'
    if (percentage >= 80) return 'text-blue-600'
    if (percentage >= 70) return 'text-yellow-600'
    if (percentage >= 60) return 'text-orange-600'
    return 'text-red-600'
  }

  if (!user || user.role !== UserRole.STUDENT) {
    return <div>Access denied</div>
  }

  const subjects = [...new Set(results.map(result => result.exam.subject))]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <GraduationCap className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                My Results
              </h1>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="bg-white rounded-lg shadow mb-6 p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subject
              </label>
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Subjects</option>
                {subjects.map(subject => (
                  <option key={subject} value={subject}>{subject}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                From Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                To Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setSubjectFilter('')
                  setStartDate('')
                  setEndDate('')
                }}
                className="w-full flex items-center justify-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                <Filter className="h-4 w-4 mr-2" />
                Clear
              </button>
            </div>
          </div>
        </div>

        {/* Overall Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <BookOpen className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Exams</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.totalExams}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <TrendingUp className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Average %</p>
                <p className={`text-2xl font-semibold ${getPercentageColor(stats.averagePercentage)}`}>
                  {stats.averagePercentage}%
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Award className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Best Grade</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.topGrade || '-'}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <GraduationCap className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Avg Marks</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.averageMarks}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Subject-wise Performance */}
        {Object.keys(stats.subjectStats).length > 0 && (
          <div className="bg-white rounded-lg shadow mb-8 p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Subject-wise Performance</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(stats.subjectStats).map(([subject, subjectData]) => (
                <div key={subject} className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 mb-2">{subject}</h3>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Exams:</span>
                      <span className="font-medium">{subjectData.totalExams}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Average:</span>
                      <span className={`font-medium ${getPercentageColor(subjectData.averagePercentage)}`}>
                        {subjectData.averagePercentage}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Best Grade:</span>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getGradeColor(subjectData.bestGrade)}`}>
                        {subjectData.bestGrade}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Results Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Exam Results</h2>
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading results...</p>
            </div>
          ) : filteredResults.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Exam
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Subject
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Marks
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Percentage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Teacher
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredResults.map((result) => {
                    const percentage = (result.marksObtained / result.exam.maxMarks) * 100
                    return (
                      <tr key={result.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {result.exam.title}
                          </div>
                          {result.remarks && (
                            <div className="text-sm text-gray-500">
                              {result.remarks}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.exam.subject}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(result.exam.date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {result.marksObtained} / {result.exam.maxMarks}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`text-sm font-medium ${getPercentageColor(percentage)}`}>
                            {Math.round(percentage * 100) / 100}%
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getGradeColor(result.grade)}`}>
                            {result.grade}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {result.exam.teacher.user.name}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center">
              <GraduationCap className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No results found for the selected criteria.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}