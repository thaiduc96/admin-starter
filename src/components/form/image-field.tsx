import { Trash2Icon, UploadIcon } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Picture } from '@/components/picture'
import { Button } from '@/components/ui/button'
import { IMAGE_ACCEPT } from '@/lib/file-checks'
import { useObjectUrl } from '@/lib/object-url'
import { Field } from './field'
import { FileDrop } from './file-drop'
import type { ImageValue } from './image-value'

interface ImageFieldProps {
  label: string
  /** The picture the record has now. */
  currentUrl: string | undefined
  value: ImageValue
  error?: string
  onChange: (value: ImageValue) => void
}

/**
 * The picture of a record: a preview, another file for it, or none. Nothing is sent before the form is
 * saved. The hook that saves it uploads the file first, or puts it in a multipart body.
 */
export function ImageField({
  label,
  currentUrl,
  value: { file, isRemoved },
  error,
  onChange,
}: ImageFieldProps) {
  const { t } = useTranslation()
  const picker = useRef<HTMLInputElement>(null)
  const pickedUrl = useObjectUrl(file)
  const shownUrl = file ? pickedUrl : isRemoved ? undefined : currentUrl
  const pick = (picked: File) => onChange({ file: picked, isRemoved: false })

  return (
    <Field label={label} hint={t('upload.imageHint')} error={error}>
      {(control) =>
        file || shownUrl ? (
          <div className="flex items-center gap-4 rounded-lg border p-3">
            <Picture url={shownUrl} alt={label} className="size-20 object-contain" />
            <div className="min-w-0 space-y-2">
              {file && <p className="truncate">{file.name}</p>}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => picker.current?.click()}>
                  <UploadIcon />
                  {t('upload.replace')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ file: null, isRemoved: currentUrl !== undefined })}
                >
                  <Trash2Icon />
                  {t('upload.remove')}
                </Button>
              </div>
            </div>
            <input
              {...control}
              ref={picker}
              type="file"
              accept={IMAGE_ACCEPT}
              className="hidden"
              tabIndex={-1}
              onChange={(event) => {
                const picked = event.target.files?.[0]
                if (picked) pick(picked)
                // Lets the same file be picked again after it was fixed.
                event.target.value = ''
              }}
            />
          </div>
        ) : (
          <FileDrop {...control} accept={IMAGE_ACCEPT} onPick={pick} />
        )
      }
    </Field>
  )
}
