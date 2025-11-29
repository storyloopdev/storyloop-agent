import { StepNumber } from '@/components/step-number'
import { Heading } from '@/components/typography/heading'
import { Text } from '@/components/typography/text'

interface StepHeaderProps {
  step: number
  title: string
  description: string
}

/**
 * StepHeader - Numbered step with title and description
 *
 * Used in multi-step configuration flows to provide consistent
 * visual hierarchy and structure.
 */
export function StepHeader({ step, title, description }: StepHeaderProps) {
  return (
    <div className="flex items-start gap-3">
      <StepNumber number={step} />
      <div>
        <Heading level="card">{title}</Heading>
        <Text variant="muted" className="mt-1">
          {description}
        </Text>
      </div>
    </div>
  )
}
