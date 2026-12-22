import { useTranslation } from 'react-i18next'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '@/api/types'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { formatDate, fromIsoDay } from '@/lib/format'
import { ChartCard } from './chart-card'

const BAR_WIDTH = 20
const CATEGORY_AXIS_WIDTH = 130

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
      rows={data.map(({ date, count }) => ({ label: formatDate(`${date}T00:00:00`), value: count }))}
    >
      <ChartContainer
        config={{ count: { label: t('dashboard.products'), color: 'var(--chart-1)' } }}
        className="aspect-auto h-full w-full"
      >
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={shortDay}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            tickMargin={8}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => formatDate(`${String(payload[0]?.payload.date)}T00:00:00`)}
              />
            }
          />
          <Area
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
  const rows = data
    .map(({ category, count }) => ({ label: t(`products.categories.${category}`), value: count }))
    .sort((a, b) => b.value - a.value)
  return (
    <ChartCard
      title={t('dashboard.byCategory')}
      labelHeader={t('dashboard.category')}
      valueHeader={t('dashboard.products')}
      rows={rows}
    >
      <ChartContainer
        config={{ value: { label: t('dashboard.products'), color: 'var(--chart-1)' } }}
        className="aspect-auto h-full w-full"
      >
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="label"
            width={CATEGORY_AXIS_WIDTH}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip cursor={{ fill: 'var(--muted)' }} content={<ChartTooltipContent />} />
          <Bar dataKey="value" fill="var(--color-value)" barSize={BAR_WIDTH} radius={[0, 4, 4, 0]}>
            <LabelList dataKey="value" position="right" className="fill-foreground" />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  )
}
