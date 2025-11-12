'use client'

import dynamic from 'next/dynamic'

const LoginClient = dynamic(() => import('./login-client').then(mod => ({ default: mod.LoginClient })), {
  ssr: false,
  loading: () => (
    <div className="w-full max-w-md rounded-lg bg-white p-8 shadow-lg">
      <div className="flex items-center justify-center py-8">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-900" />
      </div>
    </div>
  ),
})

export default function LoginWrapper() {
  return <LoginClient />
}
