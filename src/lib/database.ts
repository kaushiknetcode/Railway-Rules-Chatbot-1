import { supabase, supabaseAdmin } from './supabase'
import { RailwayRule, SearchQuery, SearchResult } from '@/types/railway-rules'

// Railway Rules Database Operations

export async function getRailwayRules(filters?: {
  document_types?: string[]
  priority_levels?: number[]
  limit?: number
  offset?: number
}) {
  try {
    let query = supabase
      .from('railway_rules')
      .select('*')
      .eq('status', 'active')
      .order('priority_level', { ascending: true })
      .order('created_at', { ascending: false })

    if (filters?.document_types && filters.document_types.length > 0) {
      query = query.in('document_type', filters.document_types)
    }

    if (filters?.priority_levels && filters.priority_levels.length > 0) {
      query = query.in('priority_level', filters.priority_levels)
    }

    if (filters?.offset) {
      query = query.range(filters.offset, (filters.offset + (filters.limit || 50)) - 1)
    } else if (filters?.limit) {
      query = query.limit(filters.limit)
    }

    const { data, error } = await query
    if (error) throw error
    return data
  } catch (error) {
    console.error('Error fetching railway rules:', error)
    throw error
  }
}

export async function searchRulesByVector(
  embedding: number[],
  options: {
    threshold?: number
    limit?: number
    priorityBoost?: number
    documentTypes?: string[]
  } = {}
): Promise<SearchResult[]> {
  try {
    const {
      threshold = 0.7,
      limit = 10,
      priorityBoost = 0.1
    } = options

    const { data, error } = await supabase.rpc('similarity_search_with_priority', {
      query_embedding: embedding,
      similarity_threshold: threshold,
      match_count: limit,
      priority_boost: priorityBoost,
    })

    if (error) throw error

    return data.map(item => ({
      rule: {
        id: item.id.toString(),
        document_type: item.document_type as any,
        rule_number: item.rule_number || undefined,
        chapter_name: item.chapter_name || undefined,
        full_text: item.full_text,
        chunk_text: item.chunk_text,
        chunk_number: 1,
        total_chunks: 1,
        priority_level: item.priority_level as any,
        status: 'active' as any,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        metadata: item.metadata,
      },
      similarity_score: item.similarity_score,
      relevance_score: item.boosted_score,
      matched_keywords: [], // Will be populated by search logic
    }))
  } catch (error) {
    console.error('Error searching rules by vector:', error)
    throw error
  }
}

export async function insertRailwayRule(rule: Omit<RailwayRule, 'id' | 'created_at' | 'updated_at'>) {
  try {
    const { data, error } = await supabaseAdmin
      .from('railway_rules')
      .insert({
        document_type: rule.document_type,
        volume: rule.volume,
        chapter_number: rule.chapter_number,
        chapter_name: rule.chapter_name,
        part_number: rule.part_number,
        part_name: rule.part_name,
        page_number: rule.page_number,
        serial_number: rule.serial_number,
        rule_number: rule.rule_number,
        sub_rule_number: rule.sub_rule_number,
        full_text: rule.full_text,
        chunk_text: rule.chunk_text,
        chunk_number: rule.chunk_number,
        total_chunks: rule.total_chunks,
        topic: rule.topic,
        question_patterns: rule.question_patterns,
        nature_of_power: rule.nature_of_power,
        authority_phod: rule.authority_phod,
        authority_drm: rule.authority_drm,
        authority_divisional: rule.authority_divisional,
        remarks: rule.remarks,
        notes: rule.notes,
        cpo_number: rule.cpo_number,
        rbe_number: rule.rbe_number,
        master_circular_number: rule.master_circular_number,
        master_circular_name: rule.master_circular_name,
        issue_date: rule.issue_date,
        subject: rule.subject,
        priority_level: rule.priority_level,
        status: rule.status,
        embedding: rule.embedding,
        keywords: rule.keywords,
        metadata: rule.metadata,
      })
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error inserting railway rule:', error)
    throw error
  }
}

export async function insertRailwayRules(rules: Omit<RailwayRule, 'id' | 'created_at' | 'updated_at'>[]) {
  try {
    const { data, error } = await supabaseAdmin
      .from('railway_rules')
      .insert(rules.map(rule => ({
        document_type: rule.document_type,
        volume: rule.volume,
        chapter_number: rule.chapter_number,
        chapter_name: rule.chapter_name,
        part_number: rule.part_number,
        part_name: rule.part_name,
        page_number: rule.page_number,
        serial_number: rule.serial_number,
        rule_number: rule.rule_number,
        sub_rule_number: rule.sub_rule_number,
        full_text: rule.full_text,
        chunk_text: rule.chunk_text,
        chunk_number: rule.chunk_number,
        total_chunks: rule.total_chunks,
        topic: rule.topic,
        question_patterns: rule.question_patterns,
        nature_of_power: rule.nature_of_power,
        authority_phod: rule.authority_phod,
        authority_drm: rule.authority_drm,
        authority_divisional: rule.authority_divisional,
        remarks: rule.remarks,
        notes: rule.notes,
        cpo_number: rule.cpo_number,
        rbe_number: rule.rbe_number,
        master_circular_number: rule.master_circular_number,
        master_circular_name: rule.master_circular_name,
        issue_date: rule.issue_date,
        subject: rule.subject,
        priority_level: rule.priority_level,
        status: rule.status,
        embedding: rule.embedding,
        keywords: rule.keywords,
        metadata: rule.metadata,
      })))
      .select()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error inserting railway rules:', error)
    throw error
  }
}

export async function logUserQuery(
  userId: string,
  query: string,
  response?: string,
  sources?: any[],
  processingTime?: number,
  confidenceScore?: number,
  sessionId?: string
) {
  try {
    const { data, error } = await supabase
      .from('user_queries')
      .insert({
        user_id: userId,
        query,
        response,
        sources,
        processing_time_ms: processingTime,
        confidence_score: confidenceScore,
        session_id: sessionId,
      })
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error logging user query:', error)
    throw error
  }
}

export async function getUserQueries(
  userId: string,
  options: {
    limit?: number
    offset?: number
    sessionId?: string
  } = {}
) {
  try {
    let query = supabase
      .from('user_queries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (options.sessionId) {
      query = query.eq('session_id', options.sessionId)
    }

    if (options.limit) {
      query = query.limit(options.limit)
    }

    if (options.offset) {
      query = query.range(options.offset, (options.offset + (options.limit || 50)) - 1)
    }

    const { data, error } = await query
    if (error) throw error
    return data
  } catch (error) {
    console.error('Error fetching user queries:', error)
    throw error
  }
}

export async function updateQueryFeedback(
  queryId: number,
  rating: number,
  comment?: string
) {
  try {
    const { data, error } = await supabase
      .from('user_queries')
      .update({
        feedback_rating: rating,
        feedback_comment: comment,
      })
      .eq('id', queryId)
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error updating query feedback:', error)
    throw error
  }
}

export async function getDocumentStats() {
  try {
    const { data, error } = await supabase
      .from('railway_rules')
      .select('document_type, priority_level')
      .eq('status', 'active')

    if (error) throw error

    const stats = data.reduce((acc, rule) => {
      const key = rule.document_type
      if (!acc[key]) {
        acc[key] = {
          document_type: key,
          count: 0,
          priority_level: rule.priority_level,
        }
      }
      acc[key].count++
      return acc
    }, {} as Record<string, { document_type: string; count: number; priority_level: number }>)

    return Object.values(stats)
  } catch (error) {
    console.error('Error getting document stats:', error)
    throw error
  }
}

export async function logUpdateHistory(
  documentType: string,
  fileName: string,
  uploadedBy: string,
  rowsProcessed: number,
  vectorsGenerated: number,
  processingTime: number,
  status: string = 'completed',
  errorDetails?: string,
  metadata?: any
) {
  try {
    const { data, error } = await supabaseAdmin
      .from('update_history')
      .insert({
        document_type: documentType,
        file_name: fileName,
        uploaded_by: uploadedBy,
        rows_processed: rowsProcessed,
        vectors_generated: vectorsGenerated,
        processing_time_ms: processingTime,
        status,
        error_details: errorDetails,
        metadata,
      })
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error logging update history:', error)
    throw error
  }
}

export async function getUpdateHistory(limit: number = 50) {
  try {
    const { data, error } = await supabase
      .from('update_history')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error fetching update history:', error)
    throw error
  }
}

// Health check function
export async function checkDatabaseHealth() {
  try {
    const startTime = Date.now()
    
    // Test basic connectivity
    const { data, error } = await supabase
      .from('railway_rules')
      .select('count(*)')
      .limit(1)

    const responseTime = Date.now() - startTime

    if (error) throw error

    return {
      status: 'healthy',
      response_time_ms: responseTime,
      total_rules: data?.[0]?.count || 0,
      timestamp: new Date().toISOString(),
    }
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    }
  }
}
