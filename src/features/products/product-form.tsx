import { zodResolver } from '@hookform/resolvers/zod'
import type { TFunction } from 'i18next'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Product } from '@/api/types'
import { Field } from '@/components/form/field'
import { FormSheet } from '@/components/form/form-sheet'
import { ImageField } from '@/components/form/image-field'
import { showServerErrors } from '@/components/form/server-errors'
import { useUnsavedChangesGuard } from '@/components/form/unsaved-changes'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useSaveProduct } from './api'
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES } from './options'

const FIELDS = ['sku', 'name', 'category', 'status', 'price', 'stock', 'description', 'image'] as const

function productSchema(t: TFunction) {
  const text = (max: number) =>
    z.string().trim().min(1, t('validation.required')).max(max, t('validation.maxLength', { max }))
  const wholeNumber = z
    .string()
    .trim()
    .regex(/^\d{1,12}$/, t('validation.wholeNumber'))
  return z.object({
    sku: text(50),
    name: text(200),
    category: z.enum(PRODUCT_CATEGORIES),
    status: z.enum(PRODUCT_STATUSES),
    price: wholeNumber,
    stock: wholeNumber,
    description: z
      .string()
      .trim()
      .max(2000, t('validation.maxLength', { max: 2000 })),
    image: z.object({ id: z.string(), url: z.string() }).nullable(),
  })
}
type ProductValues = z.infer<ReturnType<typeof productSchema>>

const EMPTY: ProductValues = {
  sku: '',
  name: '',
  category: 'lighting',
  status: 'draft',
  price: '',
  stock: '0',
  description: '',
  image: null,
}

const toValues = (product: Product): ProductValues => ({
  ...product,
  price: String(product.price),
  stock: String(product.stock),
  description: product.description ?? '',
})

const toInput = ({ image, description, price, stock, ...values }: ProductValues) => ({
  ...values,
  price: Number(price),
  stock: Number(stock),
  description: description || null,
  image_id: image?.id ?? null,
})

/** Creates a product, or edits the given one. */
export function ProductForm({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { t } = useTranslation()
  const save = useSaveProduct(product?.id)
  const form = useForm<ProductValues>({
    resolver: zodResolver(productSchema(t)),
    defaultValues: product ? toValues(product) : EMPTY,
  })
  const { errors, isDirty } = form.formState
  const guard = useUnsavedChangesGuard({ isDirty, isSaving: save.isPending })

  const submit = form.handleSubmit((values) =>
    save.mutate(toInput(values), {
      onSuccess: () => {
        toast.success(product ? t('products.updated') : t('products.created'))
        guard.leave(onClose)
      },
      onError: (error) => showServerErrors(error, form.setError, FIELDS, { image_id: 'image' }),
    }),
  )

  return (
    <FormSheet
      title={product ? t('products.edit') : t('products.create')}
      description={product && `${product.sku} · ${product.name}`}
      guard={guard}
      isSubmitting={save.isPending}
      error={errors.root?.message}
      onSubmit={(event) => void submit(event)}
      onClose={onClose}
    >
      <Field label={t('products.name')} required error={errors.name?.message}>
        {(control) => <Input {...control} {...form.register('name')} />}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t('products.sku')} required error={errors.sku?.message}>
          {(control) => <Input {...control} {...form.register('sku')} />}
        </Field>
        <Field label={t('products.category')} required error={errors.category?.message}>
          {(control) => (
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger {...control} ref={field.ref} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {t(`products.categories.${category}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </Field>
        <Field label={t('products.price')} required error={errors.price?.message}>
          {(control) => <Input {...control} inputMode="numeric" {...form.register('price')} />}
        </Field>
        <Field label={t('products.stock')} required error={errors.stock?.message}>
          {(control) => <Input {...control} inputMode="numeric" {...form.register('stock')} />}
        </Field>
        <Field label={t('products.status')} required error={errors.status?.message}>
          {(control) => (
            <Controller
              control={form.control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger {...control} ref={field.ref} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRODUCT_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {t(`products.statuses.${status}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          )}
        </Field>
      </div>
      <Field label={t('products.description')} error={errors.description?.message}>
        {(control) => <Textarea {...control} rows={4} {...form.register('description')} />}
      </Field>
      <Controller
        control={form.control}
        name="image"
        render={({ field, fieldState }) => (
          <ImageField
            label={t('products.image')}
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
    </FormSheet>
  )
}
