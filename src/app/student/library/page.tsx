'use client'

import { useState, useEffect } from 'react'
import { Search, Book, Calendar, AlertCircle, Clock, CheckCircle } from 'lucide-react'

interface LibraryBook {
  id: string
  title: string
  author: string
  isbn?: string
  category: string
  totalCopies: number
  available: number
}

interface LibraryIssue {
  id: string
  book: LibraryBook
  issuedDate: string
  dueDate: string
  returnDate?: string
  fine: number
  status: 'ISSUED' | 'RETURNED' | 'OVERDUE'
}

export default function StudentLibraryPage() {
  const [books, setBooks] = useState<LibraryBook[]>([])
  const [myIssues, setMyIssues] = useState<LibraryIssue[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [categories, setCategories] = useState<string[]>([])
  const [activeTab, setActiveTab] = useState<'browse' | 'issued'>('browse')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchBooks()
    fetchMyIssues()
  }, [searchTerm, selectedCategory])

  const fetchBooks = async () => {
    try {
      const params = new URLSearchParams()
      if (searchTerm) params.append('search', searchTerm)
      if (selectedCategory) params.append('category', selectedCategory)

      const response = await fetch(`/api/library/books?${params}`)
      if (response.ok) {
        const data = await response.json()
        setBooks(data)
        
        // Extract unique categories
        const uniqueCategories = [...new Set(data.map((book: LibraryBook) => book.category))]
        setCategories(uniqueCategories)
      }
    } catch (error) {
      console.error('Error fetching books:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchMyIssues = async () => {
    try {
      const response = await fetch('/api/library/issues')
      if (response.ok) {
        const data = await response.json()
        setMyIssues(data.issues || [])
      }
    } catch (error) {
      console.error('Error fetching my issues:', error)
    }
  }

  const requestBook = async (bookId: string) => {
    try {
      const response = await fetch('/api/library/issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ bookId }),
      })

      if (response.ok) {
        alert('Book issued successfully!')
        fetchBooks()
        fetchMyIssues()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to issue book')
      }
    } catch (error) {
      console.error('Error requesting book:', error)
      alert('Error requesting book')
    }
  }

  const getDaysUntilDue = (dueDate: string) => {
    const due = new Date(dueDate)
    const today = new Date()
    const diffTime = due.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const getStatusColor = (status: string, dueDate?: string) => {
    if (status === 'RETURNED') return 'text-green-600'
    if (status === 'OVERDUE') return 'text-red-600'
    if (dueDate) {
      const days = getDaysUntilDue(dueDate)
      if (days <= 2) return 'text-orange-600'
    }
    return 'text-blue-600'
  }

  const getStatusIcon = (status: string, dueDate?: string) => {
    if (status === 'RETURNED') return <CheckCircle className="w-4 h-4" />
    if (status === 'OVERDUE') return <AlertCircle className="w-4 h-4" />
    if (dueDate) {
      const days = getDaysUntilDue(dueDate)
      if (days <= 2) return <Clock className="w-4 h-4" />
    }
    return <Book className="w-4 h-4" />
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Library</h1>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('browse')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'browse'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Browse Books
          </button>
          <button
            onClick={() => setActiveTab('issued')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'issued'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            My Books ({myIssues.filter(issue => issue.status === 'ISSUED').length})
          </button>
        </nav>
      </div>

      {activeTab === 'browse' ? (
        <>
          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search books by title, author, or ISBN..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {/* Books Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {books.map((book) => (
              <div key={book.id} className="bg-white p-6 rounded-lg shadow border">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {book.title}
                    </h3>
                    <p className="text-gray-600 mb-2">by {book.author}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                        {book.category}
                      </span>
                      {book.isbn && <span>ISBN: {book.isbn}</span>}
                    </div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="text-sm">
                    <span className={`font-medium ${book.available > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {book.available > 0 ? `${book.available} available` : 'Not available'}
                    </span>
                    <span className="text-gray-500"> of {book.totalCopies}</span>
                  </div>
                  
                  <button
                    onClick={() => requestBook(book.id)}
                    disabled={book.available === 0}
                    className={`px-4 py-2 rounded-md text-sm font-medium ${
                      book.available > 0
                        ? 'bg-blue-600 text-white hover:bg-blue-700'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {book.available > 0 ? 'Request Book' : 'Unavailable'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {books.length === 0 && (
            <div className="text-center py-12">
              <Book className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No books found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          )}
        </>
      ) : (
        <>
          {/* My Issued Books */}
          <div className="space-y-4">
            {myIssues.map((issue) => (
              <div key={issue.id} className="bg-white p-6 rounded-lg shadow border">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {issue.book.title}
                    </h3>
                    <p className="text-gray-600 mb-2">by {issue.book.author}</p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Issued: </span>
                        <span>{new Date(issue.issuedDate).toLocaleDateString()}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Due: </span>
                        <span className={getStatusColor(issue.status, issue.dueDate)}>
                          {new Date(issue.dueDate).toLocaleDateString()}
                        </span>
                      </div>
                      {issue.returnDate && (
                        <div>
                          <span className="text-gray-500">Returned: </span>
                          <span>{new Date(issue.returnDate).toLocaleDateString()}</span>
                        </div>
                      )}
                      {issue.fine > 0 && (
                        <div>
                          <span className="text-gray-500">Fine: </span>
                          <span className="text-red-600 font-medium">₹{issue.fine}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className={`flex items-center gap-2 ${getStatusColor(issue.status, issue.dueDate)}`}>
                    {getStatusIcon(issue.status, issue.dueDate)}
                    <span className="font-medium">
                      {issue.status === 'ISSUED' && issue.dueDate && getDaysUntilDue(issue.dueDate) > 0
                        ? `${getDaysUntilDue(issue.dueDate)} days left`
                        : issue.status === 'ISSUED' && issue.dueDate && getDaysUntilDue(issue.dueDate) <= 0
                        ? 'Overdue'
                        : issue.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {myIssues.length === 0 && (
            <div className="text-center py-12">
              <Book className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No books issued</h3>
              <p className="mt-1 text-sm text-gray-500">
                Browse the library to request books.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
}