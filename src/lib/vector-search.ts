import { supabase } from './supabase'
import { generateEmbedding } from './openai'
import { SearchQuery, SearchResult, SearchFilters } from '@/types/railway-rules'

export class VectorSearchEngine {
  
  // Main search function with priority weighting
  async searchRules(query: SearchQuery): Promise<SearchResult[]> {
    try {
      const startTime = Date.now()
      
      // Generate embedding for the query
      const queryEmbedding = await generateEmbedding(query.query)
      
      // Set default parameters
      const threshold = query.threshold || 0.7
      const limit = query.limit || 10
      const priorityBoost = 0.15 // Higher boost for priority weighting
      
      // Execute similarity search with priority weighting
      const { data, error } = await supabase.rpc('similarity_search_with_priority', {
        query_embedding: queryEmbedding,
        similarity_threshold: threshold,
        match_count: limit * 2, // Get more results for filtering
        priority_boost: priorityBoost,
      })

      if (error) {
        console.error('Vector search error:', error)
        throw error
      }

      if (!data || data.length === 0) {
        return []
      }

      // Apply additional filters if specified
      let filteredResults = data
      
      if (query.filters) {
        filteredResults = this.applyFilters(data, query.filters)
      }

      // Convert to SearchResult format and enhance with keyword matching
      const searchResults: SearchResult[] = filteredResults
        .slice(0, limit)
        .map(item => {
          const matchedKeywords = this.findMatchedKeywords(query.query, item.chunk_text)
          
          return {
            rule: {
              id: item.id.toString(),
              document_type: item.document_type as any,
              volume: null,
              chapter_number: item.chapter_name ? 'N/A' : null,
              chapter_name: item.chapter_name,
              part_number: null,
              part_name: null,
              page_number: null,
              serial_number: null,
              rule_number: item.rule_number,
              sub_rule_number: null,
              full_text: item.full_text,
              chunk_text: item.chunk_text,
              chunk_number: 1,
              total_chunks: 1,
              priority_level: item.priority_level as any,
              status: 'active' as any,
              embedding: [],
              keywords: [],
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              metadata: item.metadata,
            },
            similarity_score: item.similarity_score,
            relevance_score: item.boosted_score,
            matched_keywords: matchedKeywords,
          }
        })

      const processingTime = Date.now() - startTime
      console.log(`Vector search completed in ${processingTime}ms, found ${searchResults.length} results`)

      return searchResults

    } catch (error) {
      console.error('Error in vector search:', error)
      throw error
    }
  }

  // Apply additional filters to search results
  private applyFilters(results: any[], filters: SearchFilters): any[] {
    let filtered = results

    if (filters.document_types && filters.document_types.length > 0) {
      filtered = filtered.filter(item => 
        filters.document_types!.includes(item.document_type)
      )
    }

    if (filters.priority_levels && filters.priority_levels.length > 0) {
      filtered = filtered.filter(item => 
        filters.priority_levels!.includes(item.priority_level)
      )
    }

    if (filters.rule_numbers && filters.rule_numbers.length > 0) {
      filtered = filtered.filter(item => 
        item.rule_number && filters.rule_numbers!.includes(item.rule_number)
      )
    }

    if (filters.date_range) {
      filtered = filtered.filter(item => {
        if (!item.issue_date) return true
        const itemDate = new Date(item.issue_date)
        const startDate = new Date(filters.date_range!.start)
        const endDate = new Date(filters.date_range!.end)
        return itemDate >= startDate && itemDate <= endDate
      })
    }

    return filtered
  }

  // Find keywords that match between query and content
  private findMatchedKeywords(query: string, content: string): string[] {
    const queryWords = query.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2)

    const contentWords = content.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)

    const matched = queryWords.filter(word => 
      contentWords.some(contentWord => 
        contentWord.includes(word) || word.includes(contentWord)
      )
    )

    return [...new Set(matched)] // Remove duplicates
  }

  // Search with automatic query expansion
  async searchWithExpansion(
    originalQuery: string,
    options: {
      expandTerms?: boolean
      includeRelated?: boolean
      threshold?: number
      limit?: number
    } = {}
  ): Promise<SearchResult[]> {
    const { expandTerms = true, includeRelated = true, threshold = 0.7, limit = 10 } = options

    // Start with original query
    let searchQueries = [originalQuery]

    if (expandTerms) {
      // Add railway-specific term expansions
      const expandedQueries = this.expandRailwayTerms(originalQuery)
      searchQueries.push(...expandedQueries)
    }

    // Execute searches for all query variations
    const allResults: SearchResult[] = []
    
    for (const queryText of searchQueries) {
      try {
        const results = await this.searchRules({
          query: queryText,
          threshold: threshold * 0.9, // Slightly lower threshold for expanded queries
          limit: Math.ceil(limit / searchQueries.length)
        })
        allResults.push(...results)
      } catch (error) {
        console.warn(`Search failed for query: ${queryText}`, error)
      }
    }

    // Deduplicate and re-rank results
    const uniqueResults = this.deduplicateResults(allResults)
    
    // Sort by relevance score and return top results
    return uniqueResults
      .sort((a, b) => b.relevance_score - a.relevance_score)
      .slice(0, limit)
  }

  // Expand railway-specific terms
  private expandRailwayTerms(query: string): string[] {
    const expansions: Record<string, string[]> = {
      'leave': ['casual leave', 'medical leave', 'earned leave', 'privilege leave'],
      'salary': ['pay', 'wages', 'remuneration', 'allowance'],
      'pension': ['retirement', 'superannuation', 'gratuity'],
      'pass': ['privilege ticket', 'complimentary pass', 'duty pass'],
      'promotion': ['advancement', 'upgradation', 'career progression'],
      'transfer': ['posting', 'relocation', 'deputation'],
      'discipline': ['disciplinary action', 'misconduct', 'penalty'],
      'overtime': ['extra duty', 'additional hours', 'OT'],
    }

    const expandedQueries: string[] = []
    const lowerQuery = query.toLowerCase()

    for (const [term, synonyms] of Object.entries(expansions)) {
      if (lowerQuery.includes(term)) {
        for (const synonym of synonyms) {
          const expandedQuery = query.toLowerCase().replace(term, synonym)
          if (expandedQuery !== query.toLowerCase()) {
            expandedQueries.push(expandedQuery)
          }
        }
      }
    }

    return expandedQueries.slice(0, 3) // Limit expansion queries
  }

  // Remove duplicate results based on rule content
  private deduplicateResults(results: SearchResult[]): SearchResult[] {
    const seen = new Set<string>()
    const unique: SearchResult[] = []

    for (const result of results) {
      const key = `${result.rule.document_type}-${result.rule.rule_number}-${result.rule.chunk_text.substring(0, 100)}`
      
      if (!seen.has(key)) {
        seen.add(key)
        unique.push(result)
      } else {
        // If we've seen this result, keep the one with higher relevance score
        const existingIndex = unique.findIndex(r => {
          const existingKey = `${r.rule.document_type}-${r.rule.rule_number}-${r.rule.chunk_text.substring(0, 100)}`
          return existingKey === key
        })
        
        if (existingIndex >= 0 && result.relevance_score > unique[existingIndex].relevance_score) {
          unique[existingIndex] = result
        }
      }
    }

    return unique
  }

  // Get search suggestions based on common queries
  async getSearchSuggestions(partialQuery: string): Promise<string[]> {
    if (partialQuery.length < 3) return []

    try {
      // Get recent queries that match the partial input
      const { data, error } = await supabase
        .from('user_queries')
        .select('query')
        .ilike('query', `%${partialQuery}%`)
        .order('created_at', { ascending: false })
        .limit(5)

      if (error) throw error

      const suggestions = data?.map(item => item.query) || []
      
      // Add common railway rule topics if no matches
      if (suggestions.length === 0) {
        const commonTopics = [
          'casual leave rules',
          'medical leave entitlement',
          'pension calculation',
          'pass rules for family',
          'disciplinary procedures',
          'overtime calculation',
          'promotion criteria',
          'transfer policy'
        ]
        
        return commonTopics.filter(topic => 
          topic.toLowerCase().includes(partialQuery.toLowerCase())
        )
      }

      return [...new Set(suggestions)] // Remove duplicates
    } catch (error) {
      console.error('Error getting search suggestions:', error)
      return []
    }
  }

  // Analyze search performance and quality
  async analyzeSearchQuality(
    query: string,
    results: SearchResult[]
  ): Promise<{
    averageScore: number
    scoreDistribution: { range: string; count: number }[]
    priorityDistribution: { priority: number; count: number }[]
    documentTypeDistribution: { type: string; count: number }[]
    recommendations: string[]
  }> {
    const scores = results.map(r => r.similarity_score)
    const averageScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0

    // Score distribution
    const scoreRanges = [
      { range: '0.9-1.0', min: 0.9, max: 1.0 },
      { range: '0.8-0.9', min: 0.8, max: 0.9 },
      { range: '0.7-0.8', min: 0.7, max: 0.8 },
      { range: '0.6-0.7', min: 0.6, max: 0.7 },
      { range: '<0.6', min: 0, max: 0.6 },
    ]

    const scoreDistribution = scoreRanges.map(range => ({
      range: range.range,
      count: scores.filter(score => score >= range.min && score < range.max).length
    }))

    // Priority distribution
    const priorityGroups = results.reduce((acc, result) => {
      const priority = result.rule.priority_level
      acc[priority] = (acc[priority] || 0) + 1
      return acc
    }, {} as Record<number, number>)

    const priorityDistribution = Object.entries(priorityGroups).map(([priority, count]) => ({
      priority: parseInt(priority),
      count
    }))

    // Document type distribution
    const typeGroups = results.reduce((acc, result) => {
      const type = result.rule.document_type
      acc[type] = (acc[type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const documentTypeDistribution = Object.entries(typeGroups).map(([type, count]) => ({
      type,
      count
    }))

    // Generate recommendations
    const recommendations: string[] = []
    
    if (averageScore < 0.7) {
      recommendations.push('Consider rephrasing your query for better results')
    }
    
    if (results.length < 3) {
      recommendations.push('Try using broader terms or synonyms')
    }
    
    if (priorityDistribution.every(p => p.priority > 2)) {
      recommendations.push('No recent updates found - results from source documents only')
    }

    return {
      averageScore,
      scoreDistribution,
      priorityDistribution,
      documentTypeDistribution,
      recommendations
    }
  }
}
