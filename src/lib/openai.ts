import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

if (!process.env.OPENAI_API_KEY) {
  throw new Error('Missing OpenAI API key')
}

// Generate embeddings for text chunks
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
      encoding_format: 'float',
    })

    return response.data[0].embedding
  } catch (error) {
    console.error('Error generating embedding:', error)
    throw error
  }
}

// Generate embeddings for multiple texts in batch
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: texts,
      encoding_format: 'float',
    })

    return response.data.map(item => item.embedding)
  } catch (error) {
    console.error('Error generating embeddings:', error)
    throw error
  }
}

// Generate chat completion using GPT-4o-mini
export async function generateChatResponse(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  maxTokens: number = 1000
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      max_tokens: maxTokens,
      temperature: 0.1, // Low temperature for consistent, factual responses
      top_p: 0.9,
    })

    return response.choices[0]?.message?.content || 'No response generated'
  } catch (error) {
    console.error('Error generating chat response:', error)
    throw error
  }
}

// System prompt for railway rules context
export const RAILWAY_RULES_SYSTEM_PROMPT = `You are an expert AI assistant specializing in Indian Railway rules and regulations. Your role is to provide accurate, helpful answers based on the provided railway documentation.

IMPORTANT GUIDELINES:
1. Always base your answers on the provided source documents
2. Include proper rule citations with document type and rule numbers
3. If information is not available in the sources, clearly state this
4. Prioritize information based on the hierarchy: Basic Rules > CPO Circulars > Master Circulars > Source Rules
5. Be concise but comprehensive in your responses
6. Use clear, professional language suitable for railway employees
7. When multiple sources conflict, mention this and explain the priority system

RESPONSE FORMAT:
- Start with a direct answer to the question
- Provide relevant details and context
- End with proper citations in the format: [Document Type - Rule Number]
- If applicable, mention the priority level of the information

Remember: You are helping railway employees and stakeholders get accurate information about rules and procedures. Accuracy and proper citation are crucial.`

// Helper function to create messages for RAG pipeline
export function createRAGMessages(
  userQuery: string,
  relevantSources: Array<{
    content: string
    document_type: string
    rule_number?: string
    priority_level: number
  }>
): Array<{ role: 'system' | 'user'; content: string }> {
  const sourceContext = relevantSources
    .map((source, index) => 
      `Source ${index + 1} (Priority ${source.priority_level}, ${source.document_type}${source.rule_number ? ` - Rule ${source.rule_number}` : ''}):
${source.content}`
    )
    .join('\n\n')

  const contextualPrompt = `${RAILWAY_RULES_SYSTEM_PROMPT}

RELEVANT SOURCES:
${sourceContext}

Please answer the following question based on the provided sources:`

  return [
    { role: 'system', content: contextualPrompt },
    { role: 'user', content: userQuery }
  ]
}
