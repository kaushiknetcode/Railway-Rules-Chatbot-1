// Supabase Database Types
// Auto-generated types for database schema

export interface Database {
  public: {
    Tables: {
      railway_rules: {
        Row: {
          id: number
          document_type: string
          volume: string | null
          chapter_number: string | null
          chapter_name: string | null
          part_number: string | null
          part_name: string | null
          page_number: string | null
          serial_number: string | null
          rule_number: string | null
          sub_rule_number: string | null
          full_text: string
          chunk_text: string
          chunk_number: number
          total_chunks: number
          topic: string | null
          question_patterns: string[] | null
          nature_of_power: string | null
          authority_phod: string | null
          authority_drm: string | null
          authority_divisional: string | null
          remarks: string | null
          notes: string | null
          cpo_number: string | null
          rbe_number: string | null
          master_circular_number: string | null
          master_circular_name: string | null
          issue_date: string | null
          subject: string | null
          priority_level: number
          status: string
          embedding: number[] | null
          keywords: string[] | null
          metadata: any | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: number
          document_type: string
          volume?: string | null
          chapter_number?: string | null
          chapter_name?: string | null
          part_number?: string | null
          part_name?: string | null
          page_number?: string | null
          serial_number?: string | null
          rule_number?: string | null
          sub_rule_number?: string | null
          full_text: string
          chunk_text: string
          chunk_number?: number
          total_chunks?: number
          topic?: string | null
          question_patterns?: string[] | null
          nature_of_power?: string | null
          authority_phod?: string | null
          authority_drm?: string | null
          authority_divisional?: string | null
          remarks?: string | null
          notes?: string | null
          cpo_number?: string | null
          rbe_number?: string | null
          master_circular_number?: string | null
          master_circular_name?: string | null
          issue_date?: string | null
          subject?: string | null
          priority_level?: number
          status?: string
          embedding?: number[] | null
          keywords?: string[] | null
          metadata?: any | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: number
          document_type?: string
          volume?: string | null
          chapter_number?: string | null
          chapter_name?: string | null
          part_number?: string | null
          part_name?: string | null
          page_number?: string | null
          serial_number?: string | null
          rule_number?: string | null
          sub_rule_number?: string | null
          full_text?: string
          chunk_text?: string
          chunk_number?: number
          total_chunks?: number
          topic?: string | null
          question_patterns?: string[] | null
          nature_of_power?: string | null
          authority_phod?: string | null
          authority_drm?: string | null
          authority_divisional?: string | null
          remarks?: string | null
          notes?: string | null
          cpo_number?: string | null
          rbe_number?: string | null
          master_circular_number?: string | null
          master_circular_name?: string | null
          issue_date?: string | null
          subject?: string | null
          priority_level?: number
          status?: string
          embedding?: number[] | null
          keywords?: string[] | null
          metadata?: any | null
          created_at?: string
          updated_at?: string
        }
      }
      user_queries: {
        Row: {
          id: number
          user_id: string
          query: string
          response: string | null
          sources: any | null
          confidence_score: number | null
          processing_time_ms: number | null
          feedback_rating: number | null
          feedback_comment: string | null
          session_id: string | null
          created_at: string
        }
        Insert: {
          id?: number
          user_id: string
          query: string
          response?: string | null
          sources?: any | null
          confidence_score?: number | null
          processing_time_ms?: number | null
          feedback_rating?: number | null
          feedback_comment?: string | null
          session_id?: string | null
          created_at?: string
        }
        Update: {
          id?: number
          user_id?: string
          query?: string
          response?: string | null
          sources?: any | null
          confidence_score?: number | null
          processing_time_ms?: number | null
          feedback_rating?: number | null
          feedback_comment?: string | null
          session_id?: string | null
          created_at?: string
        }
      }
      user_daily_limits: {
        Row: {
          id: number
          user_id: string
          date: string
          query_count: number
          daily_limit: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: number
          user_id: string
          date?: string
          query_count?: number
          daily_limit?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: number
          user_id?: string
          date?: string
          query_count?: number
          daily_limit?: number
          created_at?: string
          updated_at?: string
        }
      }
      update_history: {
        Row: {
          id: number
          document_type: string
          file_name: string | null
          uploaded_by: string | null
          rows_processed: number | null
          vectors_generated: number | null
          processing_time_ms: number | null
          status: string
          error_details: string | null
          metadata: any | null
          created_at: string
        }
        Insert: {
          id?: number
          document_type: string
          file_name?: string | null
          uploaded_by?: string | null
          rows_processed?: number | null
          vectors_generated?: number | null
          processing_time_ms?: number | null
          status?: string
          error_details?: string | null
          metadata?: any | null
          created_at?: string
        }
        Update: {
          id?: number
          document_type?: string
          file_name?: string | null
          uploaded_by?: string | null
          rows_processed?: number | null
          vectors_generated?: number | null
          processing_time_ms?: number | null
          status?: string
          error_details?: string | null
          metadata?: any | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      similarity_search_with_priority: {
        Args: {
          query_embedding: number[]
          similarity_threshold?: number
          match_count?: number
          priority_boost?: number
        }
        Returns: {
          id: number
          document_type: string
          rule_number: string | null
          chapter_name: string | null
          chunk_text: string
          full_text: string
          priority_level: number
          similarity_score: number
          boosted_score: number
          metadata: any | null
        }[]
      }
      check_user_rate_limit: {
        Args: {
          p_user_id: string
        }
        Returns: {
          can_query: boolean
          queries_used: number
          daily_limit: number
          queries_remaining: number
        }[]
      }
      increment_user_query_count: {
        Args: {
          p_user_id: string
        }
        Returns: void
      }
      get_user_analytics: {
        Args: {
          start_date?: string
          end_date?: string
        }
        Returns: {
          total_users: number
          active_users: number
          total_queries: number
          avg_confidence: number
          avg_processing_time: number
        }[]
      }
      cleanup_old_data: {
        Args: {
          days_to_keep?: number
        }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
