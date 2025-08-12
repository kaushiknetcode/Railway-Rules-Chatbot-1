-- Railway Rules Chatbot Database Schema
-- Phase 1 Days 3-4: Complete Database Setup

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables if they exist (for development)
DROP TABLE IF EXISTS user_queries CASCADE;
DROP TABLE IF EXISTS user_daily_limits CASCADE;
DROP TABLE IF EXISTS update_history CASCADE;
DROP TABLE IF EXISTS railway_rules CASCADE;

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
    query TEXT NOT NULL,
    response TEXT,
    sources JSONB,
    confidence_score FLOAT,
    processing_time_ms INTEGER,
    feedback_rating INTEGER CHECK (feedback_rating >= 1 AND feedback_rating <= 5),
    feedback_comment TEXT,
    session_id VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

-- User daily limits for rate limiting
CREATE TABLE user_daily_limits (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id),
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    query_count INTEGER DEFAULT 0,
    daily_limit INTEGER DEFAULT 20,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, date)
);

-- Update history for audit trail
CREATE TABLE update_history (
    id BIGSERIAL PRIMARY KEY,
    document_type VARCHAR(50) NOT NULL,
    file_name VARCHAR(255),
    uploaded_by UUID REFERENCES auth.users(id),
    rows_processed INTEGER,
    vectors_generated INTEGER,
    processing_time_ms INTEGER,
    status VARCHAR(20) DEFAULT 'completed',
    error_details TEXT,
    metadata JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_railway_rules_document_type ON railway_rules(document_type);
CREATE INDEX idx_railway_rules_priority ON railway_rules(priority_level);
CREATE INDEX idx_railway_rules_status ON railway_rules(status);
CREATE INDEX idx_railway_rules_rule_number ON railway_rules(rule_number);
CREATE INDEX idx_railway_rules_keywords ON railway_rules USING GIN(keywords);
CREATE INDEX idx_railway_rules_metadata ON railway_rules USING GIN(metadata);
CREATE INDEX idx_railway_rules_created_at ON railway_rules(created_at);

-- Vector similarity search index
CREATE INDEX idx_railway_rules_embedding ON railway_rules 
USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- User queries indexes
CREATE INDEX idx_user_queries_user_id ON user_queries(user_id);
CREATE INDEX idx_user_queries_created_at ON user_queries(created_at);
CREATE INDEX idx_user_queries_session_id ON user_queries(session_id);

-- User daily limits indexes
CREATE INDEX idx_user_daily_limits_user_date ON user_daily_limits(user_id, date);
CREATE INDEX idx_user_daily_limits_date ON user_daily_limits(date);

-- Update history indexes
CREATE INDEX idx_update_history_document_type ON update_history(document_type);
CREATE INDEX idx_update_history_created_at ON update_history(created_at);

-- Function: Search rules by similarity with priority weighting
CREATE OR REPLACE FUNCTION similarity_search_with_priority(
    query_embedding VECTOR(1536),
    similarity_threshold FLOAT DEFAULT 0.7,
    match_count INTEGER DEFAULT 10,
    priority_boost FLOAT DEFAULT 0.1
)
RETURNS TABLE (
    id BIGINT,
    document_type VARCHAR(50),
    rule_number VARCHAR(50),
    chapter_name TEXT,
    chunk_text TEXT,
    full_text TEXT,
    priority_level INTEGER,
    similarity_score FLOAT,
    boosted_score FLOAT,
    metadata JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        r.id,
        r.document_type,
        r.rule_number,
        r.chapter_name,
        r.chunk_text,
        r.full_text,
        r.priority_level,
        (1 - (r.embedding <=> query_embedding)) AS similarity_score,
        (1 - (r.embedding <=> query_embedding)) + 
        (priority_boost * (5 - r.priority_level)) AS boosted_score,
        r.metadata
    FROM railway_rules r
    WHERE 
        r.status = 'active' 
        AND (1 - (r.embedding <=> query_embedding)) > similarity_threshold
    ORDER BY boosted_score DESC
    LIMIT match_count;
END;
$$;

-- Function: Check user rate limit
CREATE OR REPLACE FUNCTION check_user_rate_limit(p_user_id UUID)
RETURNS TABLE (
    can_query BOOLEAN,
    queries_used INTEGER,
    daily_limit INTEGER,
    queries_remaining INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_queries_used INTEGER := 0;
    v_daily_limit INTEGER := 20;
    v_can_query BOOLEAN := TRUE;
BEGIN
    -- Get or create today's record
    INSERT INTO user_daily_limits (user_id, date, query_count, daily_limit)
    VALUES (p_user_id, CURRENT_DATE, 0, 20)
    ON CONFLICT (user_id, date) DO NOTHING;
    
    -- Get current usage
    SELECT udl.query_count, udl.daily_limit
    INTO v_queries_used, v_daily_limit
    FROM user_daily_limits udl
    WHERE udl.user_id = p_user_id AND udl.date = CURRENT_DATE;
    
    -- Check if user can make another query
    v_can_query := v_queries_used < v_daily_limit;
    
    RETURN QUERY SELECT 
        v_can_query,
        v_queries_used,
        v_daily_limit,
        GREATEST(0, v_daily_limit - v_queries_used);
END;
$$;

-- Function: Increment user query count
CREATE OR REPLACE FUNCTION increment_user_query_count(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    -- Insert or update today's query count
    INSERT INTO user_daily_limits (user_id, date, query_count, daily_limit, updated_at)
    VALUES (p_user_id, CURRENT_DATE, 1, 20, NOW())
    ON CONFLICT (user_id, date) 
    DO UPDATE SET 
        query_count = user_daily_limits.query_count + 1,
        updated_at = NOW();
END;
$$;

-- Function: Get user analytics
CREATE OR REPLACE FUNCTION get_user_analytics(
    start_date DATE DEFAULT CURRENT_DATE - INTERVAL '30 days',
    end_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
    total_users BIGINT,
    active_users BIGINT,
    total_queries BIGINT,
    avg_confidence FLOAT,
    avg_processing_time FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(DISTINCT udl.user_id) AS total_users,
        COUNT(DISTINCT CASE WHEN udl.query_count > 0 THEN udl.user_id END) AS active_users,
        COALESCE(SUM(udl.query_count), 0) AS total_queries,
        COALESCE(AVG(uq.confidence_score), 0) AS avg_confidence,
        COALESCE(AVG(uq.processing_time_ms), 0) AS avg_processing_time
    FROM user_daily_limits udl
    LEFT JOIN user_queries uq ON udl.user_id = uq.user_id 
        AND uq.created_at::date BETWEEN start_date AND end_date
    WHERE udl.date BETWEEN start_date AND end_date;
END;
$$;

-- Function: Clean old data (for maintenance)
CREATE OR REPLACE FUNCTION cleanup_old_data(days_to_keep INTEGER DEFAULT 90)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Clean old user queries
    DELETE FROM user_queries 
    WHERE created_at < NOW() - INTERVAL '1 day' * days_to_keep;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    -- Clean old daily limits (keep last 365 days)
    DELETE FROM user_daily_limits 
    WHERE date < CURRENT_DATE - INTERVAL '365 days';
    
    RETURN deleted_count;
END;
$$;

-- Create RLS (Row Level Security) policies
ALTER TABLE user_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_daily_limits ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only see their own queries
CREATE POLICY "Users can view own queries" ON user_queries
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own queries" ON user_queries
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy: Users can only see their own daily limits
CREATE POLICY "Users can view own limits" ON user_daily_limits
    FOR SELECT USING (auth.uid() = user_id);

-- Policy: Service role can manage all data
CREATE POLICY "Service role full access queries" ON user_queries
    FOR ALL USING (auth.role() = 'service_role');

CREATE POLICY "Service role full access limits" ON user_daily_limits
    FOR ALL USING (auth.role() = 'service_role');

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON railway_rules TO anon, authenticated;
GRANT ALL ON user_queries TO authenticated;
GRANT ALL ON user_daily_limits TO authenticated;
GRANT SELECT ON update_history TO authenticated;

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_railway_rules_updated_at 
    BEFORE UPDATE ON railway_rules 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_daily_limits_updated_at 
    BEFORE UPDATE ON user_daily_limits 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing (optional)
-- This will be replaced with actual data processing in Phase 2
INSERT INTO railway_rules (
    document_type, 
    rule_number, 
    chapter_name, 
    full_text, 
    chunk_text, 
    priority_level,
    keywords
) VALUES (
    'BASIC_RULE',
    'SAMPLE_001',
    'Sample Chapter',
    'This is a sample railway rule for testing purposes. It demonstrates the basic structure of how rules will be stored in the database.',
    'This is a sample railway rule for testing purposes.',
    1,
    ARRAY['sample', 'test', 'railway', 'rule']
);

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Database schema created successfully!';
    RAISE NOTICE 'Tables created: railway_rules, user_queries, user_daily_limits, update_history';
    RAISE NOTICE 'Functions created: similarity_search_with_priority, check_user_rate_limit, increment_user_query_count';
    RAISE NOTICE 'Indexes and RLS policies applied';
    RAISE NOTICE 'Ready for Phase 2: Data Processing System';
END $$;
