import { FullHealthCheck } from '../(main)/review/_components/health-check'

interface StatusClientProps {
  workspaceId: string
}

/**
 * Status page content - shows full health checks.
 * Renders FullHealthCheck which is a client component.
 */
export function StatusClient({ workspaceId }: StatusClientProps) {
  return <FullHealthCheck workspaceId={workspaceId} />
}
