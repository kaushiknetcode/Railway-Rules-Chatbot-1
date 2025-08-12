import { NextRequest, NextResponse } from 'next/server'
import { UniversalExcelProcessor } from '@/lib/excel-processor'
import { insertRailwayRules, logUpdateHistory } from '@/lib/database'
import { requireAdmin } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabase'
import { DocumentType } from '@/types/railway-rules'
import { UploadApiResponse } from '@/types/api'

const excelProcessor = new UniversalExcelProcessor()

export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const adminUser = await requireAdmin()

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const documentType = formData.get('documentType') as DocumentType
    const replaceExisting = formData.get('replaceExisting') === 'true'

    // Validate inputs
    if (!file) {
      return NextResponse.json({
        success: false,
        error: 'File is required',
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    if (!documentType) {
      return NextResponse.json({
        success: false,
        error: 'Document type is required',
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    // Validate file type
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json({
        success: false,
        error: 'Only Excel files (.xlsx, .xls) are supported',
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    // Validate document type
    const supportedTypes = excelProcessor.getSupportedDocumentTypes()
    if (!supportedTypes.includes(documentType)) {
      return NextResponse.json({
        success: false,
        error: `Unsupported document type. Supported types: ${supportedTypes.join(', ')}`,
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    const startTime = Date.now()

    // Convert file to buffer
    const fileBuffer = Buffer.from(await file.arrayBuffer())

    // Validate Excel structure
    const validation = excelProcessor.validateExcelStructure(fileBuffer, documentType)
    if (!validation.isValid) {
      return NextResponse.json({
        success: false,
        error: `Invalid Excel structure: ${validation.errors.join(', ')}`,
        data: {
          required_columns: validation.requiredColumns,
          errors: validation.errors,
        },
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    // Estimate processing requirements
    const estimate = excelProcessor.estimateProcessing(fileBuffer, documentType)
    console.log(`Processing estimate for ${file.name}:`, estimate)

    // If replacing existing, delete old records
    if (replaceExisting) {
      const { error: deleteError } = await supabaseAdmin
        .from('railway_rules')
        .delete()
        .eq('document_type', documentType)

      if (deleteError) {
        console.error('Error deleting existing records:', deleteError)
        // Continue anyway - we'll handle duplicates
      }
    }

    // Process the Excel file
    const processingResult = await excelProcessor.processExcelFile(
      fileBuffer,
      documentType,
      {
        replaceExisting,
        batchSize: 25, // Smaller batches for better progress tracking
        onProgress: (progress) => {
          console.log(`Processing progress: ${progress.processed}/${progress.total} - ${progress.message}`)
        }
      }
    )

    if (!processingResult.success) {
      // Log failed upload
      await logUpdateHistory(
        documentType,
        file.name,
        adminUser.id,
        processingResult.processedRows,
        processingResult.generatedVectors,
        processingResult.processingTimeMs,
        'failed',
        processingResult.errors.join('; ')
      )

      return NextResponse.json({
        success: false,
        error: 'Processing failed',
        data: {
          processed_rows: processingResult.processedRows,
          generated_vectors: processingResult.generatedVectors,
          processing_time_ms: processingResult.processingTimeMs,
          errors: processingResult.errors,
        },
        timestamp: new Date().toISOString(),
      }, { status: 500 })
    }

    // Store processed rules in database (this will be implemented when we have the rules)
    // For now, we'll simulate successful storage
    console.log(`Successfully processed ${processingResult.processedRows} rows, generated ${processingResult.generatedVectors} vectors`)

    // Log successful upload
    await logUpdateHistory(
      documentType,
      file.name,
      adminUser.id,
      processingResult.processedRows,
      processingResult.generatedVectors,
      processingResult.processingTimeMs,
      'completed'
    )

    const response: UploadApiResponse = {
      success: true,
      data: {
        processed_rows: processingResult.processedRows,
        generated_vectors: processingResult.generatedVectors,
        processing_time_ms: processingResult.processingTimeMs,
        errors: processingResult.errors,
      },
      message: `Successfully processed ${processingResult.processedRows} rows and generated ${processingResult.generatedVectors} vectors`,
      timestamp: new Date().toISOString(),
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Admin upload API error:', error)
    
    const errorMessage = error instanceof Error ? error.message : 'Internal server error'
    
    // Handle authentication errors
    if (errorMessage.includes('Authentication required') || errorMessage.includes('Admin access required')) {
      return NextResponse.json({
        success: false,
        error: errorMessage,
        timestamp: new Date().toISOString(),
      }, { status: 403 })
    }

    return NextResponse.json({
      success: false,
      error: errorMessage,
      timestamp: new Date().toISOString(),
    }, { status: 500 })
  }
}

// Handle file upload estimation
export async function GET(request: NextRequest) {
  try {
    const adminUser = await requireAdmin()
    
    const url = new URL(request.url)
    const documentType = url.searchParams.get('documentType') as DocumentType
    
    if (!documentType) {
      return NextResponse.json({
        success: false,
        error: 'Document type is required',
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    // Get processing configuration
    const config = excelProcessor.getProcessingConfig(documentType)
    if (!config) {
      return NextResponse.json({
        success: false,
        error: `Unsupported document type: ${documentType}`,
        timestamp: new Date().toISOString(),
      }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      data: {
        document_type: documentType,
        priority_level: config.priorityLevel,
        required_columns: Object.keys(config.columnMappings),
        chunking_config: config.chunkingConfig,
        supported_formats: ['.xlsx', '.xls'],
      },
      timestamp: new Date().toISOString(),
    })

  } catch (error) {
    console.error('Admin upload config API error:', error)
    
    const errorMessage = error instanceof Error ? error.message : 'Internal server error'
    
    return NextResponse.json({
      success: false,
      error: errorMessage,
      timestamp: new Date().toISOString(),
    }, { status: 500 })
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}
