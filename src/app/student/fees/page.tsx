'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { UserRole, FeeType, FeeStatus } from '@prisma/client'
import { 
  DollarSign, 
  Calendar, 
  CheckCircle, 
  AlertCircle,
  XCircle,
  Filter,
  CreditCard
} from 'lucide-react'

interface Fee {
  id: string
  feeType: FeeType
  amount: number
  dueDate: string
  paidDate?: string
  status: FeeStatus
  description?: string
  createdAt: string
}

interface FeeSummary {
  totalFees: number
  totalAmount: number
  paidAmount: number
  pendingAmount: number
  overdueAmount: number
  paidCount: number
  pendingCount: number
  overdueCount: number
}

export default function StudentFeesPage() {
  const { user } = useAuth()
  const [fees, setFees] = useState<Fee[]>([])
  const [filteredFees, setFilteredFees] = useState<Fee[]>([])
  const [summary, setSummary] = useState<FeeSummary>({
    totalFees: 0,
    totalAmount: 0,
    paidAmount: 0,
    pendingAmount: 0,
    overdueAmount: 0,
    paidCount: 0,
    pendingCount: 0,
    overdueCount: 0,
  })
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<FeeStatus | ''>('')
  const [typeFilter, setTypeFilter] = useState<FeeType | ''>('')

  useEffect(() => {
    fetchFees()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [fees, statusFilter, typeFilter])

  const fetchFees = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/fees')
      
      if (response.ok) {
        const data = await response.json()
        setFees(data.fees)
        setSummary(data.summary)
      } else {
        const data = await response.json()
        console.error('Failed to fetch fees:', data.error)
      }
    } catch (error) {
      console.error('Error fetching fees:', error)
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = () => {
    let filtered = [...fees]

    if (statusFilter) {
      filtered = filtered.filter(fee => fee.status === statusFilter)
    }

    if (typeFilter) {
      filtered = filtered.filter(fee => fee.feeType === typeFilter)
    }

    setFilteredFees(filtered)
  }

  const getStatusColor = (status: FeeStatus) => {
    switch (status) {
      case FeeStatus.PAID: return 'bg-green-100 text-green-800'
      case FeeStatus.PENDING: return 'bg-yellow-100 text-yellow-800'
      case FeeStatus.OVERDUE: return 'bg-red-100 text-red-800'
      case FeeStatus.PARTIAL: return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: FeeStatus) => {
    switch (status) {
      case FeeStatus.PAID: return <CheckCircle className="h-4 w-4 text-green-600" />
      case FeeStatus.PENDING: return <AlertCircle className="h-4 w-4 text-yellow-600" />
      case FeeStatus.OVERDUE: return <XCircle className="h-4 w-4 text-red-600" />
      case FeeStatus.PARTIAL: return <CreditCard className="h-4 w-4 text-blue-600" />
      default: return <AlertCircle className="h-4 w-4 text-gray-600" />
    }
  }

  const isOverdue = (fee: Fee) => {
    return fee.status !== FeeStatus.PAID && new Date(fee.dueDate) < new Date()
  }

  const getFeeTypeDisplay = (type: FeeType) => {
    switch (type) {
      case FeeType.TUITION: return 'Tuition Fee'
      case FeeType.LIBRARY: return 'Library Fee'
      case FeeType.EXAM: return 'Exam Fee'
      case FeeType.TRANSPORT: return 'Transport Fee'
      case FeeType.MISCELLANEOUS: return 'Miscellaneous'
      default: return type
    }
  }

  if (!user || user.role !== UserRole.STUDENT) {
    return <div>Access denied</div>
  }

  const feeTypes = [...new Set(fees.map(fee => fee.feeType))]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                My Fees
              </h1>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Fee Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <DollarSign className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Amount</p>
                <p className="text-2xl font-semibold text-gray-900">${summary.totalAmount}</p>
                <p className="text-xs text-gray-500">{summary.totalFees} fees</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Paid</p>
                <p className="text-2xl font-semibold text-green-600">${summary.paidAmount}</p>
                <p className="text-xs text-gray-500">{summary.paidCount} fees</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <AlertCircle className="h-8 w-8 text-yellow-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-semibold text-yellow-600">${summary.pendingAmount}</p>
                <p className="text-xs text-gray-500">{summary.pendingCount} fees</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <XCircle className="h-8 w-8 text-red-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Overdue</p>
                <p className="text-2xl font-semibold text-red-600">${summary.overdueAmount}</p>
                <p className="text-xs text-gray-500">{summary.overdueCount} fees</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow mb-6 p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as FeeStatus | '')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Status</option>
                <option value={FeeStatus.PAID}>Paid</option>
                <option value={FeeStatus.PENDING}>Pending</option>
                <option value={FeeStatus.OVERDUE}>Overdue</option>
                <option value={FeeStatus.PARTIAL}>Partial</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fee Type
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as FeeType | '')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Types</option>
                {feeTypes.map(type => (
                  <option key={type} value={type}>{getFeeTypeDisplay(type)}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={() => {
                  setStatusFilter('')
                  setTypeFilter('')
                }}
                className="w-full flex items-center justify-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                <Filter className="h-4 w-4 mr-2" />
                Clear Filters
              </button>
            </div>
          </div>
        </div>

        {/* Fees Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Fee Details</h2>
          </div>

          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading fees...</p>
            </div>
          ) : filteredFees.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fee Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Paid Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredFees.map((fee) => (
                    <tr key={fee.id} className={`hover:bg-gray-50 ${isOverdue(fee) ? 'bg-red-50' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {getFeeTypeDisplay(fee.feeType)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-gray-900">
                          ${fee.amount}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 text-gray-400 mr-2" />
                          <span className={`text-sm ${isOverdue(fee) ? 'text-red-600 font-medium' : 'text-gray-900'}`}>
                            {new Date(fee.dueDate).toLocaleDateString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {getStatusIcon(fee.status)}
                          <span className={`ml-2 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(fee.status)}`}>
                            {fee.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {fee.paidDate ? new Date(fee.paidDate).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {fee.description || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center">
              <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No fees found for the selected criteria.</p>
            </div>
          )}
        </div>

        {/* Payment Guidelines */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-blue-900 mb-4">Payment Guidelines</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-blue-800">
            <div>
              <p><strong>Payment Methods:</strong> Cash, Bank Transfer, Online Payment</p>
              <p><strong>Office Hours:</strong> Monday to Friday, 9:00 AM - 5:00 PM</p>
            </div>
            <div>
              <p><strong>Late Payment:</strong> Additional charges may apply</p>
              <p><strong>Queries:</strong> Contact accounts office for any clarifications</p>
            </div>
          </div>
          {summary.overdueCount > 0 && (
            <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded">
              <p className="text-sm text-red-800">
                <strong>Notice:</strong> You have {summary.overdueCount} overdue fee(s) totaling ${summary.overdueAmount}. 
                Please make payment immediately to avoid additional charges.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}