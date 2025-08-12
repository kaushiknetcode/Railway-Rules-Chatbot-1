import { supabase } from './supabase'
import { RateLimitInfo } from '@/types/auth'

export class RateLimitManager {
  private defaultDailyLimit: number

  constructor(defaultLimit: number = 20) {
    this.defaultDailyLimit = defaultLimit
  }

  // Check if user can make a query
  async checkRateLimit(userId: string): Promise<RateLimitInfo> {
    try {
      const { data, error } = await supabase.rpc('check_user_rate_limit', {
        p_user_id: userId
      })

      if (error) throw error

      const result = data[0]
      if (!result) {
        // Create initial record if doesn't exist
        await this.initializeUserLimit(userId)
        return {
          daily_limit: this.defaultDailyLimit,
          used_today: 0,
          remaining: this.defaultDailyLimit,
          reset_time: this.getNextResetTime(),
          is_exceeded: false,
        }
      }

      return {
        daily_limit: result.daily_limit,
        used_today: result.queries_used,
        remaining: result.queries_remaining,
        reset_time: this.getNextResetTime(),
        is_exceeded: !result.can_query,
      }
    } catch (error) {
      console.error('Error checking rate limit:', error)
      // Return safe defaults on error
      return {
        daily_limit: this.defaultDailyLimit,
        used_today: this.defaultDailyLimit,
        remaining: 0,
        reset_time: this.getNextResetTime(),
        is_exceeded: true,
      }
    }
  }

  // Increment user's query count
  async incrementQueryCount(userId: string): Promise<void> {
    try {
      const { error } = await supabase.rpc('increment_user_query_count', {
        p_user_id: userId
      })

      if (error) throw error
    } catch (error) {
      console.error('Error incrementing query count:', error)
      throw error
    }
  }

  // Initialize user's daily limit record
  private async initializeUserLimit(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('user_daily_limits')
        .insert({
          user_id: userId,
          date: new Date().toISOString().split('T')[0],
          query_count: 0,
          daily_limit: this.defaultDailyLimit,
        })

      if (error && !error.message.includes('duplicate key')) {
        throw error
      }
    } catch (error) {
      console.error('Error initializing user limit:', error)
    }
  }

  // Get next reset time (midnight)
  private getNextResetTime(): string {
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(0, 0, 0, 0)
    return tomorrow.toISOString()
  }

  // Admin function: Update user's daily limit
  async updateUserDailyLimit(
    userId: string,
    newLimit: number,
    adminUserId: string
  ): Promise<boolean> {
    try {
      const today = new Date().toISOString().split('T')[0]
      
      const { error } = await supabase
        .from('user_daily_limits')
        .upsert({
          user_id: userId,
          date: today,
          daily_limit: newLimit,
          updated_at: new Date().toISOString(),
        })

      if (error) throw error

      // Log the admin action
      console.log(`Admin ${adminUserId} updated daily limit for user ${userId} to ${newLimit}`)
      
      return true
    } catch (error) {
      console.error('Error updating user daily limit:', error)
      return false
    }
  }

  // Get rate limit statistics for admin dashboard
  async getRateLimitStats(
    startDate?: string,
    endDate?: string
  ): Promise<{
    totalUsers: number
    usersAtLimit: number
    averageQueriesPerUser: number
    peakUsageDay: string
    limitDistribution: { limit: number; userCount: number }[]
  }> {
    try {
      const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      const end = endDate || new Date().toISOString().split('T')[0]

      const { data, error } = await supabase
        .from('user_daily_limits')
        .select('*')
        .gte('date', start)
        .lte('date', end)

      if (error) throw error

      if (!data || data.length === 0) {
        return {
          totalUsers: 0,
          usersAtLimit: 0,
          averageQueriesPerUser: 0,
          peakUsageDay: start,
          limitDistribution: []
        }
      }

      // Calculate statistics
      const uniqueUsers = new Set(data.map(record => record.user_id)).size
      const usersAtLimit = data.filter(record => record.query_count >= record.daily_limit).length
      const totalQueries = data.reduce((sum, record) => sum + record.query_count, 0)
      const averageQueriesPerUser = totalQueries / uniqueUsers

      // Find peak usage day
      const dailyUsage = data.reduce((acc, record) => {
        acc[record.date] = (acc[record.date] || 0) + record.query_count
        return acc
      }, {} as Record<string, number>)

      const peakUsageDay = Object.entries(dailyUsage)
        .sort(([,a], [,b]) => b - a)[0]?.[0] || start

      // Limit distribution
      const limitGroups = data.reduce((acc, record) => {
        acc[record.daily_limit] = (acc[record.daily_limit] || 0) + 1
        return acc
      }, {} as Record<number, number>)

      const limitDistribution = Object.entries(limitGroups)
        .map(([limit, count]) => ({ limit: parseInt(limit), userCount: count }))
        .sort((a, b) => a.limit - b.limit)

      return {
        totalUsers: uniqueUsers,
        usersAtLimit,
        averageQueriesPerUser: Math.round(averageQueriesPerUser * 100) / 100,
        peakUsageDay,
        limitDistribution
      }
    } catch (error) {
      console.error('Error getting rate limit stats:', error)
      return {
        totalUsers: 0,
        usersAtLimit: 0,
        averageQueriesPerUser: 0,
        peakUsageDay: startDate || new Date().toISOString().split('T')[0],
        limitDistribution: []
      }
    }
  }

  // Reset all user limits (admin function for new day)
  async resetDailyLimits(): Promise<{ resetCount: number }> {
    try {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      const yesterdayStr = yesterday.toISOString().split('T')[0]

      // This function would typically be run by a cron job
      // For manual reset, we can clear old records
      const { data, error } = await supabase
        .from('user_daily_limits')
        .delete()
        .lt('date', yesterdayStr)

      if (error) throw error

      return { resetCount: data?.length || 0 }
    } catch (error) {
      console.error('Error resetting daily limits:', error)
      return { resetCount: 0 }
    }
  }

  // Bulk update limits for multiple users
  async bulkUpdateLimits(
    updates: Array<{ userId: string; newLimit: number }>,
    adminUserId: string
  ): Promise<{ successCount: number; errorCount: number; errors: string[] }> {
    let successCount = 0
    let errorCount = 0
    const errors: string[] = []

    for (const update of updates) {
      try {
        const success = await this.updateUserDailyLimit(
          update.userId,
          update.newLimit,
          adminUserId
        )
        
        if (success) {
          successCount++
        } else {
          errorCount++
          errors.push(`Failed to update limit for user ${update.userId}`)
        }
      } catch (error) {
        errorCount++
        errors.push(`Error updating user ${update.userId}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    return { successCount, errorCount, errors }
  }
}
