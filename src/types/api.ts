// API Response Types

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_previous: boolean;
  };
}

export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  services: {
    database: ServiceStatus;
    openai: ServiceStatus;
    auth: ServiceStatus;
  };
  version: string;
  uptime: number;
}

export interface ServiceStatus {
  status: 'up' | 'down' | 'degraded';
  response_time_ms?: number;
  last_check: string;
  error?: string;
}

// Error Types
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
}

export interface ValidationError extends ApiError {
  field_errors: FieldError[];
}

export interface FieldError {
  field: string;
  message: string;
  code: string;
}

// Request/Response specific types
export interface ChatApiRequest {
  message: string;
  session_id?: string;
  user_preferences?: UserPreferences;
}

export interface ChatApiResponse extends ApiResponse {
  data: {
    answer: string;
    sources: MessageSource[];
    confidence_score: number;
    session_id: string;
    processing_time_ms: number;
    rate_limit_info: RateLimitInfo;
  };
}

export interface UploadApiResponse extends ApiResponse {
  data: {
    processed_rows: number;
    generated_vectors: number;
    processing_time_ms: number;
    errors?: string[];
  };
}

export interface AnalyticsApiResponse extends ApiResponse {
  data: {
    total_queries: number;
    unique_users: number;
    avg_response_time: number;
    success_rate: number;
    top_queries: string[];
    document_usage: DocumentUsageStats[];
  };
}

// Import types from other modules
import { UserPreferences, MessageSource } from './chat';
import { RateLimitInfo } from './auth';
import { DocumentUsageStats } from './railway-rules';
