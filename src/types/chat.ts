// Chat Interface Types

export interface ChatMessage {
  id: string;
  user_id: string;
  content: string;
  role: MessageRole;
  timestamp: string;
  sources?: MessageSource[];
  confidence_score?: number;
  processing_time_ms?: number;
  feedback?: MessageFeedback;
}

export type MessageRole = 'user' | 'assistant' | 'system';

export interface MessageSource {
  rule_id: string;
  document_type: string;
  rule_number?: string;
  chapter_name?: string;
  similarity_score: number;
  excerpt: string;
  full_citation: string;
}

export interface MessageFeedback {
  is_helpful: boolean;
  rating?: number; // 1-5 scale
  comment?: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  title?: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
  is_active: boolean;
}

export interface ChatRequest {
  message: string;
  session_id?: string;
  context?: ChatContext;
}

export interface ChatContext {
  previous_messages?: ChatMessage[];
  user_preferences?: UserPreferences;
  search_filters?: SearchFilters;
}

export interface UserPreferences {
  preferred_document_types?: string[];
  response_detail_level: 'brief' | 'detailed' | 'comprehensive';
  include_sources: boolean;
  max_sources: number;
}

export interface ChatResponse {
  message: ChatMessage;
  session_id: string;
  rate_limit_info: RateLimitInfo;
  suggestions?: string[];
}

// Import types from other modules
import { SearchFilters } from './railway-rules';
import { RateLimitInfo } from './auth';
