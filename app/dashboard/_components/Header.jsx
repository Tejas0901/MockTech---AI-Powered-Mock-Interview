"use client"
import { UserButton } from '@clerk/nextjs'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'

const navItems = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Knowledge Base', href: '/dashboard/knowledge' },
  { label: 'Questions', href: '/dashboard/questions' },
  { label: 'Observability', href: '/dashboard/observability' },
  { label: 'How it Works?', href: '/dashboard/how' },
]

function Header() {
  const path = usePathname()

  return (
    <header className="sticky top-0 z-50 border-b border-white/50 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto grid max-w-7xl grid-cols-2 items-center px-6 py-3 md:grid-cols-3">
        <Link href="/dashboard" className="justify-self-start">
          <Image src={'/logo.svg'} width={170} height={40} alt="MockTech logo" priority />
        </Link>

        <ul className="hidden items-center gap-1 justify-self-center md:flex">
          {navItems.map((item) => {
            const active = path === item.href
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`relative rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                    active
                      ? 'text-brand-600'
                      : 'text-gray-600 hover:text-brand-600'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-brand-gradient transition-all duration-300 ${
                      active ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                    }`}
                  />
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="justify-self-end rounded-full ring-2 ring-brand-100 transition-transform hover:scale-105">
          <UserButton afterSignOutUrl="/" />
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex gap-1 overflow-x-auto border-t border-gray-100 px-4 py-2 md:hidden"
      >
        {navItems.map((item) => {
          const active = path === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'gradient-brand text-white'
                  : 'bg-secondary text-gray-600 hover:text-brand-600'
              }`}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}

export default Header
