// Railway Rules Data Models

export interface RailwayRule {
  id: string;
  
  // Document identification
  document_type: DocumentType;
  
  // Hierarchical structure (flexible for different document types)
  volume?: string;
  chapter_number?: string;
  chapter_name?: string;
  part_number?: string;
  part_name?: string;
  page_number?: string;
  serial_number?: string;
  
  // Rule identification (supports alphanumeric like 103A)
  rule_number?: string;
  sub_rule_number?: string;
  
  // Content
  full_text: string;
  chunk_text: string;
  chunk_number: number;
  total_chunks: number;
  
  // Special fields for different document types
  topic?: string; // for Basic Rules
  question_patterns?: string[]; // for Basic Rules
  nature_of_power?: string; // for SOP
  authority_phod?: string; // for SOP  
  authority_drm?: string; // for SOP
  authority_divisional?: string; // for SOP
  remarks?: string;
  notes?: string;
  
  // CPO/Master Circular specific
  cpo_number?: string;
  rbe_number?: string;
  master_circular_number?: string;
  master_circular_name?: string;
  issue_date?: string;
  subject?: string;
  
  // Priority system (1=highest priority)
  priority_level: PriorityLevel;
  status: RuleStatus;
  
  // AI and search fields
  embedding?: number[];
  keywords?: string[];
  
  // Metadata and timestamps
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export type DocumentType = 
  | 'BASIC_RULE'
  | 'CPO_CIRCULAR' 
  | 'MASTER_CIRCULAR'
  | 'IREC'
  | 'IREM'
  | 'DAR'
  | 'PENSION_RULES'
  | 'PASS_RULES'
  | 'MODEL_SOP';

export type PriorityLevel = 1 | 2 | 3 | 4;

export type RuleStatus = 'active' | 'inactive' | 'archived';

// Excel Processing Types
export interface ExcelProcessingConfig {
  documentType: DocumentType;
  priorityLevel: PriorityLevel;
  columnMappings: ColumnMapping;
  chunkingConfig: ChunkingConfig;
}

export interface ColumnMapping {
  [key: string]: string; // Maps Excel column names to our data model fields
}

export interface ChunkingConfig {
  size: number;
  overlap: number;
  preserveStructure: boolean;
}

// Search and RAG Types
export interface SearchQuery {
  query: string;
  filters?: SearchFilters;
  limit?: number;
  threshold?: number;
}

export interface SearchFilters {
  document_types?: DocumentType[];
  priority_levels?: PriorityLevel[];
  rule_numbers?: string[];
  date_range?: {
    start: string;
    end: string;
  };
}

export interface SearchResult {
  rule: RailwayRule;
  similarity_score: number;
  relevance_score: number;
  matched_keywords: string[];
}

export interface RAGResponse {
  answer: string;
  sources: SearchResult[];
  confidence_score: number;
  query_id: string;
  processing_time_ms: number;
}

// File Upload Types
export interface FileUploadRequest {
  file: File;
  document_type: DocumentType;
  priority_level: PriorityLevel;
  replace_existing: boolean;
  metadata?: Record<string, any>;
}

export interface FileUploadResponse {
  success: boolean;
  message: string;
  processed_rows: number;
  generated_vectors: number;
  errors?: string[];
}

// Analytics Types
export interface UsageAnalytics {
  total_queries: number;
  unique_users: number;
  avg_response_time: number;
  top_query_types: QueryTypeStats[];
  document_usage: DocumentUsageStats[];
  daily_usage: DailyUsageStats[];
}

export interface QueryTypeStats {
  category: string;
  count: number;
  avg_confidence: number;
}

export interface DocumentUsageStats {
  document_type: DocumentType;
  query_count: number;
  success_rate: number;
}

export interface DailyUsageStats {
  date: string;
  query_count: number;
  unique_users: number;
}
