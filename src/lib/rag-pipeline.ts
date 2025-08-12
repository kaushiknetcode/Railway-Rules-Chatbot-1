import { VectorSearchEngine } from './vector-search'
import { generateChatResponse, createRAGMessages } from './openai'
import { logUserQuery, incrementUserQueryCount } from './database'
import { checkUserRateLimit } from './auth'
import { RAGResponse, SearchResult } from '@/types/railway-rules'
import { generateId } from './utils'

export class RAGPipeline {
  private searchEngine: VectorSearchEngine
  private maxContextLength: number = 4000 // Max tokens for context
  private maxResponseTokens: number = 1000

  constructor() {
    this.searchEngine = new VectorSearchEngine()
  }

  // Main RAG pipeline function
  async processQuery(
    userId: string,
    query: string,
    options: {
      sessionId?: string
      maxSources?: number
      includeAnalysis?: boolean
      userPreferences?: {
        responseDetailLevel?: 'brief' | 'detailed' | 'comprehensive'
        preferredDocumentTypes?: string[]
      }
    } = {}
  ): Promise<RAGResponse> {
    const startTime = Date.now()
    const queryId = generateId()
    
    try {
      // Step 1: Check rate limiting
      const rateLimitInfo = await checkUserRateLimit(userId)
      if (rateLimitInfo.is_exceeded) {
        throw new Error(`Daily question limit exceeded. You have used ${rateLimitInfo.used_today}/${rateLimitInfo.daily_limit} questions today.`)
      }

      // Step 2: Validate and clean query
      const cleanedQuery = this.cleanQuery(query)
      if (cleanedQuery.length < 3) {
        throw new Error('Query too short. Please provide a more detailed question.')
      }

      // Step 3: Perform vector search with priority weighting
      const searchResults = await this.searchEngine.searchRules({
        query: cleanedQuery,
        threshold: 0.65, // Slightly lower threshold for better recall
        limit: options.maxSources || 8,
        filters: {
          document_types: options.userPreferences?.preferredDocumentTypes
        }
      })

      if (searchResults.length === 0) {
        // Try with lower threshold for difficult queries
        const fallbackResults = await this.searchEngine.searchRules({
          query: cleanedQuery,
          threshold: 0.5,
          limit: 5
        })

        if (fallbackResults.length === 0) {
          return {
            answer: "I couldn't find specific information about your query in the railway rules database. Please try rephrasing your question or use more specific terms related to Indian Railway rules and regulations.",
            sources: [],
            confidence_score: 0,
            query_id: queryId,
            processing_time_ms: Date.now() - startTime
          }
        }

        return this.generateResponse(
          userId,
          cleanedQuery,
          fallbackResults,
          queryId,
          startTime,
          options
        )
      }

      // Step 4: Generate response using top search results
      return this.generateResponse(
        userId,
        cleanedQuery,
        searchResults,
        queryId,
        startTime,
        options
      )

    } catch (error) {
      console.error('RAG pipeline error:', error)
      
      // Log error query
      await logUserQuery(
        userId,
        query,
        `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        [],
        Date.now() - startTime,
        0,
        options.sessionId
      )

      throw error
    }
  }

  // Generate response using search results
  private async generateResponse(
    userId: string,
    query: string,
    searchResults: SearchResult[],
    queryId: string,
    startTime: number,
    options: any
  ): Promise<RAGResponse> {
    try {
      // Step 1: Select and rank sources
      const selectedSources = this.selectBestSources(searchResults, options.maxSources || 5)
      
      // Step 2: Build context for LLM
      const contextSources = selectedSources.map(result => ({
        content: result.rule.chunk_text,
        document_type: result.rule.document_type,
        rule_number: result.rule.rule_number,
        priority_level: result.rule.priority_level,
        chapter_name: result.rule.chapter_name,
        similarity_score: result.similarity_score
      }))

      // Step 3: Create messages for OpenAI
      const messages = createRAGMessages(query, contextSources)
      
      // Step 4: Generate response
      const response = await generateChatResponse(messages, this.maxResponseTokens)
      
      // Step 5: Calculate confidence score
      const confidenceScore = this.calculateConfidenceScore(selectedSources, response)
      
      // Step 6: Increment user query count
      await incrementUserQueryCount(userId)
      
      // Step 7: Log the query and response
      const processingTime = Date.now() - startTime
      await logUserQuery(
        userId,
        query,
        response,
        selectedSources.map(s => ({
          rule_id: s.rule.id,
          document_type: s.rule.document_type,
          rule_number: s.rule.rule_number,
          similarity_score: s.similarity_score,
          excerpt: s.rule.chunk_text.substring(0, 200)
        })),
        processingTime,
        confidenceScore,
        options.sessionId
      )

      return {
        answer: response,
        sources: selectedSources,
        confidence_score: confidenceScore,
        query_id: queryId,
        processing_time_ms: processingTime
      }

    } catch (error) {
      console.error('Error generating response:', error)
      throw error
    }
  }

  // Select best sources based on relevance and diversity
  private selectBestSources(
    results: SearchResult[],
    maxSources: number
  ): SearchResult[] {
    if (results.length <= maxSources) {
      return results
    }

    // Prioritize by relevance score and priority level
    const sorted = results.sort((a, b) => {
      // First sort by priority level (lower number = higher priority)
      if (a.rule.priority_level !== b.rule.priority_level) {
        return a.rule.priority_level - b.rule.priority_level
      }
      // Then by relevance score
      return b.relevance_score - a.relevance_score
    })

    // Ensure diversity in document types
    const selected: SearchResult[] = []
    const documentTypesUsed = new Set<string>()

    // First pass: select highest scoring result from each document type
    for (const result of sorted) {
      if (selected.length >= maxSources) break
      
      if (!documentTypesUsed.has(result.rule.document_type)) {
        selected.push(result)
        documentTypesUsed.add(result.rule.document_type)
      }
    }

    // Second pass: fill remaining slots with best remaining results
    for (const result of sorted) {
      if (selected.length >= maxSources) break
      
      if (!selected.some(s => s.rule.id === result.rule.id)) {
        selected.push(result)
      }
    }

    return selected.slice(0, maxSources)
  }

  // Calculate confidence score based on search results and response quality
  private calculateConfidenceScore(
    sources: SearchResult[],
    response: string
  ): number {
    if (sources.length === 0) return 0

    // Base score from similarity scores
    const avgSimilarity = sources.reduce((sum, s) => sum + s.similarity_score, 0) / sources.length
    
    // Priority bonus (higher priority sources get bonus)
    const avgPriority = sources.reduce((sum, s) => sum + s.rule.priority_level, 0) / sources.length
    const priorityBonus = (5 - avgPriority) * 0.05 // Max 0.2 bonus
    
    // Response quality indicators
    const responseQuality = this.assessResponseQuality(response, sources)
    
    // Combine factors
    let confidence = avgSimilarity * 0.6 + priorityBonus + responseQuality * 0.3
    
    // Cap at 0.95 (never 100% confident)
    return Math.min(confidence, 0.95)
  }

  // Assess response quality based on content analysis
  private assessResponseQuality(response: string, sources: SearchResult[]): number {
    let quality = 0.5 // Base quality

    // Check if response mentions rule numbers
    const ruleNumbers = sources
      .map(s => s.rule.rule_number)
      .filter(Boolean)
    
    const mentionsRules = ruleNumbers.some(ruleNum => 
      response.toLowerCase().includes(ruleNum!.toLowerCase())
    )
    
    if (mentionsRules) quality += 0.2

    // Check response length (not too short, not too long)
    if (response.length > 100 && response.length < 2000) {
      quality += 0.1
    }

    // Check if response includes specific details
    if (response.includes('according to') || response.includes('as per') || response.includes('rule')) {
      quality += 0.1
    }

    return Math.min(quality, 1.0)
  }

  // Clean and normalize query text
  private cleanQuery(query: string): string {
    return query
      .trim()
      .replace(/\s+/g, ' ') // Normalize whitespace
      .replace(/[^\w\s\-.,?!]/g, '') // Remove special characters except basic punctuation
  }

  // Get query suggestions based on context
  async getContextualSuggestions(
    query: string,
    searchResults: SearchResult[]
  ): Promise<string[]> {
    const suggestions: string[] = []

    // Extract topics from search results
    const topics = new Set<string>()
    
    searchResults.forEach(result => {
      // Extract keywords from rule content
      const keywords = result.matched_keywords
      keywords.forEach(keyword => {
        if (keyword.length > 3) {
          topics.add(keyword)
        }
      })

      // Add document type related suggestions
      const docType = result.rule.document_type
      if (docType === 'PENSION_RULES') {
        suggestions.push('What are the pension eligibility criteria?')
        suggestions.push('How is pension calculated for railway employees?')
      } else if (docType === 'PASS_RULES') {
        suggestions.push('What are the pass entitlements for family members?')
        suggestions.push('How to apply for privilege passes?')
      } else if (docType.includes('LEAVE') || query.toLowerCase().includes('leave')) {
        suggestions.push('What is the casual leave entitlement?')
        suggestions.push('How to apply for medical leave?')
      }
    })

    // Return unique suggestions
    return [...new Set(suggestions)].slice(0, 5)
  }

  // Batch processing for multiple queries (useful for testing)
  async processBatchQueries(
    userId: string,
    queries: string[],
    onProgress?: (completed: number, total: number) => void
  ): Promise<RAGResponse[]> {
    const results: RAGResponse[] = []
    
    for (let i = 0; i < queries.length; i++) {
      try {
        const result = await this.processQuery(userId, queries[i])
        results.push(result)
        onProgress?.(i + 1, queries.length)
      } catch (error) {
        console.error(`Batch query ${i + 1} failed:`, error)
        // Continue with next query
      }
    }

    return results
  }
}
