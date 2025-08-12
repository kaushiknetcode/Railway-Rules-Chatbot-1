import { Suspense } from 'react'
import EnhancedChatInterface from '@/components/EnhancedChatInterface'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MessageSquare, Shield, Clock, BookOpen } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      {/* Hero Section */}
      <div className="mb-8 text-center">
        <h1 className="mb-4 text-4xl font-bold text-railway-blue">
          Railway Rules Chatbot
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
          Get instant, accurate answers to Indian Railway rules and regulations. 
          Powered by AI with proper rule citations and priority-based information.
        </p>
      </div>

      {/* Features Grid */}
      <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <MessageSquare className="h-8 w-8 text-railway-blue" />
            <CardTitle className="text-lg">Instant Answers</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Get immediate responses to your railway rule queries with AI-powered search
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <Shield className="h-8 w-8 text-railway-green" />
            <CardTitle className="text-lg">Accurate Citations</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Every answer includes proper rule citations and source references
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <Clock className="h-8 w-8 text-railway-orange" />
            <CardTitle className="text-lg">Priority System</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Latest updates prioritized: Basic Rules → CPO Circulars → Master Circulars
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <BookOpen className="h-8 w-8 text-railway-red" />
            <CardTitle className="text-lg">Comprehensive</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>
              Covers IREC, IREM, D&AR, Pension, Pass Rules, and more
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      {/* Chat Interface */}
      <div className="mx-auto max-w-4xl">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Ask Your Railway Rules Question
            </CardTitle>
            <CardDescription>
              Type your question below. You have 20 questions per day.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Suspense fallback={
              <div className="flex h-96 items-center justify-center">
                <div className="text-center">
                  <div className="loading-dots mb-2">
                    <span style={{'--i': 0} as React.CSSProperties}></span>
                    <span style={{'--i': 1} as React.CSSProperties}></span>
                    <span style={{'--i': 2} as React.CSSProperties}></span>
                  </div>
                  <p className="text-sm text-muted-foreground">Loading chat interface...</p>
                </div>
              </div>
            }>
              <EnhancedChatInterface />
            </Suspense>
          </CardContent>
        </Card>
      </div>

      {/* Quick Examples */}
      <div className="mt-8">
        <h2 className="mb-4 text-center text-2xl font-semibold">Example Questions</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            "What is the casual leave entitlement for railway employees?",
            "How many days of medical leave can I take in a year?",
            "What are the pension rules for railway employees?",
            "What is the procedure for applying for passes?",
            "What are the disciplinary action procedures?",
            "How is overtime calculated for railway staff?"
          ].map((question, index) => (
            <Card key={index} className="cursor-pointer transition-colors hover:bg-muted/50">
              <CardContent className="p-4">
                <p className="text-sm">{question}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
