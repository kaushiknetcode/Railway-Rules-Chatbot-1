import { NextRequest, NextResponse } from 'next/server'
import { checkDatabaseHealth } from '@/lib/database'
import { HealthCheckResponse } from '@/types/api'

export async function GET(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    // Test database connectivity
    const dbHealth = await checkDatabaseHealth()
    
    // Test OpenAI connectivity (simple check)
    let openaiHealth = { status: 'up' as const, response_time_ms: 0, last_check: new Date().toISOString() }
    try {
      const openaiStart = Date.now()
      // Simple test - just check if API key is configured
      if (!process.env.OPENAI_API_KEY) {
        throw new Error('OpenAI API key not configured')
      }
      openaiHealth.response_time_ms = Date.now() - openaiStart
    } catch (error) {
      openaiHealth = {
        status: 'down',
        response_time_ms: Date.now() - startTime,
        last_check: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }

    // Test auth service
    let authHealth = { status: 'up' as const, response_time_ms: 0, last_check: new Date().toISOString() }
    try {
      const authStart = Date.now()
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        throw new Error('Supabase configuration missing')
      }
      authHealth.response_time_ms = Date.now() - authStart
    } catch (error) {
      authHealth = {
        status: 'down',
        response_time_ms: Date.now() - startTime,
        last_check: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }

    // Determine overall status
    const allServices = [dbHealth, openaiHealth, authHealth]
    const overallStatus = allServices.every(s => s.status === 'up' || s.status === 'healthy') 
      ? 'healthy' 
      : allServices.some(s => s.status === 'up' || s.status === 'healthy')
      ? 'degraded'
      : 'unhealthy'

    const response: HealthCheckResponse = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      services: {
        database: {
          status: dbHealth.status === 'healthy' ? 'up' : 'down',
          response_time_ms: dbHealth.response_time_ms,
          last_check: dbHealth.timestamp,
          error: dbHealth.error
        },
        openai: openaiHealth,
        auth: authHealth,
      },
      version: '1.0.0',
      uptime: Date.now() - startTime
    }

    const statusCode = overallStatus === 'healthy' ? 200 : overallStatus === 'degraded' ? 206 : 503

    return NextResponse.json(response, { status: statusCode })

  } catch (error) {
    console.error('Health check error:', error)
    
    const response: HealthCheckResponse = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        database: {
          status: 'down',
          response_time_ms: Date.now() - startTime,
          last_check: new Date().toISOString(),
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        openai: {
          status: 'down',
          response_time_ms: 0,
          last_check: new Date().toISOString(),
          error: 'Health check failed'
        },
        auth: {
          status: 'down',
          response_time_ms: 0,
          last_check: new Date().toISOString(),
          error: 'Health check failed'
        },
      },
      version: '1.0.0',
      uptime: Date.now() - startTime
    }

    return NextResponse.json(response, { status: 503 })
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}
