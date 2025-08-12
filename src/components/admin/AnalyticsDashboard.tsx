'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { BarChart3, Users, MessageSquare, Clock, Database, RefreshCw, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AnalyticsData {
  total_queries: number
  unique_users: number
  avg_response_time: number
  success_rate: number
  top_queries: string[]
  document_usage: Array<{
    document_type: string
    query_count: number
    success_rate: number
  }>
  rate_limit_stats: {
    total_users: number
    users_at_limit: number
    average_queries_per_user: number
    peak_usage_day: string
  }
  system_health: {
    database_status: string
    total_rules: number
    last_update: string
    vector_index_status: string
  }
  period: {
    start_date: string
    end_date: string
    days: number
  }
}

export default function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [period, setPeriod] = useState('30') // days

  useEffect(() => {
    loadAnalytics()
  }, [period])

  const loadAnalytics = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const response = await fetch(`/api/admin/analytics?period=${period}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load analytics')
      }

      if (data.success) {
        setAnalytics(data.data)
      } else {
        throw new Error(data.error || 'Analytics request failed')
      }
    } catch (error) {
      console.error('Error loading analytics:', error)
      setError(error instanceof Error ? error.message : 'Failed to load analytics')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 animate-spin" />
          <span>Loading analytics...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-2 text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span>Error: {error}</span>
            <Button variant="outline" size="sm" onClick={loadAnalytics} className="ml-auto">
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!analytics) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">No analytics data available</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Period:</span>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="border rounded px-3 py-1 text-sm"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
          <Button variant="outline" size="sm" onClick={loadAnalytics}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.total_queries}</div>
            <p className="text-xs text-muted-foreground">
              Last {analytics.period.days} days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.unique_users}</div>
            <p className="text-xs text-muted-foreground">
              Unique users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.avg_response_time}ms</div>
            <p className="text-xs text-muted-foreground">
              Average processing
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(analytics.success_rate * 100)}%</div>
            <p className="text-xs text-muted-foreground">
              High confidence responses
            </p>
          </CardContent>
        </Card>
      </div>

      {/* System Health */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            System Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className={cn(
                "inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium mb-2",
                analytics.system_health.database_status === 'healthy' 
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              )}>
                {analytics.system_health.database_status === 'healthy' ? (
                  <CheckCircle className="h-3 w-3" />
                ) : (
                  <AlertCircle className="h-3 w-3" />
                )}
                Database {analytics.system_health.database_status}
              </div>
              <p className="text-lg font-bold">{analytics.system_health.total_rules}</p>
              <p className="text-xs text-muted-foreground">Total Rules</p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <div className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium mb-2 bg-blue-100 text-blue-700">
                <CheckCircle className="h-3 w-3" />
                Vector Index Active
              </div>
              <p className="text-lg font-bold">{analytics.rate_limit_stats.total_users}</p>
              <p className="text-xs text-muted-foreground">Registered Users</p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <div className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium mb-2 bg-yellow-100 text-yellow-700">
                <Clock className="h-3 w-3" />
                Rate Limiting
              </div>
              <p className="text-lg font-bold">{analytics.rate_limit_stats.users_at_limit}</p>
              <p className="text-xs text-muted-foreground">Users at Limit</p>
            </div>

            <div className="text-center p-4 border rounded-lg">
              <div className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium mb-2 bg-green-100 text-green-700">
                <TrendingUp className="h-3 w-3" />
                Last Update
              </div>
              <p className="text-sm font-medium">{analytics.system_health.last_update}</p>
              <p className="text-xs text-muted-foreground">Data Refresh</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Queries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Queries</CardTitle>
            <CardDescription>Most frequently asked questions</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.top_queries.length > 0 ? (
              <div className="space-y-2">
                {analytics.top_queries.slice(0, 10).map((query, index) => (
                  <div key={index} className="flex items-center justify-between p-2 border rounded">
                    <span className="text-sm truncate flex-1">{query}</span>
                    <span className="text-xs text-muted-foreground ml-2">#{index + 1}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No queries yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Document Usage</CardTitle>
            <CardDescription>Usage by document type</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.document_usage.length > 0 ? (
              <div className="space-y-3">
                {analytics.document_usage.map((doc, index) => (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{doc.document_type}</span>
                      <span className="text-muted-foreground">{doc.query_count} queries</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-railway-blue h-2 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${analytics.total_queries > 0 ? (doc.query_count / analytics.total_queries) * 100 : 0}%` 
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No document usage data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rate Limiting Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Rate Limiting Overview</CardTitle>
          <CardDescription>User activity and limits</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <p className="text-2xl font-bold text-railway-blue">{analytics.rate_limit_stats.average_queries_per_user.toFixed(1)}</p>
              <p className="text-sm text-muted-foreground">Avg Queries/User</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <p className="text-2xl font-bold text-railway-orange">{analytics.rate_limit_stats.users_at_limit}</p>
              <p className="text-sm text-muted-foreground">Users at Daily Limit</p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <p className="text-2xl font-bold text-green-600">
                {Math.round((1 - analytics.rate_limit_stats.users_at_limit / Math.max(analytics.rate_limit_stats.total_users, 1)) * 100)}%
              </p>
              <p className="text-sm text-muted-foreground">Users Within Limit</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
