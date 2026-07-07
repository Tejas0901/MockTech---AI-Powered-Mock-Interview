import React from 'react'
import { BrainCircuit, Mic, Video, LineChart, Sparkles } from 'lucide-react'

const chips = [
  { icon: BrainCircuit, label: 'Role-specific' },
  { icon: Mic, label: 'Voice answers' },
  { icon: LineChart, label: 'Instant feedback' },
]

function WelcomePanel() {
  return (
    <div className="gradient-brand animate-gradient relative flex h-full min-h-[220px] items-center justify-between gap-6 overflow-hidden rounded-2xl p-8 text-white shadow-brand-lg">
      {/* soft glows */}
      <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 right-24 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

      {/* Text */}
      <div className="relative z-10 max-w-md">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" /> AI-Powered
        </span>
        <h2 className="mt-4 text-2xl font-extrabold leading-tight sm:text-3xl">
          Ready to ace your next interview?
        </h2>
        <p className="mt-2 text-sm text-white/80">
          Spin up a tailored mock interview in seconds — answer out loud and get
          instant, actionable feedback.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {chips.map((c) => (
            <span
              key={c.label}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur"
            >
              <c.icon className="h-3.5 w-3.5" /> {c.label}
            </span>
          ))}
        </div>
      </div>

      {/* Animated AI core */}
      <div className="relative hidden h-52 w-52 shrink-0 items-center justify-center lg:flex">
        {/* pulsing rings */}
        <span className="absolute h-32 w-32 rounded-full border border-white/30 animate-pulse-ring" />
        <span className="absolute h-32 w-32 rounded-full border border-white/30 animate-pulse-ring delay-500" />
        <span className="absolute h-32 w-32 rounded-full border border-white/30 animate-pulse-ring [animation-delay:1.5s]" />

        {/* orbiting dots */}
        <div className="absolute inset-2 animate-spin-slow rounded-full border border-dashed border-white/25">
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow-lg" />
          <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-fuchsia-200 shadow-lg" />
          <span className="absolute top-1/2 -left-1.5 h-2 w-2 -translate-y-1/2 rounded-full bg-violet-200 shadow-lg" />
        </div>

        {/* center icon */}
        <div className="animate-float relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-white/15 backdrop-blur-md ring-1 ring-white/40">
          <BrainCircuit className="h-9 w-9" />
        </div>
      </div>
    </div>
  )
}

export default WelcomePanel
