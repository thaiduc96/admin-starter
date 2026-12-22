import { Link, type LinkProps } from '@tanstack/react-router'
import { ArrowLeftIcon, Loader2Icon } from 'lucide-react'
import type { FormEventHandler, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'

interface FormPageProps {
  title: string
  description?: string
  /** The list this form belongs to: where "back" and "cancel" lead. */
  backTo: LinkProps['to']
  isSubmitting: boolean
  /** A refusal of the server that belongs to no field. */
  error?: string
  onSubmit: FormEventHandler<HTMLFormElement>
  children: ReactNode
}

/**
 * A create or edit form that is a page of its own, for a record with more fields than a drawer holds.
 * Fill it with <FormSection>s, and guard it with useUnsavedChangesGuard.
 */
export function FormPage({
  title,
  description,
  backTo,
  isSubmitting,
  error,
  onSubmit,
  children,
}: FormPageProps) {
  const { t } = useTranslation()
  return (
    <form noValidate onSubmit={onSubmit} className="mx-auto w-full max-w-5xl space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ml-2.5 text-muted-foreground">
        <Link to={backTo}>
          <ArrowLeftIcon />
          {t('common.back')}
        </Link>
      </Button>
      <PageHeader title={title} description={description} />
      {error && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-danger">
          {error}
        </p>
      )}
      <div className="@container divide-y rounded-lg border bg-card">{children}</div>
      <div className="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
        <Button
          asChild
          variant="outline"
          className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          <Link to={backTo} disabled={isSubmitting}>
            {t('common.cancel')}
          </Link>
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2Icon className="animate-spin" />}
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}

/** A group of fields: its name and purpose beside them where the form is wide enough, above them elsewhere. */
export function FormSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="grid gap-x-8 gap-y-4 p-5 @3xl:grid-cols-[15rem_minmax(0,1fr)] @3xl:p-6">
      <div>
        <h2 className="font-medium">{title}</h2>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}
