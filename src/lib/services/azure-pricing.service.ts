/**
 * Azure Pricing Service
 *
 * Fetches Azure OpenAI pricing from the Azure Retail Prices API.
 * Prices are cached for 24 hours to minimize API calls.
 *
 * API Docs: https://learn.microsoft.com/en-us/rest/api/cost-management/retail-prices/azure-retail-prices
 */

const AZURE_PRICES_API = 'https://prices.azure.com/api/retail/prices'
const FILTER = "serviceName eq 'Cognitive Services' and contains(productName, 'OpenAI')"
const CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

export interface AzureOpenAIPrice {
  skuName: string
  productName: string
  meterName: string
  unitPrice: number
  unitOfMeasure: string
  armRegionName: string
  type: 'input' | 'output' | 'unknown'
}

export interface ModelPricing {
  model: string
  inputPricePer1K: number
  outputPricePer1K: number
}

interface AzurePriceItem {
  skuName: string
  productName: string
  meterName: string
  unitPrice: number
  unitOfMeasure: string
  armRegionName: string
  effectiveStartDate: string
}

interface AzurePricesResponse {
  Items: AzurePriceItem[]
  NextPageLink: string | null
  Count: number
}

// In-memory cache
let priceCache: {
  data: Map<string, ModelPricing>
  expires: number
} | null = null

/**
 * Parse model name from Azure pricing data.
 * Azure uses various naming patterns like "gpt-4o-0806", "gpt-4-turbo-128K", etc.
 */
function parseModelName(meterName: string, productName: string): string | null {
  // Common patterns in meterName:
  // "gpt-4o-0806 Input" -> "gpt-4o"
  // "gpt-4-turbo-128K Output" -> "gpt-4-turbo"
  // "text-embedding-3-large Input" -> "text-embedding-3-large"

  const meterLower = meterName.toLowerCase()

  // Remove input/output/batch suffixes and date codes
  const cleaned = meterLower
    .replace(/\s*(input|output|batch|cached|realtime-audio)\s*/gi, '')
    .replace(/-\d{4}$/g, '') // Remove date codes like -0806
    .trim()

  if (!cleaned) return null

  // Return normalized model name
  return cleaned
}

/**
 * Determine if this is an input or output price based on meter name
 */
function getPriceType(meterName: string): 'input' | 'output' | 'unknown' {
  const lower = meterName.toLowerCase()
  if (lower.includes('input') || lower.includes('prompt')) return 'input'
  if (lower.includes('output') || lower.includes('completion')) return 'output'
  return 'unknown'
}

/**
 * Fetch pricing from Azure Retail Prices API with pagination support
 */
async function fetchAllPrices(): Promise<AzurePriceItem[]> {
  const allItems: AzurePriceItem[] = []
  let url: string | null = `${AZURE_PRICES_API}?api-version=2023-01-01-preview&$filter=${encodeURIComponent(FILTER)}`

  while (url) {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Azure Prices API error: ${response.status}`)
    }

    const data: AzurePricesResponse = await response.json()
    allItems.push(...data.Items)

    url = data.NextPageLink
  }

  return allItems
}

/**
 * Build a pricing map from raw Azure price data.
 * Groups by model and extracts input/output prices.
 */
function buildPricingMap(items: AzurePriceItem[]): Map<string, ModelPricing> {
  const modelPrices = new Map<string, { input?: number; output?: number }>()

  for (const item of items) {
    // Skip non-token pricing (like PTUs, hosting, etc.)
    if (!item.unitOfMeasure.includes('Token')) continue

    // Skip batch pricing - we want standard pricing
    if (item.meterName.toLowerCase().includes('batch')) continue

    const modelName = parseModelName(item.meterName, item.productName)
    if (!modelName) continue

    const priceType = getPriceType(item.meterName)
    if (priceType === 'unknown') continue

    // Get or create price entry for this model
    const existing = modelPrices.get(modelName) || {}

    // Prefer global/standard pricing over regional
    // Azure uses "Global" or empty string for global deployments
    const isGlobal = !item.armRegionName || item.armRegionName.toLowerCase() === 'global'

    // Update price if we don't have one yet, or if this is global pricing
    if (priceType === 'input' && (existing.input === undefined || isGlobal)) {
      existing.input = item.unitPrice
    }
    if (priceType === 'output' && (existing.output === undefined || isGlobal)) {
      existing.output = item.unitPrice
    }

    modelPrices.set(modelName, existing)
  }

  // Convert to ModelPricing format
  const result = new Map<string, ModelPricing>()
  for (const [model, prices] of modelPrices) {
    // Only include models where we have both input and output prices
    if (prices.input !== undefined && prices.output !== undefined) {
      result.set(model, {
        model,
        inputPricePer1K: prices.input,
        outputPricePer1K: prices.output,
      })
    }
  }

  return result
}

/**
 * Get Azure OpenAI pricing, fetching from API if cache is stale.
 * Cached for 24 hours.
 */
export async function getAzureOpenAIPricing(): Promise<Map<string, ModelPricing>> {
  // Return cached data if still valid
  if (priceCache && Date.now() < priceCache.expires) {
    return priceCache.data
  }

  try {
    const items = await fetchAllPrices()
    const pricingMap = buildPricingMap(items)

    // Update cache
    priceCache = {
      data: pricingMap,
      expires: Date.now() + CACHE_TTL_MS,
    }

    return pricingMap
  } catch (error) {
    console.error('[AzurePricing] Failed to fetch pricing:', error)

    // If we have stale cache, return it rather than failing
    if (priceCache) {
      console.warn('[AzurePricing] Using stale cache due to fetch error')
      return priceCache.data
    }

    // Return empty map if no cache available
    return new Map()
  }
}

/**
 * Calculate cost for a given model and token counts.
 * Returns cost in USD.
 */
export async function calculateAICost(
  modelDeployment: string,
  promptTokens: number,
  completionTokens: number
): Promise<number> {
  const pricing = await getAzureOpenAIPricing()

  // Try exact match first
  let modelPricing = pricing.get(modelDeployment.toLowerCase())

  // If no exact match, try common variations
  if (!modelPricing) {
    // Try without version suffix (e.g., "gpt-4o" instead of "gpt-4o-2024-05-13")
    const baseModel = modelDeployment.toLowerCase().replace(/-\d{4}-\d{2}-\d{2}$/, '')
    modelPricing = pricing.get(baseModel)
  }

  if (!modelPricing) {
    // Fallback to gpt-4o pricing as default
    modelPricing = pricing.get('gpt-4o')
  }

  if (!modelPricing) {
    // Ultimate fallback - use hardcoded gpt-4o pricing
    console.warn(`[AzurePricing] No pricing found for model "${modelDeployment}", using fallback`)
    modelPricing = {
      model: 'gpt-4o-fallback',
      inputPricePer1K: 0.0025,
      outputPricePer1K: 0.01,
    }
  }

  const inputCost = (promptTokens / 1000) * modelPricing.inputPricePer1K
  const outputCost = (completionTokens / 1000) * modelPricing.outputPricePer1K

  return inputCost + outputCost
}

/**
 * Get a list of all known model prices (for display in UI)
 */
export async function getModelPricingList(): Promise<ModelPricing[]> {
  const pricing = await getAzureOpenAIPricing()
  return Array.from(pricing.values()).sort((a, b) => a.model.localeCompare(b.model))
}
