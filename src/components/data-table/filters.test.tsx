import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useCallback, useState } from 'react'
import { describe, expect, it } from 'vitest'
import { PeriodFilter, TextFilter, type Period } from './filters'

const wait = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)))

/** An address that shows a search only after a while, as on a slow machine. */
function openField(delay: number) {
  const asked: (string | undefined)[] = []
  let go: (value: string | undefined) => void = () => {}
  function Page() {
    const [value, setValue] = useState<string>()
    go = setValue
    const onChange = useCallback((next: string | undefined) => {
      asked.push(next)
      setTimeout(() => act(() => setValue(next)), delay)
    }, [])
    return <TextFilter label="Tìm" value={value} onChange={onChange} />
  }
  render(<Page />)
  const goTo = (value: string | undefined) => act(() => go(value))
  return { asked, goTo, field: screen.getByRole('searchbox') }
}

describe('the search field', () => {
  it.each([50, 350, 900])('keeps every letter when the address is %i ms late', async (delay) => {
    const { asked, field } = openField(delay)
    const user = userEvent.setup()
    let typed = ''
    // Now slower, now faster than the pause that starts a search.
    for (const [index, letter] of [...'đèn led 9w'].entries()) {
      await user.type(field, letter)
      typed += letter
      expect(field).toHaveValue(typed)
      await wait(index % 2 ? 150 : 400)
      expect(field).toHaveValue(typed)
    }
    await wait(delay + 400)
    expect(field).toHaveValue('đèn led 9w')
    expect(asked.at(-1)).toBe('đèn led 9w')
  })

  it('shows what the address says when a link, the back button or "clear filters" changed it', async () => {
    const { asked, field, goTo } = openField(10)
    const user = userEvent.setup()
    await user.type(field, 'quạt')
    await wait(400)
    goTo(undefined)
    expect(field).toHaveValue('')
    goTo('đèn')
    expect(field).toHaveValue('đèn')
    // Once sent by the field itself; now it comes from outside.
    goTo('quạt')
    expect(field).toHaveValue('quạt')
    await wait(400)
    expect(asked).toEqual(['quạt'])
  })
})

describe('the two times of a period', () => {
  it('both count when the popover closes before the typing pauses', async () => {
    const asked: Period[] = []
    function Page() {
      const [period, setPeriod] = useState<Period>({ from: '2026-12-01', to: '2026-12-02' })
      const onChange = (next: Period) => {
        asked.push(next)
        setPeriod(next)
      }
      return <PeriodFilter label="Ngày tạo" value={period} onChange={onChange} />
    }
    render(<Page />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /^Ngày tạo/ }))
    await user.type(await screen.findByLabelText('Từ giờ'), '08:30')
    await user.type(screen.getByLabelText('Đến giờ'), '17:00')
    await user.keyboard('{Escape}')
    await screen.findByRole('button', { name: 'Ngày tạo: 01/12/2026 08:30 – 02/12/2026 17:00' })
    expect(asked.at(-1)).toEqual({ from: '2026-12-01T08:30', to: '2026-12-02T17:00' })
  })
})
