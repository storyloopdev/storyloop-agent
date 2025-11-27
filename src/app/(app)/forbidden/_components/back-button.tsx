'use client'

import { Button } from '@/components/button'

export function BackButton() {
  return (
    <Button
      variant="outline"
      onClick={() => window.history.back()}
      type="button"
    >
      Go Back
    </Button>
  )
}
