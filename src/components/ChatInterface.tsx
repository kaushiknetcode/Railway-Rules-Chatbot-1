'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Send, Loader2, User, Bot, AlertCircle, CheckCircle, Clock, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import { generateId } from '@/lib/utils'

interface Message {
  id: string
  content: string
  role: 'user' | 'assistant'
  timestamp: string
  session_id: string
  sources?: Array<{
    rule_number?: string
    document_type: string
    excerpt: string
    similarity_score: number
    priority_level?: number
  }>
  confidence_score?: number
  processing_time_ms?: number
}

export default function ChatInterface() {
  const { user, isLoading: authLoading } = useAuth()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      content: 'Hello! I\'m your Railway Rules Assistant. Ask me any question about Indian Railway rules and regulations, and I\'ll provide accurate answers with proper citations from official railway documents.',
      role: 'assistant',
      timestamp: new Date().toISOString(),
      session_id: generateId()
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [questionsUsed, setQuestionsUsed] = useState(0)
  const [dailyLimit, setDailyLimit] = useState(20)
  const [sessionId] = useState(generateId())
  const [error, setError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load user's daily usage on mount
  useEffect(() => {
    if (user) {
      loadUserDailyUsage()
    }
  }, [user])

  const loadUserDailyUsage = async () => {
    try {
      const response = await fetch('/api/user/usage')
      if (response.ok) {
        const data = await response.json()
        setQuestionsUsed(data.questions_used || 0)
        setDailyLimit(data.daily_limit || 20)
      }
    } catch (error) {
      console.error('Error loading user usage:', error)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    // Check authentication
    if (!user) {
      setError('Please log in to ask questions')
      return
    }

    // Check rate limit
    if (questionsUsed >= dailyLimit) {
      setError(`You have reached your daily question limit of ${dailyLimit} questions. Please try again tomorrow.`)
      return
    }

    setError(null)
    const userMessage: Message = {
      id: generateId(),
      content: input.trim(),
      role: 'user',
      timestamp: new Date().toISOString(),
      session_id: sessionId
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      // Call our RAG API
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: userMessage.content,
          sessionId: sessionId,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get response')
      }

      if (!data.success) {
        throw new Error(data.error || 'API returned unsuccessful response')
      }

      const assistantMessage: Message = {
        id: generateId(),
        content: data.response || data.message || 'No response received',
        role: 'assistant',
        timestamp: new Date().toISOString(),
        session_id: sessionId,
        sources: data.sources?.map((source: any) => ({
          rule_number: source.rule_number,
          document_type: source.document_type,
          excerpt: source.content?.substring(0, 200) + '...' || 'No excerpt available',
          similarity_score: source.similarity_score,
          priority_level: source.priority_level
        })),
        confidence_score: data.confidence_score,
        processing_time_ms: data.processing_time_ms
      }

      setMessages(prev => [...prev, assistantMessage])
      setQuestionsUsed(prev => prev + 1)
      
      // Update usage counter
      await loadUserDailyUsage()
      
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        id: generateId(),
        content: `Sorry, I encountered an error: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        session_id: sessionId
      }
      setMessages(prev => [...prev, errorMessage])
      setError(error instanceof Error ? error.message : 'Unknown error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-96 flex-col">
      {/* Usage Counter */}
      <div className="border-b bg-muted/50 px-4 py-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Questions used today: {questionsUsed}/{dailyLimit}
          </span>
          <div className="flex h-2 w-32 overflow-hidden rounded-full bg-muted">
            <div 
              className="bg-railway-blue transition-all duration-300"
              style={{ width: `${(questionsUsed / dailyLimit) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex gap-3",
              message.role === 'user' ? 'justify-end' : 'justify-start'
            )}
          >
            {message.role === 'assistant' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-railway-blue text-white">
                <Bot className="h-4 w-4" />
              </div>
            )}
            
            <div className={cn(
              "max-w-[80%] rounded-lg px-4 py-2",
              message.role === 'user' 
                ? "bg-railway-blue text-white" 
                : "bg-muted"
            )}>
              <p className="text-sm">{message.content}</p>
              
              {message.sources && message.sources.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Sources:</p>
                  {message.sources.map((source, index) => (
                    <Card key={index} className="border-l-4 border-railway-orange">
                      <CardContent className="p-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">
                            {source.document_type} {source.rule_number && `- Rule ${source.rule_number}`}
                          </span>
                          <span className="text-muted-foreground">
                            {Math.round(source.similarity_score * 100)}% match
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {source.excerpt}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
              
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span suppressHydrationWarning={true}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </span>
                {message.confidence_score && (
                  <span className="flex items-center gap-1">
                    <CheckCircle className="h-3 w-3" />
                    {Math.round(message.confidence_score * 100)}% confidence
                  </span>
                )}
                {message.processing_time_ms && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {message.processing_time_ms}ms
                  </span>
                )}
              </div>
            </div>

            {message.role === 'user' && (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-railway-blue text-white">
              <Bot className="h-4 w-4" />
            </div>
          )}
          
          <div className={cn(
            "max-w-[80%] rounded-lg px-4 py-2",
            message.role === 'user' 
              ? "bg-railway-blue text-white" 
              : "bg-muted"
          )}>
            <p className="text-sm">{message.content}</p>
            
            {message.sources && message.sources.length > 0 && (
              <div className="mt-3 space-y-2">
                <p className="text-xs font-medium text-muted-foreground">Sources:</p>
                {message.sources.map((source, index) => (
                  <Card key={index} className="border-l-4 border-railway-orange">
                    <CardContent className="p-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">
                          {source.document_type} {source.rule_number && `- Rule ${source.rule_number}`}
                        </span>
                        <span className="text-muted-foreground">
                          {Math.round(source.similarity_score * 100)}% match
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {source.excerpt}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            
            <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span suppressHydrationWarning={true}>
                {new Date(message.timestamp).toLocaleTimeString()}
              </span>
              {message.confidence_score && (
                <span className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  {Math.round(message.confidence_score * 100)}% confidence
                </span>
              )}
              {message.processing_time_ms && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {message.processing_time_ms}ms
                </span>
              )}
            </div>
          </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="border-t bg-red-50 px-4 py-2">
          <div className="flex items-center gap-2 text-sm text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setError(null)}
              className="ml-auto h-6 w-6 p-0 text-red-600 hover:text-red-700"
            >
              ×
            </Button>
          </div>
        </div>
      )}

      {/* Authentication Notice */}
      {!user && !authLoading && (
        <div className="border-t bg-yellow-50 px-4 py-2">
          <div className="flex items-center gap-2 text-sm text-yellow-700">
            <AlertCircle className="h-4 w-4" />
            <span>Please <a href="/login" className="underline font-medium">log in</a> to ask questions about railway rules.</span>
          </div>
        </div>
      )}

      {/* Input Form */}
      <div className="border-t p-4">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={user ? "Ask about railway rules..." : "Please log in to ask questions"}
            disabled={isLoading || !user || questionsUsed >= dailyLimit}
            className="flex-1"
            maxLength={500}
          />
          <Button 
            type="submit" 
            disabled={isLoading || !input.trim() || !user || questionsUsed >= dailyLimit}
            className="bg-railway-blue hover:bg-railway-blue/90"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
        
        {/* Quick Questions */}
        {user && questionsUsed < dailyLimit && (
          <div className="mt-3">
            <p className="text-xs text-muted-foreground mb-2">Quick questions:</p>
            <div className="flex flex-wrap gap-2">
              {[
                "What are the leave rules?",
                "How to apply for pension?",
                "Pass rules for family?",
                "Transfer policy guidelines?"
              ].map((question, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => setInput(question)}
                  disabled={isLoading}
                  className="text-xs h-7"
                >
                  {question}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

      {/* Input Form */}
      <div className="border-t p-4">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about railway rules, regulations, leave policies..."
            disabled={isLoading || questionsUsed >= dailyLimit}
            className="flex-1"
          />
          <Button 
            type="submit" 
            disabled={!input.trim() || isLoading || questionsUsed >= dailyLimit}
            variant="railway"
            size="icon"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
        
        {questionsUsed >= dailyLimit && (
          <p className="mt-2 text-center text-sm text-destructive">
            Daily question limit reached. Resets at midnight.
          </p>
        )}
      </div>
    </div>
  )
}
