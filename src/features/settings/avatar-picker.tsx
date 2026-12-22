import { Loader2Icon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useMe } from '@/app/auth'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { checkImage, IMAGE_ACCEPT } from '@/lib/file-checks'
import { useChangeAvatar } from './api'

/** The own picture. A change is saved at once, like the main colour. */
export function AvatarPicker() {
  const { t } = useTranslation()
  const me = useMe()
  const change = useChangeAvatar()
  const picker = useRef<HTMLInputElement>(null)

  const save = (picture: File) => {
    const problem = checkImage(picture, t)
    if (problem) toast.error(problem)
    else change.mutate(picture)
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <UserAvatar name={me.name} url={me.avatar_url} className="size-16 text-2xl" />
      <div className="space-y-1.5">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={change.isPending}
            onClick={() => picker.current?.click()}
          >
            {change.isPending ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
            {t('upload.replace')}
          </Button>
          {me.avatar_url && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={change.isPending}
              onClick={() => change.mutate(null)}
            >
              <Trash2Icon />
              {t('upload.remove')}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{t('upload.imageHint')}</p>
      </div>
      <input
        ref={picker}
        type="file"
        accept={IMAGE_ACCEPT}
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          const picture = event.target.files?.[0]
          if (picture) save(picture)
          event.target.value = ''
        }}
      />
    </div>
  )
}
