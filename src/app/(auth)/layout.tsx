import { CenteredLayout } from '@/components/layout'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Note: Authentication redirects are handled by proxy.ts
  // This layout only provides the visual container for auth pages

  return <CenteredLayout background="muted">{children}</CenteredLayout>
}
