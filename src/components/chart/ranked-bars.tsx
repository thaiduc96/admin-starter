import { Bar, BarChart, LabelList, XAxis, YAxis } from 'recharts'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { formatNumber } from '@/lib/format'
import { AXIS_TEXT } from './axis'
import { ChartCard } from './chart-card'

const BAR_WIDTH = 20
const LABEL_AXIS_WIDTH = 130
const VALUE_LABEL_ROOM = 72

interface RankedBarsProps {
  title: string
  labelHeader: string
  valueHeader: string
  rows: { label: string; value: number }[]
  /** How a value is written at the end of its bar and in the table. */
  formatValue?: (value: number) => string
}

/** One bar for each row, the largest on top. For "how much of each": by category, by status, by person. */
export function RankedBars({ rows, formatValue = formatNumber, ...card }: RankedBarsProps) {
  const ranked = rows.toSorted((a, b) => b.value - a.value)
  return (
    <ChartCard {...card} rows={ranked} formatValue={formatValue}>
      <ChartContainer
        config={{ value: { label: card.valueHeader, color: 'var(--chart-1)' } }}
        className="aspect-auto h-full w-full"
      >
        <BarChart
          data={ranked}
          layout="vertical"
          margin={{ top: 0, right: VALUE_LABEL_ROOM, left: 0, bottom: 0 }}
        >
          <XAxis type="number" hide />
          <YAxis
            type="category"
            dataKey="label"
            tick={AXIS_TEXT}
            width={LABEL_AXIS_WIDTH}
            tickLine={false}
            axisLine={false}
          />
          <ChartTooltip cursor={{ fill: 'var(--muted)' }} content={<ChartTooltipContent />} />
          {/* No animation: a page printed halfway through one would miss its values. */}
          <Bar
            isAnimationActive={false}
            dataKey="value"
            fill="var(--color-value)"
            barSize={BAR_WIDTH}
            radius={[0, 4, 4, 0]}
          >
            <LabelList
              dataKey="value"
              position="right"
              fill="var(--foreground)"
              formatter={(value: unknown) => formatValue(Number(value))}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  )
}
