'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import FileUpload from '@/components/admin/FileUpload'
import AnalyticsDashboard from '@/components/admin/AnalyticsDashboard'
import { useAuth } from '@/hooks/useAuth'
import { 
  Users, 
  Upload, 
  BarChart3, 
  Settings, 
  FileText,
  Database,
  Activity,
  Shield,
  AlertCircle,
  CheckCircle,
  Loader2
} from 'lucide-react'

export default function AdminPage() {
  const { user, userProfile, isLoading } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [systemStats, setSystemStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalQueries: 0,
    avgResponseTime: 0,
    totalRules: 0,
    lastUpdate: 'Loading...'
  })

  useEffect(() => {
    if (user && userProfile?.is_admin) {
      loadSystemStats()
    }
  }, [user, userProfile])

  const loadSystemStats = async () => {
    try {
      const response = await fetch('/api/admin/analytics?period=7')
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setSystemStats({
            totalUsers: data.data.rate_limit_stats?.total_users || 0,
            activeUsers: data.data.unique_users || 0,
            totalQueries: data.data.total_queries || 0,
            avgResponseTime: data.data.avg_response_time || 0,
            totalRules: data.data.system_health?.total_rules || 0,
            lastUpdate: data.data.system_health?.last_update || 'No updates yet'
          })
        }
      }
    } catch (error) {
      console.error('Error loading system stats:', error)
    }
  }

  // Check admin access
  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-railway-blue mx-auto mb-4" />
            <p className="text-muted-foreground">Loading admin dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-4 w-4" />
              <span>Please log in to access the admin dashboard.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!userProfile?.is_admin) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-red-600">
              <Shield className="h-4 w-4" />
              <span>Admin access required. Contact an administrator for access.</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-railway-blue">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Manage users, upload rule updates, and monitor system performance
        </p>
      </div>

      {/* Navigation Tabs */}
      <div className="mb-6 flex space-x-1 rounded-lg bg-muted p-1">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'upload', label: 'Upload Rules', icon: Upload },
          { id: 'analytics', label: 'Analytics', icon: Activity },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center space-x-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-railway-blue shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{systemStats.totalUsers}</div>
                <p className="text-xs text-muted-foreground">
                  Registered users
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{systemStats.activeUsers}</div>
                <p className="text-xs text-muted-foreground">
                  Active today
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Queries</CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{systemStats.totalQueries}</div>
                <p className="text-xs text-muted-foreground">
                  Questions asked
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Rules Database</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{systemStats.totalRules}</div>
                <p className="text-xs text-muted-foreground">
                  Rules indexed
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>System Status</CardTitle>
              <CardDescription>Current system configuration and status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Database Connection</span>
                  <span className="text-sm text-muted-foreground">Not configured</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">OpenAI API</span>
                  <span className="text-sm text-muted-foreground">Not configured</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Last Rule Update</span>
                  <span className="text-sm text-muted-foreground">{systemStats.lastUpdate}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Vector Database</span>
                  <span className="text-sm text-muted-foreground">Not initialized</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <Card>
          <CardHeader>
            <CardTitle>User Management</CardTitle>
            <CardDescription>
              Manage user accounts and daily question limits
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <Users className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">No Users Yet</h3>
              <p className="text-muted-foreground">
                User management will be available after authentication is set up
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Tab */}
      {activeTab === 'upload' && (
        <FileUpload />
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <AnalyticsDashboard />
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <Card>
          <CardHeader>
            <CardTitle>System Settings</CardTitle>
            <CardDescription>
              Configure system parameters and limits
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Default Daily Question Limit</label>
                <Input 
                  type="number" 
                  defaultValue="20" 
                  className="mt-1"
                  placeholder="Questions per day per user"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">System Maintenance Mode</label>
                <div className="mt-2">
                  <Button variant="outline" size="sm">
                    <Shield className="mr-2 h-4 w-4" />
                    Enable Maintenance Mode
                  </Button>
                </div>
              </div>

              <div className="pt-4">
                <Button variant="railway">
                  Save Settings
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
