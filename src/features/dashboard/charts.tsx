import { useTranslation } from 'react-i18next'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '@/api/types'
import { AXIS_TEXT } from '@/components/chart/axis'
import { ChartCard } from '@/components/chart/chart-card'
import { RankedBars } from '@/components/chart/ranked-bars'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { formatDay, fromIsoDay } from '@/lib/format'

const shortDay = (day: string) => {
  const date = fromIsoDay(day)
  return `${date.getDate()}/${date.getMonth() + 1}`
}

export function ProductsByDayChart({ data }: { data: Dashboard['products_by_day'] }) {
  const { t } = useTranslation()
  return (
    <ChartCard
      title={t('dashboard.byDay')}
      labelHeader={t('dashboard.day')}
      valueHeader={t('dashboard.products')}
      rows={data.map(({ date, count }) => ({ label: formatDay(date), value: count }))}
    >
      <ChartContainer
        config={{ count: { label: t('dashboard.products'), color: 'var(--chart-1)' } }}
        className="aspect-auto h-full w-full"
      >
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tick={AXIS_TEXT}
            tickFormatter={shortDay}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            tickMargin={8}
          />
          <YAxis tick={AXIS_TEXT} allowDecimals={false} tickLine={false} axisLine={false} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => formatDay(String(payload[0]?.payload.date))}
              />
            }
          />
          <Area
            isAnimationActive={false}
            dataKey="count"
            type="linear"
            stroke="var(--color-count)"
            strokeWidth={2}
            fill="var(--color-count)"
            fillOpacity={0.12}
            activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ChartContainer>
    </ChartCard>
  )
}

export function ProductsByCategoryChart({ data }: { data: Dashboard['products_by_category'] }) {
  const { t } = useTranslation()
  return (
    <RankedBars
      title={t('dashboard.byCategory')}
      labelHeader={t('dashboard.category')}
      valueHeader={t('dashboard.products')}
      rows={data.map(({ category, count }) => ({
        label: t(`products.categories.${category}`),
        value: count,
      }))}
    />
  )
}
