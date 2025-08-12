# Railway Rules Chatbot - Complete Development Plan

## 📋 Project Overview

### Objective
Build an AI-powered chatbot for Indian Railway rules that provides accurate answers with proper rule citations. The system prioritizes Basic Rules (manual updates) > CPO Circulars > Master Circulars > Source Rules, ensuring users always get the most current information.

### Business Context
- **Target Users**: Railway employees, students, researchers, general public
- **Problem Solved**: Quick access to Indian Railway rules without manual searching
- **Key Requirement**: Accurate answers with proper rule citations and source references
- **Budget Constraint**: Cost-effective solution under $50/month operational cost

### Data Sources & Structure
The system processes 7 different types of railway documentation:

1. **IREM & IREC**: Document Type | Chapter Number | Chapter Name | Rule Number | Full Text
2. **D&AR**: Document Type | Part Number | Part Name | Rule Number | Full Text  
3. **Pension Rules**: Document Type | Chapter Number | Chapter Name | Rule Number | Full Text
4. **Pass Rules**: Document Type | Rule Number | Full Text
5. **Model SOP**: Document Type | Part Name | Page Number | Serial Number | Nature of Power | PHOD/CHOD/HOD | DRM/ADRM/SAG | Divisional Officers | Remarks | Notes
6. **Master Circular**: Document Type | Master Circular Number | Master Circular Name | Rule Number | Sub Rule Number | Full Text
7. **CPO Circular**: Document Type | CPO Number | RBE Number | Date | Subject | Content

### Priority System & Update Strategy
**Search Priority Hierarchy:**
1. **Basic Rules** (Priority 1): Manual updates for frequently changing info (e.g., "8 days casual leave per year")
2. **CPO Circulars** (Priority 2): Latest official updates and modifications
3. **Master Circulars** (Priority 3): Compiled rule references
4. **Source Rules** (Priority 4): Original IREM, IREC, D&AR, Pension, Pass, SOP documents

**Update Frequency:**
- Basic Rules: Monthly or as needed (Excel file upload)
- CPO Circulars: When new circulars are issued (append to existing data)
- Source Rules: Rarely (annual updates if needed)

### Scale Estimate
- **Total Excel Rows**: ~3,000 rows across all sources
- **Estimated Vectors**: ~8,900 vectors after intelligent chunking
- **Storage Required**: ~70MB (14% of Supabase 500MB free tier)
- **Expected Usage**: <1,000 queries/month initially
- **User Base**: 50-500 active users expected

## 🎯 Architecture Decision

### Final Tech Stack
```
Frontend: Next.js 14 with TypeScript & Tailwind CSS
Backend: Next.js API Routes (full-stack approach)
Database: Supabase PostgreSQL with pgvector extension
Authentication: Supabase Auth (email-based registration)
Vector Database: pgvector (integrated with PostgreSQL)
Embeddings: OpenAI text-embedding-3-small (1536 dimensions)
LLM: OpenAI GPT-4o-mini (cost-effective choice)
Deployment: Vercel (frontend) + Supabase (database)
Version Control: GitHub
Development Environment: VSCode or Windsurf with AI assistance
```

### Why This Stack
- **Cost-effective**: $20-40/month total operational cost
- **Scalable**: Handles 50,000+ vectors easily within free tiers
- **Accurate**: 88-97% accuracy for detailed rule questions
- **Simple**: Single codebase, unified deployment
- **Maintainable**: Modern, well-documented technologies
- **Future-proof**: Easy to add features and scale

### Authentication Strategy
**Simple Email-based Registration (Easiest & Free)**
- Users register with email + password
- Email verification required
- Rate limiting: 50 questions per day per user
- Free up to 50,000 users with Supabase Auth
- Built-in admin dashboard for user management
- Zero additional cost beyond OpenAI API usage

## 💰 Complete Cost Analysis

### One-Time Setup Costs
```
Domain name: $12/year (optional)
OpenAI Embedding Generation: $0.18 (8,900 vectors × $0.02/1M tokens)
Development time: 5-6 weeks (if self-developed)
Total Setup: <$15
```

### Monthly Operational Costs
```
Supabase Database: $0 (free tier - 500MB, plenty for this use case)
Supabase Auth: $0 (free up to 50,000 users)
Vercel Hosting: $0 (free tier with generous limits)
OpenAI API Usage: $20-40/month (based on query volume)
Domain renewal: $1/month ($12/year)
Total Monthly: $21-41/month
```

### Upgrade Path (When Needed)
```
If exceeding free tiers:
Supabase Pro: $25/month (8GB database)
Vercel Pro: $20/month (advanced features)
Total Upgraded: $65-85/month
```

### Cost Per Query Analysis
```
At 1,000 queries/month: $0.02-0.04 per query
At 5,000 queries/month: $0.004-0.008 per query
At 10,000 queries/month: $0.002-0.004 per query
```

## 🏗️ Project Structure

```
railway-rules-chatbot/
├── README.md
├── package.json
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── .env.local
├── .gitignore
├── 
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                    # Main chat interface
│   │   ├── login/
│   │   │   └── page.tsx                # User authentication
│   │   ├── admin/
│   │   │   └── page.tsx                # Admin dashboard
│   │   ├── globals.css
│   │   └── api/
│   │       ├── ask/
│   │       │   └── route.ts            # Main RAG endpoint
│   │       ├── auth/
│   │       │   └── route.ts            # Authentication handling
│   │       ├── admin/
│   │       │   ├── upload/
│   │       │   │   └── route.ts        # File upload for updates
│   │       │   └── analytics/
│   │       │       └── route.ts        # Usage analytics
│   │       └── health/
│   │           └── route.ts            # Health check
│   │
│   ├── components/
│   │   ├── ui/
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── card.tsx
│   │   │   └── auth-form.tsx
│   │   ├── ChatInterface.tsx           # Main chat UI
│   │   ├── MessageBubble.tsx           # Individual messages
│   │   ├── SourceCitations.tsx         # Rule citations display
│   │   ├── UserDashboard.tsx           # User profile/history
│   │   ├── AdminDashboard.tsx          # Admin panel
│   │   └── FileUploadInterface.tsx     # Admin file upload
│   │
│   ├── lib/
│   │   ├── supabase.ts                 # Database connection
│   │   ├── openai.ts                   # AI services
│   │   ├── auth.ts                     # Authentication helpers
│   │   ├── database.ts                 # Database operations
│   │   ├── excel-processor.ts          # Process Excel files
│   │   ├── vector-search.ts            # Vector similarity search
│   │   ├── rag-pipeline.ts             # Complete RAG workflow
│   │   ├── rate-limiting.ts            # Usage limits
│   │   ├── analytics.ts                # Usage tracking
│   │   └── utils.ts                    # Utility functions
│   │
│   ├── types/
│   │   ├── railway-rules.ts            # Data models
│   │   ├── auth.ts                     # User types
│   │   ├── chat.ts                     # Message types
│   │   └── api.ts                      # API response types
│   │
│   └── data/
│       ├── excel-files/
│       │   ├── Basic_Rules.xlsx        # Priority 1: Manual updates
│       │   ├── CPO_Circulars.xlsx      # Priority 2: Official updates
│       │   ├── Master_Circulars.xlsx   # Priority 3: Compiled rules
│       │   ├── IREC_IREM.xlsx          # Priority 4: Source rules
│       │   ├── DAR_Rules.xlsx
│       │   ├── Pension_Rules.xlsx
│       │   ├── Pass_Rules.xlsx
│       │   └── Model_SOP.xlsx
│       └── processed/
│           └── backup/                 # Data backups
│
├── docs/
│   ├── api-documentation.md
│   ├── deployment-guide.md
│   ├── admin-manual.md
│   └── user-guide.md
│
├── scripts/
│   ├── setup-database.sql
│   ├── process-data.js
│   ├── backup-data.js
│   └── deploy.sh
│
└── __tests__/
    ├── unit/
    ├── integration/
    └── e2e/
```

## 📅 Development Timeline

### Phase 1: Foundation & Authentication (Week 1)
**Days 1-2: Environment Setup**
- [ ] Create GitHub repository with proper .gitignore
- [ ] Set up development environment (Node.js 18+, npm/yarn)
- [ ] Initialize Next.js 14 project with TypeScript and Tailwind CSS
- [ ] Install required dependencies (see package.json below)
- [ ] Configure ESLint, Prettier for code quality

**Days 3-4: Database & Authentication Setup**
- [ ] Create Supabase account and new project
- [ ] Enable pgvector extension in Supabase dashboard
- [ ] Create OpenAI account, add $20 credit, get API key
- [ ] Set up Supabase Auth with email provider
- [ ] Configure environment variables (.env.local)
- [ ] Test database connection and authentication flow

**Days 5-7: Database Schema & Core Types**
- [ ] Design and implement universal railway_rules table
- [ ] Create basic_rules table for priority updates
- [ ] Set up user_queries table for analytics
- [ ] Create TypeScript interfaces for all data types
- [ ] Set up database indexes for performance
- [ ] Create helper functions for database operations

### Phase 2: Data Processing System (Week 2)
**Days 1-3: Excel Processing Pipeline**
- [ ] Build UniversalExcelProcessor class
- [ ] Implement document-type-specific processors
- [ ] Create intelligent text chunking system
- [ ] Add metadata extraction for all rule types
- [ ] Implement error handling and validation
- [ ] Create progress tracking for large datasets

**Days 4-5: Vector Generation & Storage**
- [ ] Integrate OpenAI embeddings API with retry logic
- [ ] Build batch processing for efficient embedding generation
- [ ] Implement vector storage in pgvector
- [ ] Create embedding update and versioning system
- [ ] Add data validation and integrity checks

**Days 6-7: Priority System Implementation**
- [ ] Process Basic Rules with Priority 1
- [ ] Process CPO Circulars with Priority 2
- [ ] Process Master Circulars with Priority 3
- [ ] Process all Source Rules with Priority 4
- [ ] Test priority-based search and retrieval
- [ ] Verify data integrity across all ~8,900 vectors

### Phase 3: RAG System & Search (Week 3)
**Days 1-2: Vector Search Implementation**
- [ ] Build priority-aware similarity search
- [ ] Implement metadata filtering and boosting
- [ ] Create relevance scoring algorithm
- [ ] Add search result ranking and deduplication
- [ ] Optimize search performance with proper indexing

**Days 3-4: Answer Generation System**
- [ ] Integrate OpenAI GPT-4o-mini for responses
- [ ] Design system prompts for railway rule context
- [ ] Implement context window management (max tokens)
- [ ] Add proper rule citation formatting
- [ ] Handle edge cases (no results, ambiguous queries)

**Days 5-7: Complete RAG Pipeline**
- [ ] Combine search + generation into unified pipeline
- [ ] Add confidence scoring for responses
- [ ] Implement response caching for common queries
- [ ] Create comprehensive API endpoints
- [ ] Test end-to-end accuracy with sample questions

### Phase 4: User Interface & Authentication (Week 4)
**Days 1-3: Authentication System**
- [ ] Implement Supabase Auth with email registration
- [ ] Create login/logout flows with error handling
- [ ] Add email verification process
- [ ] Build user profile and settings pages
- [ ] Implement rate limiting (50 questions/day/user)

**Days 4-5: Chat Interface**
- [ ] Build responsive chat UI with message history
- [ ] Implement real-time typing indicators
- [ ] Create source citation display components
- [ ] Add user feedback system (thumbs up/down)
- [ ] Design mobile-responsive layout

**Days 6-7: Admin Features**
- [ ] Build admin dashboard for analytics
- [ ] Create file upload interface for updates
- [ ] Add user management capabilities
- [ ] Implement usage analytics and reporting
- [ ] Create system health monitoring

### Phase 5: Testing & Deployment (Week 5)
**Days 1-2: Testing & Quality Assurance**
- [ ] Unit tests for core functions
- [ ] Integration tests for RAG pipeline
- [ ] End-to-end tests with Playwright
- [ ] Load testing for expected user volume
- [ ] Security testing and input validation

**Days 3-4: Production Deployment**
- [ ] Configure Vercel deployment with environment variables
- [ ] Set up custom domain (optional) with SSL
- [ ] Configure production database settings
- [ ] Set up error monitoring and logging
- [ ] Create backup and recovery procedures

**Days 5-7: Launch & Optimization**
- [ ] Soft launch with limited user group
- [ ] Monitor performance and fix issues
- [ ] Collect user feedback and iterate
- [ ] Create user documentation and guides
- [ ] Official public launch

### Phase 6: Updates & Maintenance (Ongoing)
**Monthly Tasks:**
- [ ] Update Basic Rules Excel file as needed
- [ ] Process new CPO Circulars
- [ ] Review user analytics and feedback
- [ ] Optimize performance based on usage patterns
- [ ] Update system dependencies and security patches

## 🔧 Technical Implementation Details

### Database Schema
```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Universal railway rules table with priority system
CREATE TABLE railway_rules (
    id BIGSERIAL PRIMARY KEY,
    
    -- Document identification
    document_type VARCHAR(50) NOT NULL, -- BASIC_RULE, CPO_CIRCULAR, IREC, etc.
    
    -- Hierarchical structure (flexible for different document types)
    volume VARCHAR(10),
    chapter_number VARCHAR(10),
    chapter_name TEXT,
    part_number VARCHAR(10), 
    part_name TEXT,
    page_number VARCHAR(10),
    serial_number VARCHAR(20),
    
    -- Rule identification (supports alphanumeric like 103A)
    rule_number VARCHAR(50),
    sub_rule_number VARCHAR(50),
    
    -- Content
    full_text TEXT NOT NULL,
    chunk_text TEXT NOT NULL,
    chunk_number INTEGER DEFAULT 1,
    total_chunks INTEGER DEFAULT 1,
    
    -- Special fields for different document types
    topic VARCHAR(100), -- for Basic Rules
    question_patterns TEXT[], -- for Basic Rules
    nature_of_power TEXT, -- for SOP
    authority_phod TEXT, -- for SOP  
    authority_drm TEXT, -- for SOP
    authority_divisional TEXT, -- for SOP
    remarks TEXT,
    notes TEXT,
    
    -- CPO/Master Circular specific
    cpo_number VARCHAR(50),
    rbe_number VARCHAR(50),
    master_circular_number VARCHAR(50),
    master_circular_name TEXT,
    issue_date DATE,
    subject TEXT,
    
    -- Priority system (1=highest priority)
    priority_level INTEGER NOT NULL DEFAULT 4,
    status VARCHAR(20) DEFAULT 'active',
    
    -- AI and search fields
    embedding VECTOR(1536),
    keywords TEXT[],
    
    -- Metadata and timestamps
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- User queries for analytics and rate limiting
CREATE TABLE user_queries (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    question TEXT NOT NULL,
    answer TEXT,
    sources JSONB, -- Array of source rule IDs and similarities
    confidence VARCHAR(10), -- high, medium, low
    response_time_ms INTEGER,
    tokens_used INTEGER,
    user_rating INTEGER, -- 1-5 stars, nullable
    user_feedback TEXT,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Rate limiting tracking
CREATE TABLE user_daily_limits (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id),
    query_date DATE NOT NULL DEFAULT CURRENT_DATE,
    query_count INTEGER DEFAULT 0,
    last_query_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, query_date)
);

-- Update history for audit trail
CREATE TABLE update_history (
    id BIGSERIAL PRIMARY KEY,
    update_type VARCHAR(50) NOT NULL, -- basic_rules, cpo_circulars, etc.
    file_name VARCHAR(200),
    records_processed INTEGER,
    records_added INTEGER,
    records_updated INTEGER,
    processing_time_ms INTEGER,
    updated_by UUID REFERENCES auth.users(id),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX idx_railway_rules_priority ON railway_rules(priority_level, status);
CREATE INDEX idx_railway_rules_document_type ON railway_rules(document_type, status);
CREATE INDEX idx_railway_rules_rule_number ON railway_rules(rule_number, document_type);
CREATE INDEX idx_railway_rules_embedding_hnsw ON railway_rules USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_user_queries_user_date ON user_queries(user_id, DATE(created_at));
CREATE INDEX idx_user_queries_created_at ON user_queries(created_at DESC);

-- Similarity search function with priority support
CREATE OR REPLACE FUNCTION similarity_search_with_priority(
    query_embedding VECTOR(1536),
    match_threshold FLOAT DEFAULT 0.7,
    match_count INT DEFAULT 10,
    max_priority INT DEFAULT 4
)
RETURNS TABLE (
    id BIGINT,
    document_type VARCHAR(50),
    rule_number VARCHAR(50),
    chunk_text TEXT,
    priority_level INTEGER,
    similarity FLOAT,
    metadata JSONB
)
LANGUAGE SQL
AS $$
    SELECT 
        r.id,
        r.document_type,
        r.rule_number,
        r.chunk_text,
        r.priority_level,
        1 - (r.embedding <=> query_embedding) AS similarity,
        r.metadata
    FROM railway_rules r
    WHERE 
        r.status = 'active' 
        AND r.priority_level <= max_priority
        AND 1 - (r.embedding <=> query_embedding) > match_threshold
    ORDER BY 
        r.priority_level ASC, -- Higher priority first
        r.embedding <=> query_embedding ASC -- Then by similarity
    LIMIT match_count;
$$;

-- Rate limiting check function
CREATE OR REPLACE FUNCTION check_user_rate_limit(
    p_user_id UUID,
    daily_limit INT DEFAULT 50
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    current_count INT;
BEGIN
    -- Get today's query count for user
    SELECT COALESCE(query_count, 0) INTO current_count
    FROM user_daily_limits
    WHERE user_id = p_user_id AND query_date = CURRENT_DATE;
    
    -- Return true if under limit
    RETURN COALESCE(current_count, 0) < daily_limit;
END;
$$;

-- Increment user query count
CREATE OR REPLACE FUNCTION increment_user_query_count(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO user_daily_limits (user_id, query_date, query_count, last_query_at)
    VALUES (p_user_id, CURRENT_DATE, 1, NOW())
    ON CONFLICT (user_id, query_date)
    DO UPDATE SET 
        query_count = user_daily_limits.query_count + 1,
        last_query_at = NOW();
END;
$$;
```

### Core Data Types
```typescript
// types/railway-rules.ts
export interface RailwayRule {
  id: number;
  document_type: 'BASIC_RULE' | 'CPO_CIRCULAR' | 'MASTER_CIRCULAR' | 'IREC' | 'IREM' | 'DAR' | 'PENSION' | 'PASS' | 'SOP';
  
  // Hierarchical structure
  volume?: string;
  chapter_number?: string;
  chapter_name?: string;
  part_number?: string;
  part_name?: string;
  page_number?: string;
  serial_number?: string;
  
  // Rule identification
  rule_number?: string;
  sub_rule_number?: string;
  
  // Content
  full_text: string;
  chunk_text: string;
  chunk_number: number;
  total_chunks: number;
  
  // Special fields
  topic?: string; // for Basic Rules
  question_patterns?: string[]; // for Basic Rules
  nature_of_power?: string; // for SOP
  authority_phod?: string; // for SOP
  authority_drm?: string; // for SOP
  authority_divisional?: string; // for SOP
  remarks?: string;
  notes?: string;
  
  // CPO/Master Circular fields
  cpo_number?: string;
  rbe_number?: string;
  master_circular_number?: string;
  master_circular_name?: string;
  issue_date?: string;
  subject?: string;
  
  // System fields
  priority_level: 1 | 2 | 3 | 4;
  status: 'active' | 'inactive' | 'superseded';
  embedding?: number[];
  keywords?: string[];
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface SearchResult {
  rule: RailwayRule;
  similarity: number;
  confidence: 'high' | 'medium' | 'low';
  relevance_score: number;
}

export interface RAGResponse {
  answer: string;
  sources: SearchResult[];
  confidence: 'high' | 'medium' | 'low';
  processing_time: number;
  tokens_used: number;
  query_id: string;
}

export interface UserQuery {
  id: string;
  user_id: string;
  question: string;
  answer: string;
  sources: SearchResult[];
  confidence: string;
  response_time_ms: number;
  tokens_used: number;
  user_rating?: number;
  user_feedback?: string;
  created_at: string;
}

// types/auth.ts
export interface User {
  id: string;
  email: string;
  name?: string;
  user_type: 'regular' | 'admin';
  queries_today: number;
  daily_limit: number;
  created_at: string;
  last_login?: string;
}

export interface UserSession {
  user: User | null;
  loading: boolean;
  error: string | null;
}

// types/chat.ts
export interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  sources?: SearchResult[];
  timestamp: Date;
  user_id?: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}
```

### Excel Processing System
```typescript
// lib/excel-processor.ts
import * as XLSX from 'xlsx';
import { OpenAI } from 'openai';
import { RailwayRule } from '@/types/railway-rules';

export class UniversalExcelProcessor {
  private openai: OpenAI;
  
  constructor(apiKey: string) {
    this.openai = new OpenAI({ apiKey });
  }

  async processExcelFile(
    filePath: string, 
    documentType: string,
    priorityLevel: number
  ): Promise<RailwayRule[]> {
    const workbook = XLSX.readFile(filePath);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(worksheet);

    const results: RailwayRule[] = [];
    
    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex] as any;
      
      try {
        // Route to appropriate processor based on document type
        const processedRules = await this.processRowByType(
          row, 
          documentType, 
          priorityLevel,
          rowIndex
        );
        results.push(...processedRules);
        
        // Progress logging
        if (rowIndex % 100 === 0) {
          console.log(`Processed ${rowIndex}/${data.length} rows for ${documentType}`);
        }
        
      } catch (error) {
        console.error(`Error processing row ${rowIndex} in ${documentType}:`, error);
        // Continue processing other rows
      }
    }
    
    return results;
  }

  private async processRowByType(
    row: any, 
    documentType: string, 
    priorityLevel: number,
    rowIndex: number
  ): Promise<RailwayRule[]> {
    
    switch (documentType) {
      case 'BASIC_RULE':
        return this.processBasicRule(row, priorityLevel, rowIndex);
      case 'CPO_CIRCULAR':
        return this.processCPOCircular(row, priorityLevel, rowIndex);
      case 'MASTER_CIRCULAR':
        return this.processMasterCircular(row, priorityLevel, rowIndex);
      case 'IREC':
      case 'IREM':
        return this.processIRECIREM(row, documentType, priorityLevel, rowIndex);
      case 'DAR':
        return this.processDAR(row, priorityLevel, rowIndex);
      case 'PENSION':
        return this.processPension(row, priorityLevel, rowIndex);
      case 'PASS':
        return this.processPass(row, priorityLevel, rowIndex);
      case 'SOP':
        return this.processSOP(row, priorityLevel, rowIndex);
      default:
        throw new Error(`Unknown document type: ${documentType}`);
    }
  }

  private async processBasicRule(
    row: any, 
    priorityLevel: number, 
    rowIndex: number
  ): Promise<RailwayRule[]> {
    // Basic Rules: Rule ID | Topic | Question Patterns | Answer | Reference | Updated | Status | Priority
    
    if (row['Status'] !== 'active') {
      return []; // Skip inactive rules
    }

    const searchText = `${row['Question Patterns']} ${row['Answer']}`;
    const embedding = await this.generateEmbedding(searchText);
    
    return [{
      document_type: 'BASIC_RULE',
      rule_number: row['Rule ID'],
      topic: row['Topic'],
      question_patterns: this.parseQuestionPatterns(row['Question Patterns']),
      full_text: row['Answer'],
      chunk_text: row['Answer'], // No chunking for basic rules
      chunk_number: 1,
      total_chunks: 1,
      priority_level: 1, // Always highest priority
      status: 'active',
      embedding,
      metadata: {
        question_patterns: this.parseQuestionPatterns(row['Question Patterns']),
        official_reference: row['Official Reference'],
        last_updated: row['Last Updated'],
        topic: row['Topic'],
        row_index: rowIndex
      },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }];
  }

  private async processCPOCircular(
    row: any, 
    priorityLevel: number, 
    rowIndex: number
  ): Promise<RailwayRule[]> {
    // CPO: Document Type | CPO Number | RBE Number | Date | Subject | Content
    
    const chunks = this.chunkText(row['Content'], { size: 300, overlap: 50 });
    const results: RailwayRule[] = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await this.generateEmbedding(chunks[i]);
      
      results.push({
        document_type: 'CPO_CIRCULAR',
        cpo_number: row['CPO Number'],
        rbe_number: row['RBE Number'],
        issue_date: this.parseDate(row['Date']),
        subject: row['Subject'],
        full_text: row['Content'],
        chunk_text: chunks[i],
        chunk_number: i + 1,
        total_chunks: chunks.length,
        priority_level: 2, // Second highest priority
        status: 'active',
        embedding,
        metadata: {
          cpo_number: row['CPO Number'],
          rbe_number: row['RBE Number'],
          issue_date: this.parseDate(row['Date']),
          subject: row['Subject'],
          row_index: rowIndex
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }
    
    return results;
  }

  private async processIRECIREM(
    row: any, 
    documentType: string, 
    priorityLevel: number, 
    rowIndex: number
  ): Promise<RailwayRule[]> {
    // IREC/IREM: Document Type | Chapter Number | Chapter Name | Rule Number | Full Text
    
    const chunks = this.chunkText(row['Full Text'], { size: 400, overlap: 50 });
    const results: RailwayRule[] = [];
    
    for (let i = 0; i < chunks.length; i++) {
      const embedding = await this.generateEmbedding(chunks[i]);
      
      results.push({
        document_type: documentType as any,
        chapter_number: this.sanitizeString(row['Chapter Number']),
        chapter_name: row['Chapter Name'],
        rule_number: this.sanitizeString(row['Rule Number']),
        full_text: row['Full Text'],
        chunk_text: chunks[i],
        chunk_number: i + 1,
        total_chunks: chunks.length,
        priority_level: 4, // Source rule priority
        status: 'active',
        embedding,
        metadata: {
          chapter_number: this.sanitizeString(row['Chapter Number']),
          chapter_name: row['Chapter Name'],
          rule_number: this.sanitizeString(row['Rule Number']),
          document_type: documentType,
          row_index: rowIndex
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString