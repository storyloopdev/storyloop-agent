'use client'

import { CheckCircle, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

interface SuccessAnimationProps {
  organizationName: string
  role: string
}

export function SuccessAnimation({ organizationName, role }: SuccessAnimationProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12">
        {/* Animated checkmark */}
        <div className="relative">
          <div className="absolute inset-0 bg-green-100 rounded-full animate-ping opacity-75" />
          <div className="relative bg-green-100 p-4 rounded-full">
            <CheckCircle className="h-12 w-12 text-green-600 animate-in zoom-in duration-300" />
          </div>
        </div>

        <h2 className="text-2xl font-bold mt-6 mb-2">Welcome to {organizationName}!</h2>
        <p className="text-zinc-600 mb-1">You've successfully joined as {role}</p>

        {/* Progress indicator */}
        <div className="mt-6 flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Taking you to your workspace...</span>
        </div>
      </CardContent>
    </Card>
  )
}
