import { SignIn } from "@clerk/nextjs";
import { BrainCircuit, LineChart, Mic } from "lucide-react";

const highlights = [
  { icon: BrainCircuit, text: "AI-generated, role-specific questions" },
  { icon: Mic, text: "Answer out loud with speech-to-text" },
  { icon: LineChart, text: "Instant ratings & improvement notes" },
];

export default function Page() {
  return (
    <section className="min-h-screen lg:grid lg:grid-cols-12">
      {/* Brand panel */}
      <aside className="gradient-brand animate-gradient relative hidden overflow-hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:col-span-6">
        <div className="pointer-events-none absolute inset-0">
          <div className="animate-blob absolute -top-20 -left-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="animate-blob absolute bottom-0 right-0 h-80 w-80 rounded-full bg-fuchsia-300/20 blur-3xl [animation-delay:4s]" />
        </div>

        <div className="relative z-10">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Welcome to MockTech 🦑
          </h2>
          <p className="mt-4 max-w-md leading-relaxed text-white/85">
            Your personal AI-powered mock interview coach. Practice smarter and
            land your dream job faster.
          </p>
        </div>

        <ul className="relative z-10 space-y-4">
          {highlights.map((h) => (
            <li key={h.text} className="flex items-center gap-3 text-white/90">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <h.icon className="h-5 w-5" />
              </span>
              {h.text}
            </li>
          ))}
        </ul>
      </aside>

      {/* Auth form */}
      <main className="relative flex items-center justify-center bg-white px-8 py-12 lg:col-span-7 xl:col-span-6">
        <div className="pointer-events-none absolute inset-0 -z-0 overflow-hidden">
          <div className="absolute -top-24 right-0 h-72 w-72 rounded-full bg-brand-200/30 blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <h1 className="text-3xl font-extrabold text-gray-900">
              Welcome to <span className="gradient-text">MockTech</span> 🦑
            </h1>
            <p className="mt-2 text-gray-500">
              An AI-Powered Mock Interview Web App.
            </p>
          </div>

          <SignIn
            appearance={{
              variables: {
                colorPrimary: "#4845d2",
                borderRadius: "0.75rem",
              },
              elements: {
                card: "shadow-brand border border-gray-100",
                formButtonPrimary:
                  "gradient-brand hover:brightness-110 transition-all",
              },
            }}
          />
        </div>
      </main>
    </section>
  );
}
