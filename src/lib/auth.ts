import { supabase, supabaseAdmin } from './supabase'
import { User, AuthResponse, RateLimitInfo } from '@/types/auth'

// Authentication helper functions
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error) throw error
    
    if (!user) return null
    
    // Get additional user data from profiles if needed
    return {
      id: user.id,
      email: user.email!,
      full_name: user.user_metadata?.full_name || '',
      avatar_url: user.user_metadata?.avatar_url || '',
      role: user.user_metadata?.role || 'user',
      is_active: true,
      daily_question_limit: user.user_metadata?.daily_question_limit || 20,
      questions_used_today: 0, // Will be fetched separately
      created_at: user.created_at,
      updated_at: user.updated_at || user.created_at,
    }
  } catch (error) {
    console.error('Error getting current user:', error)
    return null
  }
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResponse> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    
    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }
    
    const user = await getCurrentUser()
    
    return {
      success: true,
      user: user || undefined,
      session: data.session ? {
        user: user!,
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_at: data.session.expires_at || 0,
      } : undefined,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Authentication failed',
    }
  }
}

export async function signUpWithEmail(
  email: string, 
  password: string, 
  fullName?: string
): Promise<AuthResponse> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: 'user',
          daily_question_limit: 20,
        },
      },
    })
    
    if (error) {
      return {
        success: false,
        error: error.message,
      }
    }
    
    return {
      success: true,
      user: data.user ? {
        id: data.user.id,
        email: data.user.email!,
        full_name: fullName || '',
        avatar_url: '',
        role: 'user',
        is_active: true,
        daily_question_limit: 20,
        questions_used_today: 0,
        created_at: data.user.created_at,
        updated_at: data.user.created_at,
      } : undefined,
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Registration failed',
    }
  }
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

// Rate limiting functions
export async function checkUserRateLimit(userId: string): Promise<RateLimitInfo> {
  try {
    const { data, error } = await supabase.rpc('check_user_rate_limit', {
      p_user_id: userId
    })
    
    if (error) throw error
    
    const result = data[0]
    const now = new Date()
    const tomorrow = new Date(now)
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(0, 0, 0, 0)
    
    return {
      daily_limit: result.daily_limit,
      used_today: result.queries_used,
      remaining: result.queries_remaining,
      reset_time: tomorrow.toISOString(),
      is_exceeded: !result.can_query,
    }
  } catch (error) {
    console.error('Error checking rate limit:', error)
    // Return safe defaults on error
    return {
      daily_limit: 20,
      used_today: 20,
      remaining: 0,
      reset_time: new Date().toISOString(),
      is_exceeded: true,
    }
  }
}

export async function incrementUserQueryCount(userId: string): Promise<void> {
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

// Admin functions
export async function updateUserDailyLimit(
  userId: string, 
  newLimit: number
): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin
      .from('user_daily_limits')
      .upsert({
        user_id: userId,
        date: new Date().toISOString().split('T')[0],
        daily_limit: newLimit,
        updated_at: new Date().toISOString(),
      })
    
    if (error) throw error
    return true
  } catch (error) {
    console.error('Error updating user daily limit:', error)
    return false
  }
}

export async function getUserAnalytics(
  startDate?: string,
  endDate?: string
) {
  try {
    const { data, error } = await supabaseAdmin.rpc('get_user_analytics', {
      start_date: startDate,
      end_date: endDate,
    })
    
    if (error) throw error
    return data[0]
  } catch (error) {
    console.error('Error getting user analytics:', error)
    return {
      total_users: 0,
      active_users: 0,
      total_queries: 0,
      avg_confidence: 0,
      avg_processing_time: 0,
    }
  }
}

// Session management
export function onAuthStateChange(callback: (user: User | null) => void) {
  return supabase.auth.onAuthStateChange(async (event, session) => {
    if (session?.user) {
      const user = await getCurrentUser()
      callback(user)
    } else {
      callback(null)
    }
  })
}

// Utility functions
export function isAdmin(user: User | null): boolean {
  return user?.role === 'admin'
}

export function isModerator(user: User | null): boolean {
  return user?.role === 'moderator' || user?.role === 'admin'
}

export async function requireAuth(): Promise<User> {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Authentication required')
  }
  return user
}

export async function requireAdmin(): Promise<User> {
  const user = await requireAuth()
  if (!isAdmin(user)) {
    throw new Error('Admin access required')
  }
  return user
}
