'use client'

import { Shield, Lock, CheckCircle } from 'lucide-react'

export function TrustBadge() {
  return (
    <div className="inline-flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-md">
      <CheckCircle className="h-4 w-4 text-green-600" />
      <span className="text-sm font-medium text-green-900">Verified Invitation</span>
    </div>
  )
}

export function SecurityShield() {
  return (
    <div className="flex justify-center">
      <div className="bg-green-100 p-3 rounded-full">
        <Shield className="h-8 w-8 text-green-600" />
      </div>
    </div>
  )
}

export function SecureFooter() {
  return (
    <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
      <Lock className="h-3 w-3" />
      <span>Secure invitation • Email verified</span>
    </div>
  )
}
