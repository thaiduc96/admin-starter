import type { ReactNode } from 'react'

/** The button that was pressed can be far below the message, at the end of a long form. */
const bringIntoView = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'center' })

/** What is wrong with a form as a whole, above its fields. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <p ref={bringIntoView} role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-danger">
      {children}
    </p>
  )
}
