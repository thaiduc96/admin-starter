import { zodResolver } from '@hookform/resolvers/zod'
import type { TFunction } from 'i18next'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { z } from 'zod'
import type { Product } from '@/api/types'
import { ChoiceCards } from '@/components/form/choice-cards'
import { Field } from '@/components/form/field'
import { FormSheet } from '@/components/form/form-sheet'
import { ImageField } from '@/components/form/image-field'
import { imageSchema, UNCHANGED_IMAGE } from '@/components/form/image-value'
import { showServerErrors } from '@/components/form/server-errors'
import { useStartOver } from '@/components/form/start-over'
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
    image: imageSchema(t),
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
  image: UNCHANGED_IMAGE,
}

const toValues = (product: Product): ProductValues => ({
  ...product,
  price: String(product.price),
  stock: String(product.stock),
  description: product.description ?? '',
  image: UNCHANGED_IMAGE,
})

const toChange = ({ description, price, stock, ...values }: ProductValues) => ({
  ...values,
  price: Number(price),
  stock: Number(stock),
  description: description || null,
})

/** Creates a product, or edits the given one. */
export function ProductForm({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { t } = useTranslation()
  const save = useSaveProduct(product)
  const form = useForm<ProductValues>({
    resolver: zodResolver(productSchema(t)),
    defaultValues: product ? toValues(product) : EMPTY,
  })
  const { errors, isDirty } = form.formState
  const guard = useUnsavedChangesGuard({ isDirty, isSaving: save.isPending })
  const restart = useStartOver(form)

  const submit = (onSaved: () => void) =>
    form.handleSubmit((values) =>
      save.mutate(toChange(values), {
        onSuccess: () => {
          toast.success(product ? t('products.updated') : t('products.created'))
          onSaved()
        },
        onError: (error) =>
          // `file` is what the upload calls the picture, `image_id` what the product calls it.
          showServerErrors(error, form.setError, FIELDS, { file: 'image', image_id: 'image' }),
      }),
    )

  return (
    <FormSheet
      title={product ? t('products.edit') : t('products.create')}
      description={product && `${product.sku} · ${product.name}`}
      guard={guard}
      restart={restart}
      isSubmitting={save.isPending}
      error={errors.root?.message}
      onSubmit={(event) => void submit(() => guard.leave(onClose))(event)}
      onSaveAndAdd={product ? undefined : () => void submit(restart.startOver)()}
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
      </div>
      <ChoiceCards
        legend={t('products.status')}
        options={PRODUCT_STATUSES.map((value) => ({
          value,
          label: t(`products.statuses.${value}`),
          description: t(`products.statusHints.${value}`),
        }))}
        field={form.register('status')}
        error={errors.status?.message}
      />
      <Field label={t('products.description')} error={errors.description?.message}>
        {(control) => <Textarea {...control} rows={4} {...form.register('description')} />}
      </Field>
      <Controller
        control={form.control}
        name="image"
        render={({ field, fieldState }) => (
          <ImageField
            label={t('products.image')}
            currentUrl={product?.image?.url}
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
    </FormSheet>
  )
}
