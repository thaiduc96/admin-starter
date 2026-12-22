import { InboxIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { EmptyState } from '@/components/empty-state'
import { Field } from '@/components/form/field'
import { FileDrop } from '@/components/form/file-drop'
import { PageHeader } from '@/components/page-header'
import { StatusBadge, type Tone } from '@/components/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'

const TOKENS = [
  'bg-background',
  'bg-card',
  'bg-muted',
  'bg-accent',
  'bg-primary',
  'bg-destructive',
  'bg-sidebar',
]
const TONES: Tone[] = ['success', 'warning', 'danger', 'info', 'neutral']

function Example({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-card">
      <h2 className="border-b px-5 py-3 font-semibold">{title}</h2>
      <div className="flex flex-wrap items-start gap-3 p-5">{children}</div>
    </section>
  )
}

/** Only in development: the building blocks, live, in the current theme. Its texts are for developers. */
export function ComponentsPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  return (
    <>
      <PageHeader title={t('nav.components')} description="src/components" />
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Example title="Tokens">
          {TOKENS.map((token) => (
            <div key={token} className="w-28 text-xs">
              <div className={`${token} mb-1 h-12 rounded-md border`} />
              {token}
            </div>
          ))}
        </Example>
        <Example title="Button">
          <Button>
            <PlusIcon />
            Primary
          </Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">
            <Trash2Icon />
            Destructive
          </Button>
          <Button variant="link">Link</Button>
          <Button disabled>Disabled</Button>
        </Example>
        <Example title="StatusBadge, Badge">
          {TONES.map((tone) => (
            <StatusBadge key={tone} tone={tone}>
              {tone}
            </StatusBadge>
          ))}
          <Badge variant="outline">Badge</Badge>
        </Example>
        <Example title="useConfirm, toast">
          <Button
            variant="outline"
            onClick={() =>
              void confirm({ title: 'Title', body: 'Body', confirmLabel: 'Confirm' }).then((confirmed) =>
                toast(String(confirmed)),
              )
            }
          >
            useConfirm
          </Button>
          <Button variant="outline" onClick={() => toast.success('Success')}>
            toast.success
          </Button>
          <Button variant="outline" onClick={() => toast.error('Error')}>
            toast.error
          </Button>
        </Example>
        <Example title="Field, Input, Checkbox, Switch">
          <Field label="Label" hint="Hint" required className="w-56">
            {(control) => <Input {...control} />}
          </Field>
          <Field label="Label" error="Error" className="w-56">
            {(control) => <Input {...control} defaultValue="Value" />}
          </Field>
          <Label>
            <Checkbox defaultChecked />
            Checkbox
          </Label>
          <Label>
            <Switch defaultChecked />
            Switch
          </Label>
        </Example>
        <Example title="FileDrop">
          <div className="w-full">
            <FileDrop accept="*" hint="Hint" onPick={(file) => toast(file.name)} />
          </div>
        </Example>
        <Example title="EmptyState">
          <div className="w-full">
            <EmptyState icon={InboxIcon} title="Title" hint="Hint">
              <Button variant="outline">Action</Button>
            </EmptyState>
          </div>
        </Example>
        <Example title="Skeleton">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-2/3" />
        </Example>
      </div>
    </>
  )
}
