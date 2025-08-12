// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database'

// Get environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// Validate required environment variables
if (!supabaseUrl) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL environment variable')
}

if (!supabaseAnonKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable')
}

// Client-side Supabase client (for auth and general queries)
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
})

// Function to get admin client (lazy initialization)
export function getSupabaseAdmin() {
  if (!supabaseServiceKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable. This is required for admin operations.')
  }
  
  return createClient<Database>(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })
}

// Helper functions for common operations
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  return user
}

export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
  return data
}

export async function signUpWithEmail(email: string, password: string, fullName?: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
      },
    },
  })
  if (error) throw error
  return data
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

// Database helper functions
export async function getRailwayRules(filters?: {
  document_types?: string[]
  priority_levels?: number[]
  limit?: number
}) {
  let query = supabase
    .from('railway_rules')
    .select('*')
    .eq('status', 'active')
    .order('priority_level', { ascending: true })

  if (filters?.document_types) {
    query = query.in('document_type', filters.document_types)
  }

  if (filters?.priority_levels) {
    query = query.in('priority_level', filters.priority_levels)
  }

  if (filters?.limit) {
    query = query.limit(filters.limit)
  }

  const { data, error } = await query
  if (error) throw error
  return data
}

export async function searchRulesByVector(
  embedding: number[],
  threshold: number = 0.7,
  limit: number = 10
) {
  const { data, error } = await supabase.rpc('search_rules_by_similarity', {
    query_embedding: embedding,
    similarity_threshold: threshold,
    match_count: limit,
  })

  if (error) throw error
  return data
}

export async function logUserQuery(
  userId: string,
  query: string,
  response: string,
  sources: any[],
  processingTime: number
) {
  const { data, error } = await supabase
    .from('user_queries')
    .insert({
      user_id: userId,
      query,
      response,
      sources,
      processing_time_ms: processingTime,
    })

  if (error) throw error
  return data
}

export async function getUserQueryCount(userId: string, date: string) {
  const { count, error } = await supabase
    .from('user_queries')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', `${date}T00:00:00.000Z`)
    .lt('created_at', `${date}T23:59:59.999Z`)

  if (error) throw error
  return count || 0
}