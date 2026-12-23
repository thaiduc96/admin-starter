import i18n from '@/app/i18n'

const NOTHING = '–'
/** The API counts days in Vietnam, so a time is shown as the clock there reads. */
const TIME_ZONE = 'Asia/Ho_Chi_Minh'
const DAY = { day: '2-digit', month: '2-digit', year: 'numeric' } as const

const locale = () => (i18n.language === 'en' ? 'en-GB' : 'vi-VN')

export const formatNumber = (value: number) => new Intl.NumberFormat(locale()).format(value)

export const formatMoney = (dong: number) =>
  new Intl.NumberFormat(locale(), { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(
    dong,
  )

/** "1,2 tỷ": a large figure where there is no room for every digit. */
export const formatCompact = (value: number) =>
  new Intl.NumberFormat(locale(), {
    notation: 'compact',
    compactDisplay: 'long',
    maximumFractionDigits: 1,
  }).format(value)

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat(locale(), { ...DAY, timeZone: TIME_ZONE }).format(new Date(iso))

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat(locale(), {
    ...DAY,
    hour: '2-digit',
    minute: '2-digit',
    timeZone: TIME_ZONE,
  }).format(new Date(iso))

/** "2026-12-22" for the local calendar day, the form the API takes dates in. */
export const toIsoDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')

/** A calendar day from the API. `new Date('2026-12-22')` would be midnight UTC, another day in some zones. */
export const fromIsoDay = (day: string) => new Date(`${day}T00:00:00`)

/** A calendar day from the API, as the user reads dates. */
export const formatDay = (day: string) => new Intl.DateTimeFormat(locale(), DAY).format(fromIsoDay(day))

/** The two parts of a moment as the API filters by it: "2026-12-22T08:30", or the day alone. */
export const dayOf = (moment: string) => moment.slice(0, 10)
export const timeOf = (moment: string | undefined) => moment?.slice(11) ?? ''

export const formatMoment = (moment: string) => [formatDay(dayOf(moment)), timeOf(moment)].join(' ').trim()

/** What stands in for a text that is missing. */
export const orDash = (text: string | null | undefined) => text || NOTHING
