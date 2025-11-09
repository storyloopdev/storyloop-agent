'use client'

export default function UsersTab() {
  return (
    <div className="text-center py-8">
      <div className="rounded-full bg-zinc-100 w-16 h-16 flex items-center justify-center mx-auto mb-4">
        <svg className="w-8 h-8 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-zinc-900 mb-2">User Management</h3>
      <p className="text-zinc-600">Coming soon - manage workspace users</p>
    </div>
  )
}
