"use client";

import React from "react";
import { UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BookOpen,
  Database,
  HelpCircle,
  LayoutDashboard,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Knowledge Base", href: "/dashboard/knowledge", icon: Database },
  { label: "Questions", href: "/dashboard/questions", icon: BookOpen },
  { label: "Observability", href: "/dashboard/observability", icon: Activity },
  { label: "How it Works", href: "/dashboard/how", icon: HelpCircle },
];

function Header() {
  const path = usePathname();

  const isRouteActive = (href) => {
    if (href === "/dashboard") {
      return path === "/dashboard" || path.startsWith("/dashboard/interview");
    }
    return path === href;
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 md:px-8">
        <Link href="/dashboard" className="shrink-0 transition-opacity hover:opacity-90">
          <Image
            src="/logo.svg"
            width={156}
            height={36}
            alt="MockTech logo"
            priority
          />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-200/70"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <div className="rounded-full ring-2 ring-brand-100 transition-transform hover:scale-105">
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden"
      >
        {navItems.map((item) => {
          const active = isRouteActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "gradient-brand text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:text-brand-600"
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

export default Header;
