'use client'

import {
  Bar,
  BarChart as RechartsBarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  LabelList,
} from 'recharts'
import { CustomTooltip } from './custom-tooltip'
import { cn } from '@shared/utils'

interface BarChartProps<T extends object> {
  data: T[]
  xKey: keyof T & string
  yKey: keyof T & string
  colors?: string[]
  colorKey?: keyof T & string
  height?: number
  layout?: 'horizontal' | 'vertical'
  showXAxis?: boolean
  showYAxis?: boolean
  showLabels?: boolean
  barRadius?: number
  xAxisFormatter?: (value: string) => string
  yAxisFormatter?: (value: number) => string
  tooltipLabelFormatter?: (label: string) => string
  tooltipValueFormatter?: (value: number, name: string) => string
  className?: string
}

export function BarChart<T extends object>({
  data,
  xKey,
  yKey,
  colors = [
    'hsl(var(--chart-2))',
    'hsl(var(--chart-1))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-5))',
  ],
  colorKey,
  height = 200,
  layout = 'horizontal',
  showXAxis = true,
  showYAxis = true,
  showLabels = false,
  barRadius = 4,
  xAxisFormatter,
  yAxisFormatter,
  tooltipLabelFormatter,
  tooltipValueFormatter,
  className,
}: BarChartProps<T>) {
  if (data.length === 0) return null

  const isVertical = layout === 'vertical'

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart
          data={data}
          layout={layout}
          margin={{
            top: 10,
            right: showLabels ? 50 : 10,
            left: isVertical ? 10 : 0,
            bottom: 0,
          }}
        >
          {showXAxis && (
            <XAxis
              type={isVertical ? 'number' : 'category'}
              dataKey={isVertical ? undefined : xKey}
              tickFormatter={isVertical ? yAxisFormatter : xAxisFormatter}
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
          )}

          {showYAxis && (
            <YAxis
              type={isVertical ? 'category' : 'number'}
              dataKey={isVertical ? xKey : undefined}
              tickFormatter={isVertical ? xAxisFormatter : yAxisFormatter}
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
              width={isVertical ? 120 : 40}
            />
          )}

          <Tooltip
            content={
              <CustomTooltip
                labelFormatter={tooltipLabelFormatter}
                valueFormatter={tooltipValueFormatter}
              />
            }
            cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
          />

          <Bar
            dataKey={yKey}
            radius={barRadius}
            animationDuration={800}
            animationEasing="ease-out"
          >
            {data.map((entry, index) => {
              const color = colorKey
                ? (entry[colorKey] as string)
                : colors[index % colors.length]
              return <Cell key={`cell-${index}`} fill={color} />
            })}
            {showLabels && (
              <LabelList
                dataKey={yKey}
                position={isVertical ? 'right' : 'top'}
                formatter={
                  yAxisFormatter
                    ? (value) => yAxisFormatter(Number(value))
                    : undefined
                }
                fill="hsl(var(--muted-foreground))"
                fontSize={11}
              />
            )}
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  )
}

// Horizontal bar variant with labels on the right
interface HorizontalBarChartProps<T extends object>
  extends Omit<BarChartProps<T>, 'layout'> {}

export function HorizontalBarChart<T extends object>(
  props: HorizontalBarChartProps<T>
) {
  return <BarChart {...props} layout="vertical" showLabels />
}
