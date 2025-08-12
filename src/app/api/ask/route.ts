import { NextRequest, NextResponse } from 'next/server'
import { RAGPipeline } from '@/lib/rag-pipeline'
import { getCurrentUser } from '@/lib/auth'
import { ChatApiRequest, ChatApiResponse } from '@/types/api'

const ragPipeline = new RAGPipeline()

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body: ChatApiRequest = await request.json()
    const { message, session_id, user_preferences } = body

    // Validate request
    if (!message || message.trim().length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Message is required',
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    if (message.length > 1000) {
      return NextResponse.json({
        success: false,
        error: 'Message too long. Please limit to 1000 characters.',
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    // Get current user
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'Authentication required',
        timestamp: new Date().toISOString(),
      }, { status: 401 })
    }

    // Process query through RAG pipeline
    const ragResponse = await ragPipeline.processQuery(
      user.id,
      message,
      {
        sessionId: session_id,
        maxSources: 5,
        includeAnalysis: true,
        userPreferences: user_preferences,
      }
    )

    // Get updated rate limit info
    const { checkUserRateLimit } = await import('@/lib/auth')
    const rateLimitInfo = await checkUserRateLimit(user.id)

    const response: ChatApiResponse = {
      success: true,
      data: {
        answer: ragResponse.answer,
        sources: ragResponse.sources.map(source => ({
          rule_id: source.rule.id,
          document_type: source.rule.document_type,
          rule_number: source.rule.rule_number,
          chapter_name: source.rule.chapter_name,
          similarity_score: source.similarity_score,
          excerpt: source.rule.chunk_text.substring(0, 300),
          full_citation: this.formatCitation(source.rule),
        })),
        confidence_score: ragResponse.confidence_score,
        session_id: session_id || ragResponse.query_id,
        processing_time_ms: ragResponse.processing_time_ms,
        rate_limit_info: rateLimitInfo,
      },
      timestamp: new Date().toISOString(),
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('API /ask error:', error)
    
    const errorMessage = error instanceof Error ? error.message : 'Internal server error'
    
    // Handle rate limit errors specifically
    if (errorMessage.includes('Daily question limit exceeded')) {
      return NextResponse.json({
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      }, { status: 429 })
    }

    return NextResponse.json({
      success: false,
      error: errorMessage,
      timestamp: new Date().toISOString(),
    }, { status: 500 })
  }
}

// Format rule citation for display
function formatCitation(rule: any): string {
  const parts = []
  
  if (rule.document_type) {
    parts.push(rule.document_type.replace('_', ' '))
  }
  
  if (rule.rule_number) {
    parts.push(`Rule ${rule.rule_number}`)
  }
  
  if (rule.chapter_name) {
    parts.push(rule.chapter_name)
  }
  
  if (rule.cpo_number) {
    parts.push(`CPO ${rule.cpo_number}`)
  }
  
  if (rule.master_circular_number) {
    parts.push(`MC ${rule.master_circular_number}`)
  }

  return parts.join(' - ') || 'Railway Rules Database'
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}
