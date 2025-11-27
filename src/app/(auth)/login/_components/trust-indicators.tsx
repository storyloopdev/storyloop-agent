import { Shield, Lock, Users } from 'lucide-react'
import { Inline } from '@/components/layout'
import { Text } from '@/components/typography/text'

const indicators = [
  { icon: Shield, label: 'Secure' },
  { icon: Lock, label: 'Enterprise SSO' },
  { icon: Users, label: 'Team Ready' },
] as const

export function TrustIndicators() {
  return (
    <div className="pt-4 border-t border-neutral-100">
      <Inline justify="center" gap={6}>
        {indicators.map(({ icon: Icon, label }) => (
          <Inline key={label} gap={1}>
            <Icon className="h-3 w-3 text-neutral-500" />
            <Text variant="help">{label}</Text>
          </Inline>
        ))}
      </Inline>
    </div>
  )
}
