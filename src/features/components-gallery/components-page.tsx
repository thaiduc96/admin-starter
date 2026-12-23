import { useQuery } from '@tanstack/react-query'
import { DownloadIcon, InboxIcon, PackageIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useConfirm } from '@/components/confirm'
import { CopyButton } from '@/components/copy-button'
import { DataTable, type Column } from '@/components/data-table/data-table'
import { ExportMenu } from '@/components/data-table/export-menu'
import { CheckFilter, FilterChip, PeriodFilter, SelectFilter } from '@/components/data-table/filters'
import type { ListSearch } from '@/components/data-table/list-search'
import { MoreFilters } from '@/components/data-table/more-filters'
import { RecordName } from '@/components/data-table/record-name'
import { useListExport } from '@/components/data-table/use-list-export'
import { EmptyState } from '@/components/empty-state'
import { ExternalLink } from '@/components/external-link'
import { ChoiceCards } from '@/components/form/choice-cards'
import { Field } from '@/components/form/field'
import { FileDrop } from '@/components/form/file-drop'
import { ImageField } from '@/components/form/image-field'
import { UNCHANGED_IMAGE } from '@/components/form/image-value'
import { PageHeader } from '@/components/page-header'
import { Picture } from '@/components/picture'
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

interface Row {
  id: string
  name: string
  note: string
}

const ROWS: Row[] = [
  { id: '1', name: 'First row', note: 'A list whose filters are enough needs no search field.' },
  { id: '2', name: 'Second row', note: 'On a phone the actions stay in sight while the rest scrolls.' },
]
const COLUMNS: Column<Row>[] = [
  {
    id: 'name',
    header: 'Name',
    sortable: true,
    cell: ({ name }) => (
      <RecordName
        name={name}
        note="RecordName"
        pictureUrl={null}
        icon={PackageIcon}
        onOpen={() => toast(name)}
      />
    ),
  },
  { id: 'note', header: 'Note', cell: ({ note }) => note },
]

function ListExample() {
  const [search, setSearch] = useState<ListSearch>({})
  const [option, setOption] = useState<'a' | 'b'>()
  const [period, setPeriod] = useState({})
  const [isOn, setIsOn] = useState(true)
  const [hasChip, setHasChip] = useState(true)
  const [more, setMore] = useState<{ first?: string; second?: string }>({ first: 'Value' })
  const query = useQuery({
    queryKey: ['ui-kit'],
    queryFn: () => ({ data: ROWS, meta: { page: 1, per_page: 20, total: ROWS.length } }),
  })
  return (
    <DataTable
      name="ui-kit"
      columns={COLUMNS}
      query={query}
      search={search}
      onSearchChange={(patch) => setSearch({ ...search, ...patch })}
      onClearFilters={() => setSearch({})}
      filters={
        <>
          <SelectFilter
            label="SelectFilter"
            value={option}
            onChange={setOption}
            options={[
              { value: 'a', label: 'A' },
              { value: 'b', label: 'B' },
            ]}
          />
          <PeriodFilter label="PeriodFilter" value={period} onChange={setPeriod} />
          <CheckFilter label="CheckFilter" isOn={isOn} onChange={setIsOn} />
          <MoreFilters
            fields={[
              { key: 'first', label: 'First' },
              { key: 'second', label: 'Second' },
            ]}
            values={more}
            onChange={(patch) => setMore({ ...more, ...patch })}
          />
          {hasChip && <FilterChip label="FilterChip" onRemove={() => setHasChip(false)} />}
        </>
      }
      rowActions={({ name }) => (
        <Button variant="ghost" size="icon-sm" aria-label={`Action: ${name}`} onClick={() => toast(name)}>
          <DownloadIcon />
        </Button>
      )}
    />
  )
}

function ExportExample() {
  const list = useListExport({
    search: {},
    rows: ROWS,
    selected: new Set(),
    isPending: false,
    start: (_filters, ids) => toast(ids ? `ids: ${ids.join(', ')}` : 'Everything'),
  })
  return <ExportMenu list={list} />
}

function ImageExample() {
  const [image, setImage] = useState(UNCHANGED_IMAGE)
  return <ImageField label="ImageField" currentUrl={undefined} value={image} onChange={setImage} />
}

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
      <PageHeader title={t('nav.components')} description="src/components">
        <ExportExample />
      </PageHeader>
      <ListExample />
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
        <Example title="FileDrop, ImageField">
          <div className="w-full space-y-5">
            <FileDrop accept="*" hint="Hint" onPick={(file) => toast(file.name)} />
            <ImageExample />
          </div>
        </Example>
        <Example title="ChoiceCards">
          <div className="w-full">
            <ChoiceCards
              legend="Legend"
              options={[
                { value: 'one', label: 'One', description: 'What it means to pick this one.' },
                { value: 'two', label: 'Two', description: 'What it means to pick this one.' },
              ]}
              field={{ name: 'choice' }}
            />
          </div>
        </Example>
        <Example title="Picture, CopyButton, ExternalLink">
          <Picture url={`${import.meta.env.BASE_URL}favicon.svg`} className="size-12" />
          <Picture url="/no-such-file.png" className="size-12" />
          <Picture url={null} icon={PackageIcon} className="size-12" />
          <CopyButton text="Text" label="Copy" />
          <ExternalLink href="https://example.test">ExternalLink</ExternalLink>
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
