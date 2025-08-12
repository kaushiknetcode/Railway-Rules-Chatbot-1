import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin, getUserAnalytics } from '@/lib/auth'
import { RateLimitManager } from '@/lib/rate-limiting'
import { getDocumentStats, getUpdateHistory } from '@/lib/database'
import { supabase } from '@/lib/supabase'
import { AnalyticsApiResponse } from '@/types/api'

const rateLimitManager = new RateLimitManager()

export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const adminUser = await requireAdmin()

    const url = new URL(request.url)
    const startDate = url.searchParams.get('startDate')
    const endDate = url.searchParams.get('endDate')
    const period = url.searchParams.get('period') || '30' // days

    // Calculate date range if not provided
    const end = endDate || new Date().toISOString().split('T')[0]
    const start = startDate || new Date(Date.now() - parseInt(period) * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    // Gather analytics data
    const [
      userAnalytics,
      rateLimitStats,
      documentStats,
      updateHistory
    ] = await Promise.all([
      getUserAnalytics(start, end),
      rateLimitManager.getRateLimitStats(start, end),
      getDocumentStats(),
      getUpdateHistory(20)
    ])

    // Get top queries from user_queries table
    const { data: topQueries, error: queriesError } = await supabase
      .from('user_queries')
      .select('query, created_at')
      .gte('created_at', `${start}T00:00:00.000Z`)
      .lte('created_at', `${end}T23:59:59.999Z`)
      .order('created_at', { ascending: false })
      .limit(100)

    if (queriesError) {
      console.error('Error fetching top queries:', queriesError)
    }

    // Analyze query patterns
    const queryPatterns = analyzeQueryPatterns(topQueries || [])

    // Calculate success rate (queries with confidence > 0.7)
    const { data: confidenceData, error: confidenceError } = await supabase
      .from('user_queries')
      .select('confidence_score')
      .gte('created_at', `${start}T00:00:00.000Z`)
      .lte('created_at', `${end}T23:59:59.999Z`)
      .not('confidence_score', 'is', null)

    const successRate = confidenceData && confidenceData.length > 0
      ? confidenceData.filter(q => (q.confidence_score || 0) > 0.7).length / confidenceData.length
      : 0

    const response = {
      success: true,
      data: {
        // User metrics
        total_queries: userAnalytics?.total_queries || 0,
        unique_users: userAnalytics?.active_users || 0,
        avg_response_time: userAnalytics?.avg_processing_time || 0,
        success_rate: Math.round(successRate * 100) / 100,

        // Top queries
        top_queries: queryPatterns.topQueries.map(q => q.query),

        // Document usage
        document_usage: documentStats.map(stat => ({
          document_type: stat.document_type,
          query_count: 0,
          success_rate: successRate,
        })),

        // Rate limiting stats
        rate_limit_stats: {
          total_users: rateLimitStats?.totalUsers || 0,
          users_at_limit: rateLimitStats?.usersAtLimit || 0,
          average_queries_per_user: rateLimitStats?.averageQueriesPerUser || 0,
          peak_usage_day: rateLimitStats?.peakUsageDay || '',
        },

        // System health
        system_health: {
          database_status: 'healthy',
          total_rules: documentStats.reduce((sum, stat) => sum + (stat.count || 0), 0),
          last_update: updateHistory[0]?.created_at || 'No updates yet',
          vector_index_status: 'active',
        },

        // Time period
        period: {
          start_date: start,
          end_date: end,
          days: Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (24 * 60 * 60 * 1000))
        }
      },
      timestamp: new Date().toISOString(),
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Analytics API error:', error)
    
    const errorMessage = error instanceof Error ? error.message : 'Internal server error'
    
    if (errorMessage.includes('Admin access required')) {
      return NextResponse.json({
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      }, { status: 403 })
    }

    return NextResponse.json({
      success: false,
      error: errorMessage,
      timestamp: new Date().toISOString(),
    }, { status: 500 })
  }
}

// Analyze query patterns for insights
function analyzeQueryPatterns(queries: Array<{ query: string; created_at: string }>) {
  const queryFrequency: Record<string, number> = {}
  const categories: Record<string, number> = {
    'leave': 0,
    'pension': 0,
    'salary': 0,
    'pass': 0,
    'discipline': 0,
    'promotion': 0,
    'transfer': 0,
    'other': 0
  }

  queries.forEach(({ query }) => {
    const lowerQuery = query.toLowerCase()
    
    // Count exact queries
    queryFrequency[query] = (queryFrequency[query] || 0) + 1
    
    // Categorize queries
    if (lowerQuery.includes('leave') || lowerQuery.includes('casual') || lowerQuery.includes('medical')) {
      categories.leave++
    } else if (lowerQuery.includes('pension') || lowerQuery.includes('retirement')) {
      categories.pension++
    } else if (lowerQuery.includes('salary') || lowerQuery.includes('pay') || lowerQuery.includes('allowance')) {
      categories.salary++
    } else if (lowerQuery.includes('pass') || lowerQuery.includes('ticket')) {
      categories.pass++
    } else if (lowerQuery.includes('discipline') || lowerQuery.includes('penalty')) {
      categories.discipline++
    } else if (lowerQuery.includes('promotion') || lowerQuery.includes('advance')) {
      categories.promotion++
    } else if (lowerQuery.includes('transfer') || lowerQuery.includes('posting')) {
      categories.transfer++
    } else {
      categories.other++
    }
  })

  // Get top queries
  const topQueries = Object.entries(queryFrequency)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([query, count]) => ({ query, count }))

  return {
    topQueries,
    categories,
    totalQueries: queries.length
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
