import { useMutation } from '@tanstack/react-query'
import { Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api, fileForm, unwrap } from '@/api/client'
import type { StoredFile } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Field } from './field'
import { FileDrop } from './file-drop'

const MAX_MEGABYTES = 5

interface ImageFieldProps {
  label: string
  value: StoredFile | null
  error?: string
  onChange: (image: StoredFile | null) => void
}

/** Uploads at once; the form then saves only the id of the stored file. */
export function ImageField({ label, value, error, onChange }: ImageFieldProps) {
  const { t } = useTranslation()
  const upload = useMutation({
    meta: { showsOwnError: true },
    mutationFn: async (file: File) => {
      if (file.size > MAX_MEGABYTES * 1024 * 1024)
        throw new Error(t('upload.tooLarge', { size: MAX_MEGABYTES }))
      return unwrap(api.POST('/files', fileForm(file)))
    },
    onSuccess: ({ data }) => onChange(data),
  })

  return (
    <Field label={label} error={error ?? upload.error?.message}>
      {(control) =>
        value ? (
          <div className="flex items-center gap-4 rounded-lg border p-3">
            <img src={value.url} alt={label} className="size-20 rounded-md bg-muted object-contain" />
            <Button type="button" variant="outline" size="sm" onClick={() => onChange(null)}>
              <Trash2Icon />
              {t('upload.remove')}
            </Button>
          </div>
        ) : (
          <FileDrop
            {...control}
            accept="image/png,image/jpeg,image/webp"
            hint={upload.isPending ? t('common.loading') : t('upload.imageHint')}
            disabled={upload.isPending}
            onPick={(file) => upload.mutate(file)}
          />
        )
      }
    </Field>
  )
}
