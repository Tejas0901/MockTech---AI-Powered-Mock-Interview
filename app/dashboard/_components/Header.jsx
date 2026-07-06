"use client"
import { UserButton } from '@clerk/nextjs'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'

const navItems = [
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Questions', href: '/dashboard/questions' },
  { label: 'Upgrade', href: '/dashboard/upgrade' },
  { label: 'How it Works?', href: '/dashboard/how' },
]

function Header() {
  const path = usePathname()

  return (
    <header className="sticky top-0 z-50 border-b border-white/50 bg-white/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
        <Link href="/dashboard">
          <Image src={'/logo.svg'} width={170} height={40} alt="MockTech logo" priority />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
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

        <div className="rounded-full ring-2 ring-brand-100 transition-transform hover:scale-105">
          <UserButton afterSignOutUrl="/" />
        </div>
      </div>
    </header>
  )
}

export default Header
