'use client'

import { cn } from '@shared/utils'

interface SparklineProps {
  data: number[]
  color?: string
  height?: number
  width?: number
  strokeWidth?: number
  showDot?: boolean
  className?: string
}

export function Sparkline({
  data,
  color = 'currentColor',
  height = 24,
  width = 64,
  strokeWidth = 1.5,
  showDot = true,
  className,
}: SparklineProps) {
  if (data.length < 2) return null

  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1

  // Generate points with padding
  const padding = 2
  const chartHeight = height - padding * 2
  const chartWidth = width - padding * 2

  const points = data.map((value, i) => ({
    x: padding + (i / (data.length - 1)) * chartWidth,
    y: padding + chartHeight - ((value - min) / range) * chartHeight,
  }))

  // Create smooth bezier curve path
  let path = `M ${points[0].x} ${points[0].y}`

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]

    if (i === points.length - 1) {
      // Last point - simple line
      path += ` L ${curr.x} ${curr.y}`
    } else {
      // Use quadratic bezier for smooth curves
      const cpX = (prev.x + curr.x) / 2
      path += ` Q ${cpX} ${prev.y} ${curr.x} ${curr.y}`
    }
  }

  const lastPoint = points[points.length - 1]
  const trend = data[data.length - 1] >= data[0] ? 'up' : 'down'

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('overflow-visible', className)}
    >
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-all duration-300"
      />
      {showDot && (
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r={2.5}
          fill={color}
          className="transition-all duration-300"
        />
      )}
    </svg>
  )
}

// Trend indicator variant - shows direction with color
interface TrendSparklineProps extends Omit<SparklineProps, 'color'> {
  positiveColor?: string
  negativeColor?: string
}

export function TrendSparkline({
  data,
  positiveColor = 'hsl(var(--chart-2))',
  negativeColor = 'hsl(var(--destructive))',
  ...props
}: TrendSparklineProps) {
  if (data.length < 2) return null

  const trend = data[data.length - 1] >= data[0]
  const color = trend ? positiveColor : negativeColor

  return <Sparkline data={data} color={color} {...props} />
}
