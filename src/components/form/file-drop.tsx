import { cn } from 'cn'
import { UploadIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

interface FileDropProps {
  id?: string
  accept: string
  hint?: string
  fileName?: string
  disabled?: boolean
  onPick: (file: File) => void
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  'aria-describedby'?: string
}

/** A real file input under a drop area, so it works with a mouse, a keyboard and a screen reader. */
export function FileDrop({ accept, hint, fileName, disabled, onPick, ...input }: FileDropProps) {
  const { t } = useTranslation()
  const [isOver, setIsOver] = useState(false)
  return (
    <div
      onDragEnter={() => setIsOver(true)}
      onDragLeave={() => setIsOver(false)}
      onDrop={() => setIsOver(false)}
      className={cn(
        'relative flex flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-7 text-center transition-colors hover:border-primary has-[:focus-visible]:border-ring has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
        isOver ? 'border-primary bg-accent' : 'border-input',
        disabled && 'opacity-60',
      )}
    >
      <UploadIcon className="mb-1 size-5 text-muted-foreground" aria-hidden />
      <span className="font-medium break-all">{fileName ?? t('upload.drop')}</span>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      <input
        {...input}
        type="file"
        accept={accept}
        disabled={disabled}
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onPick(file)
          // Lets the same file be picked again after it was fixed.
          event.target.value = ''
        }}
      />
    </div>
  )
}
