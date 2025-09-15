'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { UserRole, MessageType } from '@prisma/client'
import { 
  MessageSquare, 
  Send, 
  Inbox, 
  SendHorizontal, 
  Plus,
  Eye,
  Trash2,
  Search
} from 'lucide-react'

interface Message {
  id: string
  subject: string
  content: string
  type: MessageType
  isRead: boolean
  createdAt: string
  sender: {
    id: string
    name: string
    email: string
    role: UserRole
  }
  receiver: {
    id: string
    name: string
    email: string
    role: UserRole
  }
}

interface User {
  id: string
  name: string
  email: string
  role: UserRole
}

export default function MessagesPage() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [activeTab, setActiveTab] = useState<'inbox' | 'sent'>('inbox')
  const [showCompose, setShowCompose] = useState(false)
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')

  // Compose form
  const [composeForm, setComposeForm] = useState({
    receiverId: '',
    subject: '',
    content: '',
  })

  useEffect(() => {
    fetchMessages()
    fetchUsers()
  }, [activeTab])

  const fetchMessages = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/messages?type=${activeTab === 'inbox' ? 'received' : 'sent'}`)
      
      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages)
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users')
      
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users.filter((u: User) => u.id !== user?.id))
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(composeForm),
      })

      if (response.ok) {
        alert('Message sent successfully!')
        setShowCompose(false)
        setComposeForm({ receiverId: '', subject: '', content: '' })
        fetchMessages()
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to send message')
      }
    } catch (error) {
      console.error('Error sending message:', error)
      alert('Failed to send message')
    }
  }

  const markAsRead = async (messageId: string) => {
    try {
      await fetch(`/api/messages/${messageId}`, {
        method: 'PUT',
      })
      fetchMessages()
    } catch (error) {
      console.error('Error marking message as read:', error)
    }
  }

  const deleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return

    try {
      const response = await fetch(`/api/messages/${messageId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchMessages()
        setSelectedMessage(null)
      } else {
        const data = await response.json()
        alert(data.error || 'Failed to delete message')
      }
    } catch (error) {
      console.error('Error deleting message:', error)
      alert('Failed to delete message')
    }
  }

  const filteredMessages = messages.filter(message =>
    message.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
    message.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (activeTab === 'inbox' ? message.sender.name : message.receiver.name)
      .toLowerCase().includes(searchTerm.toLowerCase())
  )

  const unreadCount = messages.filter(m => !m.isRead && activeTab === 'inbox').length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <MessageSquare className="h-8 w-8 text-indigo-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">
                Messages
              </h1>
            </div>
            
            <button
              onClick={() => setShowCompose(true)}
              className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Compose
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Messages List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow overflow-hidden">
              {/* Tabs */}
              <div className="flex border-b">
                <button
                  onClick={() => setActiveTab('inbox')}
                  className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center ${
                    activeTab === 'inbox'
                      ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-700'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Inbox className="h-4 w-4 mr-2" />
                  Inbox
                  {unreadCount > 0 && (
                    <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab('sent')}
                  className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center ${
                    activeTab === 'sent'
                      ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-700'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Sent className="h-4 w-4 mr-2" />
                  Sent
                </button>
              </div>

              {/* Search */}
              <div className="p-4 border-b">
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search messages..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                </div>
              </div>

              {/* Messages List */}
              <div className="max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="p-4 text-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600 mx-auto"></div>
                  </div>
                ) : filteredMessages.length > 0 ? (
                  filteredMessages.map((message) => (
                    <div
                      key={message.id}
                      onClick={() => {
                        setSelectedMessage(message)
                        if (!message.isRead && activeTab === 'inbox') {
                          markAsRead(message.id)
                        }
                      }}
                      className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                        selectedMessage?.id === message.id ? 'bg-indigo-50' : ''
                      } ${!message.isRead && activeTab === 'inbox' ? 'bg-blue-50' : ''}`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${!message.isRead && activeTab === 'inbox' ? 'font-semibold' : 'font-medium'} text-gray-900 truncate`}>
                            {activeTab === 'inbox' ? message.sender.name : message.receiver.name}
                          </p>
                          <p className={`text-sm ${!message.isRead && activeTab === 'inbox' ? 'font-medium' : ''} text-gray-600 truncate`}>
                            {message.subject}
                          </p>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                            {message.content}
                          </p>
                        </div>
                        {!message.isRead && activeTab === 'inbox' && (
                          <div className="ml-2 w-2 h-2 bg-blue-600 rounded-full"></div>
                        )}
                      </div>
                      <div className="mt-2 text-xs text-gray-400">
                        {new Date(message.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-gray-500">
                    No messages found
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Message Detail */}
          <div className="lg:col-span-2">
            {selectedMessage ? (
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="px-6 py-4 border-b flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-medium text-gray-900">
                      {selectedMessage.subject}
                    </h2>
                    <p className="text-sm text-gray-500">
                      {activeTab === 'inbox' ? 'From' : 'To'}: {' '}
                      {activeTab === 'inbox' ? selectedMessage.sender.name : selectedMessage.receiver.name}
                      {' '}({activeTab === 'inbox' ? selectedMessage.sender.role : selectedMessage.receiver.role})
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => deleteMessage(selectedMessage.id)}
                      className="p-2 text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                <div className="p-6">
                  <div className="prose max-w-none">
                    <div className="whitespace-pre-wrap text-gray-900">
                      {selectedMessage.content}
                    </div>
                  </div>
                  
                  <div className="mt-6 text-xs text-gray-500">
                    {new Date(selectedMessage.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Select a message to view its content</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compose Modal */}
      {showCompose && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center p-4">
            <div className="fixed inset-0 bg-black bg-opacity-25" onClick={() => setShowCompose(false)}></div>
            
            <div className="relative bg-white rounded-lg shadow-xl max-w-lg w-full">
              <div className="px-6 py-4 border-b">
                <h3 className="text-lg font-medium text-gray-900">Compose Message</h3>
              </div>
              
              <form onSubmit={handleSendMessage} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    To
                  </label>
                  <select
                    value={composeForm.receiverId}
                    onChange={(e) => setComposeForm({ ...composeForm, receiverId: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select recipient...</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role}) - {u.email}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={composeForm.subject}
                    onChange={(e) => setComposeForm({ ...composeForm, subject: e.target.value })}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message
                  </label>
                  <textarea
                    value={composeForm.content}
                    onChange={(e) => setComposeForm({ ...composeForm, content: e.target.value })}
                    required
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCompose(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                  >
                    <Send className="h-4 w-4 mr-2" />
                    Send
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}