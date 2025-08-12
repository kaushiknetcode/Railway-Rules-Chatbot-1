'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Upload, FileText, AlertCircle, CheckCircle, Loader2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DocumentType } from '@/types/railway-rules'

interface UploadProgress {
  file: File
  documentType: DocumentType
  status: 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  message: string
  result?: {
    processed_rows: number
    generated_vectors: number
    processing_time_ms: number
    errors: string[]
  }
}

const DOCUMENT_TYPES: Array<{ value: DocumentType; label: string; description: string; priority: number }> = [
  { value: 'basic_rules', label: 'Basic Rules', description: 'Fundamental railway rules and regulations', priority: 1 },
  { value: 'cpo_circulars', label: 'CPO Circulars', description: 'Chief Personnel Officer circulars', priority: 2 },
  { value: 'master_circulars', label: 'Master Circulars', description: 'Compiled master circulars', priority: 3 },
  { value: 'irec', label: 'IREC Rules', description: 'Indian Railway Establishment Code', priority: 4 },
  { value: 'irem', label: 'IREM Rules', description: 'Indian Railway Establishment Manual', priority: 4 },
  { value: 'dar_manual', label: 'D&AR Manual', description: 'Discipline and Appeal Rules Manual', priority: 4 },
  { value: 'pension_rules', label: 'Pension Rules', description: 'Railway pension and retirement rules', priority: 4 },
  { value: 'pass_rules', label: 'Pass Rules', description: 'Railway pass and travel rules', priority: 4 },
  { value: 'model_sop', label: 'Model SOP', description: 'Standard Operating Procedures', priority: 4 }
]

export default function FileUpload() {
  const [uploads, setUploads] = useState<UploadProgress[]>([])
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    handleFiles(files)
  }

  const handleFiles = (files: File[]) => {
    const excelFiles = files.filter(file => 
      file.name.endsWith('.xlsx') || file.name.endsWith('.xls')
    )

    if (excelFiles.length === 0) {
      alert('Please select Excel files (.xlsx or .xls)')
      return
    }

    // Add files to upload queue with pending status
    const newUploads: UploadProgress[] = excelFiles.map(file => ({
      file,
      documentType: 'basic_rules', // Default, user will select
      status: 'uploading',
      progress: 0,
      message: 'Ready to upload - please select document type'
    }))

    setUploads(prev => [...prev, ...newUploads])
  }

  const updateDocumentType = (uploadIndex: number, documentType: DocumentType) => {
    setUploads(prev => prev.map((upload, index) => 
      index === uploadIndex 
        ? { ...upload, documentType, message: 'Ready to process' }
        : upload
    ))
  }

  const startUpload = async (uploadIndex: number, replaceExisting: boolean = false) => {
    const upload = uploads[uploadIndex]
    if (!upload) return

    // Update status to processing
    setUploads(prev => prev.map((u, index) => 
      index === uploadIndex 
        ? { ...u, status: 'processing', progress: 10, message: 'Uploading file...' }
        : u
    ))

    try {
      const formData = new FormData()
      formData.append('file', upload.file)
      formData.append('documentType', upload.documentType)
      formData.append('replaceExisting', replaceExisting.toString())

      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Upload failed')
      }

      if (!data.success) {
        throw new Error(data.error || 'Processing failed')
      }

      // Update with success
      setUploads(prev => prev.map((u, index) => 
        index === uploadIndex 
          ? { 
              ...u, 
              status: 'completed', 
              progress: 100, 
              message: `Successfully processed ${data.data.processed_rows} rows`,
              result: data.data
            }
          : u
      ))

    } catch (error) {
      console.error('Upload error:', error)
      setUploads(prev => prev.map((u, index) => 
        index === uploadIndex 
          ? { 
              ...u, 
              status: 'error', 
              progress: 0, 
              message: error instanceof Error ? error.message : 'Upload failed'
            }
          : u
      ))
    }
  }

  const removeUpload = (uploadIndex: number) => {
    setUploads(prev => prev.filter((_, index) => index !== uploadIndex))
  }

  const getStatusIcon = (status: UploadProgress['status']) => {
    switch (status) {
      case 'uploading':
        return <Upload className="h-4 w-4 text-blue-500" />
      case 'processing':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />
    }
  }

  const getStatusColor = (status: UploadProgress['status']) => {
    switch (status) {
      case 'uploading':
        return 'border-blue-200 bg-blue-50'
      case 'processing':
        return 'border-blue-200 bg-blue-50'
      case 'completed':
        return 'border-green-200 bg-green-50'
      case 'error':
        return 'border-red-200 bg-red-50'
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Railway Rules Excel Files
          </CardTitle>
          <CardDescription>
            Upload Excel files containing railway rules. Supported formats: .xlsx, .xls
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
              dragActive 
                ? "border-railway-blue bg-railway-blue/5" 
                : "border-muted-foreground/25 hover:border-railway-blue/50"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <div className="space-y-2">
              <p className="text-lg font-medium">
                Drop Excel files here or click to browse
              </p>
              <p className="text-sm text-muted-foreground">
                Supports .xlsx and .xls files up to 50MB each
              </p>
            </div>
            <Button 
              variant="outline" 
              className="mt-4"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse Files
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        </CardContent>
      </Card>

      {/* Document Type Guide */}
      <Card>
        <CardHeader>
          <CardTitle>Document Types & Priority Levels</CardTitle>
          <CardDescription>
            Select the appropriate document type for each file. Priority affects search ranking.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {DOCUMENT_TYPES.map((type) => (
              <div key={type.value} className="p-3 border rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-medium text-sm">{type.label}</h4>
                  <span className={cn(
                    "px-2 py-1 rounded text-xs font-medium",
                    type.priority === 1 ? "bg-green-100 text-green-700" :
                    type.priority === 2 ? "bg-blue-100 text-blue-700" :
                    type.priority === 3 ? "bg-yellow-100 text-yellow-700" :
                    "bg-gray-100 text-gray-700"
                  )}>
                    Priority {type.priority}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{type.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Upload Queue */}
      {uploads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Upload Queue ({uploads.length} files)</CardTitle>
            <CardDescription>
              Configure and process your Excel files
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {uploads.map((upload, index) => (
                <div 
                  key={index} 
                  className={cn(
                    "border rounded-lg p-4 transition-colors",
                    getStatusColor(upload.status)
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      {getStatusIcon(upload.status)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-sm truncate">{upload.file.name}</p>
                          <span className="text-xs text-muted-foreground">
                            ({(upload.file.size / 1024 / 1024).toFixed(1)} MB)
                          </span>
                        </div>
                        
                        {/* Document Type Selector */}
                        {upload.status === 'uploading' && (
                          <div className="flex items-center gap-2 mb-2">
                            <label className="text-xs font-medium">Document Type:</label>
                            <select
                              value={upload.documentType}
                              onChange={(e) => updateDocumentType(index, e.target.value as DocumentType)}
                              className="text-xs border rounded px-2 py-1"
                            >
                              {DOCUMENT_TYPES.map((type) => (
                                <option key={type.value} value={type.value}>
                                  {type.label} (Priority {type.priority})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        
                        <p className="text-xs text-muted-foreground mb-2">{upload.message}</p>
                        
                        {/* Progress Bar */}
                        {upload.status === 'processing' && (
                          <div className="w-full bg-muted rounded-full h-2 mb-2">
                            <div 
                              className="bg-railway-blue h-2 rounded-full transition-all duration-300"
                              style={{ width: `${upload.progress}%` }}
                            />
                          </div>
                        )}
                        
                        {/* Results */}
                        {upload.result && upload.status === 'completed' && (
                          <div className="text-xs space-y-1 mt-2">
                            <div className="flex justify-between">
                              <span>Processed Rows:</span>
                              <span className="font-medium">{upload.result.processed_rows}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Generated Vectors:</span>
                              <span className="font-medium">{upload.result.generated_vectors}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Processing Time:</span>
                              <span className="font-medium">{upload.result.processing_time_ms}ms</span>
                            </div>
                            {upload.result.errors.length > 0 && (
                              <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                                <p className="text-xs font-medium text-yellow-700">Warnings:</p>
                                <ul className="text-xs text-yellow-600 mt-1">
                                  {upload.result.errors.map((error, i) => (
                                    <li key={i}>• {error}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      {upload.status === 'uploading' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => startUpload(index, false)}
                            className="bg-railway-blue hover:bg-railway-blue/90"
                          >
                            Process
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => startUpload(index, true)}
                          >
                            Replace Existing
                          </Button>
                        </>
                      )}
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeUpload(index)}
                        className="h-8 w-8 p-0"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Processing Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Processing Instructions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-medium mb-2">📁 File Requirements</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Excel format (.xlsx or .xls)</li>
                <li>• Maximum 50MB per file</li>
                <li>• Must contain required columns</li>
                <li>• UTF-8 encoding recommended</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">⚙️ Processing Steps</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• 1. File validation and structure check</li>
                <li>• 2. Intelligent text chunking</li>
                <li>• 3. OpenAI embedding generation</li>
                <li>• 4. Vector storage in database</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">🎯 Priority System</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Priority 1: Basic Rules (highest)</li>
                <li>• Priority 2: CPO Circulars</li>
                <li>• Priority 3: Master Circulars</li>
                <li>• Priority 4: Source Rules (lowest)</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">💡 Tips</h4>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Upload Basic Rules first</li>
                <li>• Use "Replace Existing" for updates</li>
                <li>• Monitor processing progress</li>
                <li>• Check for warnings after upload</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
