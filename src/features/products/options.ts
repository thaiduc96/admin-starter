import type { ProductCategory, ProductStatus } from '@/api/types'
import type { Tone } from '@/components/status-badge'

export const PRODUCT_STATUSES = [
  'draft',
  'active',
  'discontinued',
] as const satisfies readonly ProductStatus[]
export const PRODUCT_CATEGORIES = [
  'lighting',
  'switch',
  'cable',
  'fan',
  'appliance',
] as const satisfies readonly ProductCategory[]

export const STATUS_TONES: Record<ProductStatus, Tone> = {
  draft: 'neutral',
  active: 'success',
  discontinued: 'warning',
}
