'use client'

import { SidebarTrigger } from '@/components/ui/sidebar'
import { Text } from '@/components/typography/text'

export function MobileSettingsHeader() {
  return (
    <div className="flex items-center gap-2 border-b px-4 py-2 md:hidden">
      <SidebarTrigger />
      <Text variant="strong" as="span">Settings</Text>
    </div>
  )
}
