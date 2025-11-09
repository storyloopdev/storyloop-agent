'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Settings, RefreshCw, Menu, X, Activity } from 'lucide-react'

interface SettingsNavProps {
  isAdmin: boolean
}

export default function SettingsNav({ isAdmin }: SettingsNavProps) {
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const sections = [
    {
      id: 'ado',
      label: 'Azure DevOps',
      href: '/settings/ado',
      icon: Settings,
      adminOnly: true,
    },
    {
      id: 'sync',
      label: 'Sync',
      href: '/settings/sync',
      icon: RefreshCw,
      adminOnly: false,
    },
    {
      id: 'agents',
      label: 'Agents',
      href: '/settings/agents',
      icon: Activity,
      adminOnly: true,
    },
  ]

  const visibleSections = sections.filter(section => !section.adminOnly || isAdmin)

  const handleLinkClick = () => {
    setIsMobileMenuOpen(false)
  }

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-md bg-white border border-zinc-200 shadow-sm hover:bg-zinc-50 transition-colors"
        aria-label="Toggle navigation menu"
      >
        {isMobileMenuOpen ? (
          <X className="w-5 h-5 text-zinc-700" />
        ) : (
          <Menu className="w-5 h-5 text-zinc-700" />
        )}
      </button>

      {/* Overlay for mobile */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/20 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar navigation */}
      <nav
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-64 bg-white border-r border-zinc-200
          transition-transform duration-200 ease-in-out
          lg:translate-x-0
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          min-h-screen lg:min-h-[calc(100vh-73px)]
        `}
      >
        <div className="p-4 lg:pt-4 pt-16">
          <ul className="space-y-1">
            {visibleSections.map(section => {
              const Icon = section.icon
              const isActive = pathname === section.href || pathname.startsWith(`${section.href}/`)

              return (
                <li key={section.id}>
                  <Link
                    href={section.href}
                    onClick={handleLinkClick}
                    className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-zinc-100 text-zinc-900'
                        : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {section.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </nav>
    </>
  )
}
