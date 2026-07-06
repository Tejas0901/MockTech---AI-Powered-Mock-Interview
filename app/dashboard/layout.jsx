import React from 'react'
import Header from './_components/Header'

function DashboardLayout({ children }) {
  return (
    <div className="relative min-h-screen bg-secondary/40">
      {/* Ambient backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-brand-300/20 blur-3xl" />
        <div className="absolute top-1/3 -left-32 h-96 w-96 rounded-full bg-fuchsia-200/20 blur-3xl" />
      </div>

      <Header />
      <main className="mx-auto max-w-7xl px-5 md:px-8 lg:px-12">
        {children}
      </main>
    </div>
  )
}

export default DashboardLayout
