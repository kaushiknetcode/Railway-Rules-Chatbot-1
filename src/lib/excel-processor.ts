import * as XLSX from 'xlsx'
import { RailwayRule, DocumentType, PriorityLevel, ExcelProcessingConfig } from '@/types/railway-rules'
import { generateEmbeddings } from './openai'

export class UniversalExcelProcessor {
  private config: Map<DocumentType, ExcelProcessingConfig> = new Map()

  constructor() {
    this.initializeConfigurations()
  }

  private initializeConfigurations() {
    // Basic Rules Configuration (Priority 1)
    this.config.set('BASIC_RULE', {
      documentType: 'BASIC_RULE',
      priorityLevel: 1,
      columnMappings: {
        'Topic': 'topic',
        'Question Patterns': 'question_patterns',
        'Rule Number': 'rule_number',
        'Full Text': 'full_text',
        'Keywords': 'keywords',
        'Notes': 'notes'
      },
      chunkingConfig: {
        size: 300,
        overlap: 50,
        preserveStructure: true
      }
    })

    // CPO Circulars Configuration (Priority 2)
    this.config.set('CPO_CIRCULAR', {
      documentType: 'CPO_CIRCULAR',
      priorityLevel: 2,
      columnMappings: {
        'CPO Number': 'cpo_number',
        'RBE Number': 'rbe_number',
        'Date': 'issue_date',
        'Subject': 'subject',
        'Content': 'full_text'
      },
      chunkingConfig: {
        size: 400,
        overlap: 75,
        preserveStructure: true
      }
    })

    // Master Circulars Configuration (Priority 3)
    this.config.set('MASTER_CIRCULAR', {
      documentType: 'MASTER_CIRCULAR',
      priorityLevel: 3,
      columnMappings: {
        'Master Circular Number': 'master_circular_number',
        'Master Circular Name': 'master_circular_name',
        'Rule Number': 'rule_number',
        'Sub Rule Number': 'sub_rule_number',
        'Full Text': 'full_text'
      },
      chunkingConfig: {
        size: 400,
        overlap: 50,
        preserveStructure: true
      }
    })

    // IREC & IREM Configuration (Priority 4)
    this.config.set('IREC', {
      documentType: 'IREC',
      priorityLevel: 4,
      columnMappings: {
        'Document Type': 'document_type',
        'Chapter Number': 'chapter_number',
        'Chapter Name': 'chapter_name',
        'Rule Number': 'rule_number',
        'Full Text': 'full_text'
      },
      chunkingConfig: {
        size: 400,
        overlap: 50,
        preserveStructure: true
      }
    })

    this.config.set('IREM', {
      documentType: 'IREM',
      priorityLevel: 4,
      columnMappings: {
        'Document Type': 'document_type',
        'Chapter Number': 'chapter_number',
        'Chapter Name': 'chapter_name',
        'Rule Number': 'rule_number',
        'Full Text': 'full_text'
      },
      chunkingConfig: {
        size: 400,
        overlap: 50,
        preserveStructure: true
      }
    })

    // D&AR Configuration (Priority 4)
    this.config.set('DAR', {
      documentType: 'DAR',
      priorityLevel: 4,
      columnMappings: {
        'Document Type': 'document_type',
        'Part Number': 'part_number',
        'Part Name': 'part_name',
        'Rule Number': 'rule_number',
        'Full Text': 'full_text'
      },
      chunkingConfig: {
        size: 400,
        overlap: 50,
        preserveStructure: true
      }
    })

    // Pension Rules Configuration (Priority 4)
    this.config.set('PENSION_RULES', {
      documentType: 'PENSION_RULES',
      priorityLevel: 4,
      columnMappings: {
        'Document Type': 'document_type',
        'Chapter Number': 'chapter_number',
        'Chapter Name': 'chapter_name',
        'Rule Number': 'rule_number',
        'Full Text': 'full_text'
      },
      chunkingConfig: {
        size: 400,
        overlap: 50,
        preserveStructure: true
      }
    })

    // Pass Rules Configuration (Priority 4)
    this.config.set('PASS_RULES', {
      documentType: 'PASS_RULES',
      priorityLevel: 4,
      columnMappings: {
        'Document Type': 'document_type',
        'Rule Number': 'rule_number',
        'Full Text': 'full_text'
      },
      chunkingConfig: {
        size: 350,
        overlap: 50,
        preserveStructure: true
      }
    })

    // Model SOP Configuration (Priority 4)
    this.config.set('MODEL_SOP', {
      documentType: 'MODEL_SOP',
      priorityLevel: 4,
      columnMappings: {
        'Document Type': 'document_type',
        'Part Name': 'part_name',
        'Page Number': 'page_number',
        'Serial Number': 'serial_number',
        'Nature of Power': 'nature_of_power',
        'PHOD/CHOD/HOD': 'authority_phod',
        'DRM/ADRM/SAG': 'authority_drm',
        'Divisional Officers': 'authority_divisional',
        'Remarks': 'remarks',
        'Notes': 'notes'
      },
      chunkingConfig: {
        size: 300,
        overlap: 40,
        preserveStructure: true
      }
    })
  }

  // Main processing function
  async processExcelFile(
    file: Buffer | string,
    documentType: DocumentType,
    options: {
      replaceExisting?: boolean
      batchSize?: number
      onProgress?: (progress: { processed: number; total: number; message: string }) => void
    } = {}
  ): Promise<{
    success: boolean
    processedRows: number
    generatedVectors: number
    errors: string[]
    processingTimeMs: number
  }> {
    const startTime = Date.now()
    const { replaceExisting = false, batchSize = 50, onProgress } = options
    const errors: string[] = []
    let processedRows = 0
    let generatedVectors = 0

    try {
      onProgress?.({ processed: 0, total: 0, message: 'Reading Excel file...' })

      // Read Excel file
      const workbook = typeof file === 'string' 
        ? XLSX.readFile(file) 
        : XLSX.read(file, { type: 'buffer' })
      
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]
      const rawData = XLSX.utils.sheet_to_json(worksheet)

      if (!rawData || rawData.length === 0) {
        throw new Error('Excel file is empty or invalid')
      }

      onProgress?.({ processed: 0, total: rawData.length, message: 'Processing rows...' })

      // Get configuration for this document type
      const config = this.config.get(documentType)
      if (!config) {
        throw new Error(`No configuration found for document type: ${documentType}`)
      }

      // Process rows in batches
      const allRules: Omit<RailwayRule, 'id' | 'created_at' | 'updated_at'>[] = []

      for (let i = 0; i < rawData.length; i += batchSize) {
        const batch = rawData.slice(i, i + batchSize)
        
        for (const row of batch) {
          try {
            const rules = await this.processRow(row as any, config)
            allRules.push(...rules)
            processedRows++
            
            onProgress?.({ 
              processed: processedRows, 
              total: rawData.length, 
              message: `Processing row ${processedRows}/${rawData.length}...` 
            })
          } catch (error) {
            const errorMsg = `Row ${processedRows + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`
            errors.push(errorMsg)
            console.error(errorMsg)
          }
        }
      }

      if (allRules.length === 0) {
        throw new Error('No valid rules processed from Excel file')
      }

      onProgress?.({ processed: processedRows, total: rawData.length, message: 'Generating embeddings...' })

      // Generate embeddings for all chunks
      const textChunks = allRules.map(rule => rule.chunk_text)
      const embeddings = await generateEmbeddings(textChunks)
      
      // Add embeddings to rules
      allRules.forEach((rule, index) => {
        rule.embedding = embeddings[index]
      })

      generatedVectors = embeddings.length

      onProgress?.({ processed: processedRows, total: rawData.length, message: 'Storing in database...' })

      // Store in database (will be implemented in database.ts)
      // For now, we'll return the processed data
      
      const processingTimeMs = Date.now() - startTime

      return {
        success: true,
        processedRows,
        generatedVectors,
        errors,
        processingTimeMs
      }

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown processing error'
      errors.push(errorMsg)
      
      return {
        success: false,
        processedRows,
        generatedVectors,
        errors,
        processingTimeMs: Date.now() - startTime
      }
    }
  }

  // Process individual row based on document type
  private async processRow(
    row: Record<string, any>,
    config: ExcelProcessingConfig
  ): Promise<Omit<RailwayRule, 'id' | 'created_at' | 'updated_at'>[]> {
    const { documentType, priorityLevel, columnMappings, chunkingConfig } = config

    // Extract and map fields based on configuration
    const mappedData: Partial<RailwayRule> = {
      document_type: documentType,
      priority_level: priorityLevel,
      status: 'active'
    }

    // Map Excel columns to database fields
    for (const [excelColumn, dbField] of Object.entries(columnMappings)) {
      const value = row[excelColumn]
      if (value !== undefined && value !== null && value !== '') {
        if (dbField === 'question_patterns' || dbField === 'keywords') {
          // Handle array fields
          mappedData[dbField as keyof RailwayRule] = typeof value === 'string' 
            ? value.split(',').map(s => s.trim()).filter(s => s.length > 0)
            : value
        } else if (dbField === 'issue_date') {
          // Handle date fields
          mappedData[dbField] = this.parseDate(value)
        } else {
          mappedData[dbField as keyof RailwayRule] = value
        }
      }
    }

    // Ensure required fields
    if (!mappedData.full_text) {
      throw new Error('Missing required field: full_text')
    }

    // Generate chunks
    const chunks = this.chunkText(mappedData.full_text, chunkingConfig)
    
    // Create rule objects for each chunk
    const rules: Omit<RailwayRule, 'id' | 'created_at' | 'updated_at'>[] = chunks.map((chunk, index) => ({
      ...mappedData,
      chunk_text: chunk,
      chunk_number: index + 1,
      total_chunks: chunks.length,
      keywords: this.extractKeywords(chunk),
    } as Omit<RailwayRule, 'id' | 'created_at' | 'updated_at'>))

    return rules
  }

  // Intelligent text chunking
  private chunkText(
    text: string, 
    config: { size: number; overlap: number; preserveStructure: boolean }
  ): string[] {
    if (!text || text.trim().length === 0) {
      return ['']
    }

    const { size, overlap, preserveStructure } = config
    const chunks: string[] = []

    if (preserveStructure) {
      // Try to chunk by sentences first
      const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
      let currentChunk = ''

      for (const sentence of sentences) {
        const trimmedSentence = sentence.trim()
        if (!trimmedSentence) continue

        const potentialChunk = currentChunk + (currentChunk ? '. ' : '') + trimmedSentence

        if (potentialChunk.length <= size) {
          currentChunk = potentialChunk
        } else {
          if (currentChunk) {
            chunks.push(currentChunk + '.')
          }
          currentChunk = trimmedSentence
        }
      }

      if (currentChunk) {
        chunks.push(currentChunk + '.')
      }
    } else {
      // Simple character-based chunking
      for (let i = 0; i < text.length; i += size - overlap) {
        const chunk = text.slice(i, i + size)
        if (chunk.trim()) {
          chunks.push(chunk.trim())
        }
      }
    }

    return chunks.length > 0 ? chunks : [text]
  }

  // Extract keywords from text
  private extractKeywords(text: string): string[] {
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
      'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
      'will', 'would', 'could', 'should', 'may', 'might', 'can', 'shall', 'must'
    ])

    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word))
      .slice(0, 10) // Limit to top 10 keywords
  }

  // Parse date from various formats
  private parseDate(value: any): string | undefined {
    if (!value) return undefined

    try {
      if (value instanceof Date) {
        return value.toISOString().split('T')[0]
      }

      if (typeof value === 'string') {
        const date = new Date(value)
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0]
        }
      }

      if (typeof value === 'number') {
        // Excel serial date
        const date = new Date((value - 25569) * 86400 * 1000)
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0]
        }
      }
    } catch (error) {
      console.warn('Failed to parse date:', value)
    }

    return undefined
  }

  // Validate Excel file structure
  validateExcelStructure(
    file: Buffer | string,
    documentType: DocumentType
  ): { isValid: boolean; errors: string[]; requiredColumns: string[] } {
    const errors: string[] = []
    
    try {
      const workbook = typeof file === 'string' 
        ? XLSX.readFile(file) 
        : XLSX.read(file, { type: 'buffer' })
      
      if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
        errors.push('Excel file has no worksheets')
        return { isValid: false, errors, requiredColumns: [] }
      }

      const worksheet = workbook.Sheets[workbook.SheetNames[0]]
      const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
      
      if (!data || data.length < 2) {
        errors.push('Excel file must have at least a header row and one data row')
        return { isValid: false, errors, requiredColumns: [] }
      }

      const headers = data[0] as string[]
      const config = this.config.get(documentType)
      
      if (!config) {
        errors.push(`No configuration found for document type: ${documentType}`)
        return { isValid: false, errors, requiredColumns: [] }
      }

      const requiredColumns = Object.keys(config.columnMappings)
      const missingColumns = requiredColumns.filter(col => !headers.includes(col))
      
      if (missingColumns.length > 0) {
        errors.push(`Missing required columns: ${missingColumns.join(', ')}`)
      }

      return {
        isValid: errors.length === 0,
        errors,
        requiredColumns
      }

    } catch (error) {
      errors.push(`Failed to read Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`)
      return { isValid: false, errors, requiredColumns: [] }
    }
  }

  // Get processing configuration for a document type
  getProcessingConfig(documentType: DocumentType): ExcelProcessingConfig | undefined {
    return this.config.get(documentType)
  }

  // Get all supported document types
  getSupportedDocumentTypes(): DocumentType[] {
    return Array.from(this.config.keys())
  }

  // Estimate processing time and resources
  estimateProcessing(
    file: Buffer | string,
    documentType: DocumentType
  ): {
    estimatedRows: number
    estimatedChunks: number
    estimatedVectors: number
    estimatedProcessingTime: string
    estimatedCost: string
  } {
    try {
      const workbook = typeof file === 'string' 
        ? XLSX.readFile(file) 
        : XLSX.read(file, { type: 'buffer' })
      
      const worksheet = workbook.Sheets[workbook.SheetNames[0]]
      const data = XLSX.utils.sheet_to_json(worksheet)
      
      const config = this.config.get(documentType)
      const avgChunksPerRow = config ? Math.ceil(500 / config.chunkingConfig.size) : 2
      
      const estimatedRows = data.length
      const estimatedChunks = estimatedRows * avgChunksPerRow
      const estimatedVectors = estimatedChunks
      
      // Rough time estimates (seconds)
      const processingTime = Math.ceil(estimatedRows * 0.1 + estimatedVectors * 0.05)
      
      // OpenAI embedding cost estimate ($0.02 per 1M tokens, ~750 tokens per chunk)
      const estimatedTokens = estimatedChunks * 750
      const estimatedCost = (estimatedTokens / 1000000) * 0.02

      return {
        estimatedRows,
        estimatedChunks,
        estimatedVectors,
        estimatedProcessingTime: `${Math.floor(processingTime / 60)}m ${processingTime % 60}s`,
        estimatedCost: `$${estimatedCost.toFixed(4)}`
      }
    } catch (error) {
      return {
        estimatedRows: 0,
        estimatedChunks: 0,
        estimatedVectors: 0,
        estimatedProcessingTime: 'Unknown',
        estimatedCost: 'Unknown'
      }
    }
  }
}
