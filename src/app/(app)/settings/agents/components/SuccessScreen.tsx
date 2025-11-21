'use client'

import { CheckCircle2 } from 'lucide-react'

interface SuccessScreenProps {
  taskStats: {
    pending: number
    running: number
    completed: number
    failed: number
  }
}

export function SuccessScreen({ taskStats }: SuccessScreenProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Success Message */}
      <div className="bg-green-50 border border-green-200 rounded-lg p-6">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="h-6 w-6 text-green-600 animate-in zoom-in duration-300" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-green-900">
              Agent connected successfully!
            </h2>
            <p className="text-sm text-green-700 mt-1">
              Your workspace agent is now online and processing tasks
            </p>
          </div>
        </div>
      </div>

      {/* First Stats Snapshot */}
      <div className="grid gap-3 md:grid-cols-4">
        <div className="bg-white border border-neutral-200 rounded-lg p-4 animate-in slide-in-from-bottom-2 duration-500 delay-100">
          <div className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
            Tasks Pending
          </div>
          <div className="text-2xl font-semibold mt-1">{taskStats.pending}</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-lg p-4 animate-in slide-in-from-bottom-2 duration-500 delay-200">
          <div className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
            Tasks Running
          </div>
          <div className="text-2xl font-semibold mt-1">{taskStats.running}</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-lg p-4 animate-in slide-in-from-bottom-2 duration-500 delay-300">
          <div className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
            Tasks Completed
          </div>
          <div className="text-2xl font-semibold mt-1">{taskStats.completed}</div>
        </div>

        <div className="bg-white border border-neutral-200 rounded-lg p-4 animate-in slide-in-from-bottom-2 duration-500 delay-400">
          <div className="text-xs font-medium text-neutral-600 uppercase tracking-wide">
            Tasks Failed
          </div>
          <div className="text-2xl font-semibold mt-1">{taskStats.failed}</div>
        </div>
      </div>

      {/* Auto-transition message */}
      <div className="text-center">
        <p className="text-xs text-neutral-500">
          Loading full dashboard...
        </p>
      </div>
    </div>
  )
}
