import React from "react";
import Header from "./_components/Header";

function DashboardLayout({ children }) {
  return (
    <div className="relative min-h-screen bg-slate-50/80 text-slate-900">
      {/* Subtle ambient backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 right-0 h-[420px] w-[420px] rounded-full bg-brand-200/30 blur-3xl" />
        <div className="absolute top-1/3 -left-40 h-[420px] w-[420px] rounded-full bg-fuchsia-200/20 blur-3xl" />
      </div>

      <Header />
      <main className="mx-auto max-w-7xl px-5 pb-16 md:px-8 lg:px-10">
        {children}
      </main>
    </div>
  );
}

export default DashboardLayout;
