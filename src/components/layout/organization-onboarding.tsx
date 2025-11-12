'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Building2, Plus, ArrowRight } from 'lucide-react'
import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
import { CreateOrganizationDialog } from '@/components/create-organization-dialog'
import { createOrganizationAction } from '@/app/(app)/organizations/actions'

export function OrganizationOnboarding() {
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const handleCreateOrganization = async (name: string) => {
    const result = await createOrganizationAction({ name })
    if (result?.data) {
      setCreateDialogOpen(false)
      startTransition(() => {
        router.refresh()
      })
    }
  }

  return (
    <>
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-neutral-50 px-4 py-16">
        <div className="mx-auto w-full max-w-2xl">
          <Card className="border-neutral-200 shadow-lg">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
                <Building2 className="h-8 w-8 text-blue-600" />
              </div>
              <CardTitle className="text-2xl">Welcome to adno</CardTitle>
              <CardDescription className="text-base">
                Get started by creating or joining an organization
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <p className="text-center text-sm text-neutral-600">
                  Organizations help you collaborate with your team on clarity reviews. 
                  You can create a new organization or wait for an invitation to join an existing one.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Button
                  onClick={() => setCreateDialogOpen(true)}
                  size="lg"
                  className="gap-2"
                  disabled={isPending}
                >
                  <Plus className="h-4 w-4" />
                  Create organization
                </Button>
              </div>
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100">
                    <ArrowRight className="h-3 w-3 text-blue-600" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-blue-900">
                      Need to join an existing organization?
                    </p>
                    <p className="text-xs text-blue-700">
                      Ask an administrator to send you an invitation. Once you accept the invitation, 
                      you'll be able to access the organization.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <CreateOrganizationDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreateOrganization={handleCreateOrganization}
      />
    </>
  )
}

