'use client'

import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CustomTooltip } from './custom-tooltip'
import { cn } from '@shared/utils'

interface AreaChartProps<T extends object> {
  data: T[]
  xKey: keyof T & string
  yKey: keyof T & string
  color?: string
  gradientId?: string
  height?: number
  showGrid?: boolean
  showXAxis?: boolean
  showYAxis?: boolean
  xAxisFormatter?: (value: string) => string
  yAxisFormatter?: (value: number) => string
  tooltipLabelFormatter?: (label: string) => string
  tooltipValueFormatter?: (value: number, name: string) => string
  className?: string
}

export function AreaChart<T extends object>({
  data,
  xKey,
  yKey,
  color = 'hsl(var(--chart-2))',
  gradientId = 'areaGradient',
  height = 200,
  showGrid = true,
  showXAxis = true,
  showYAxis = true,
  xAxisFormatter,
  yAxisFormatter,
  tooltipLabelFormatter,
  tooltipValueFormatter,
  className,
}: AreaChartProps<T>) {
  if (data.length === 0) return null

  // Generate unique gradient ID to avoid conflicts when multiple charts on page
  const uniqueGradientId = `${gradientId}-${Math.random().toString(36).slice(2, 9)}`

  return (
    <div className={cn('w-full', className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsAreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id={uniqueGradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0.05} />
            </linearGradient>
          </defs>

          {showGrid && (
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="hsl(var(--border))"
              strokeOpacity={0.5}
              vertical={false}
            />
          )}

          {showXAxis && (
            <XAxis
              dataKey={xKey}
              tickFormatter={xAxisFormatter}
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dy={10}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
          )}

          {showYAxis && (
            <YAxis
              tickFormatter={yAxisFormatter}
              stroke="hsl(var(--muted-foreground))"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              dx={-10}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
              width={40}
            />
          )}

          <Tooltip
            content={
              <CustomTooltip
                labelFormatter={tooltipLabelFormatter}
                valueFormatter={tooltipValueFormatter}
              />
            }
            cursor={{
              stroke: 'hsl(var(--muted-foreground))',
              strokeWidth: 1,
              strokeDasharray: '4 4',
            }}
          />

          <Area
            type="monotone"
            dataKey={yKey}
            stroke={color}
            strokeWidth={2}
            fill={`url(#${uniqueGradientId})`}
            animationDuration={800}
            animationEasing="ease-out"
            dot={false}
            activeDot={{
              r: 4,
              fill: color,
              stroke: 'hsl(var(--background))',
              strokeWidth: 2,
            }}
          />
        </RechartsAreaChart>
      </ResponsiveContainer>
    </div>
  )
}
