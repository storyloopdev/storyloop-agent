'use client'

import * as React from 'react'

import { cn } from '@shared/utils'

type SliderValue = [number]

interface SliderProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: SliderValue
  onValueChange?: (value: SliderValue) => void
  onValueCommit?: (value: SliderValue) => void
}

export function Slider({
  value,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  className,
  disabled,
  ...rest
}: SliderProps) {
  const [internal, setInternal] = React.useState<number>(value[0] ?? min)

  React.useEffect(() => {
    if (value[0] !== undefined) {
      setInternal(value[0])
    }
  }, [value])

  const commit = React.useCallback(
    (next: number) => {
      onValueCommit?.([next])
    },
    [onValueCommit],
  )

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value)
    setInternal(next)
    onValueChange?.([next])
  }

  const handlePointerUp = () => {
    commit(internal)
  }

  const handleKeyUp = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const commitKeys = new Set([
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
    ])

    if (commitKeys.has(event.key)) {
      commit(internal)
    }
  }

  return (
    <div className={cn('relative flex items-center', className)}>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={internal}
        onChange={handleChange}
        onMouseUp={handlePointerUp}
        onTouchEnd={handlePointerUp}
        onKeyUp={handleKeyUp}
        disabled={disabled}
        className={cn(
          'h-2 w-full appearance-none rounded-full bg-neutral-200 accent-neutral-900 transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        )}
        {...rest}
      />
    </div>
  )
}

