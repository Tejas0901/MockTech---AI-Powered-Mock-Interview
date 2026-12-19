import React, { useId } from "react";

interface MockTechLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showMarkOnly?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: { box: "h-8 w-8", text: "text-xl", gap: "gap-2" },
  md: { box: "h-9 w-9", text: "text-2xl", gap: "gap-2.5" },
  lg: { box: "h-10 w-10", text: "text-[26px]", gap: "gap-3" },
} as const;

export default function MockTechLogo({
  variant = "light",
  size = "md",
  showMarkOnly = false,
  className = "",
}: MockTechLogoProps) {
  const gradId = useId();
  const sizing = SIZE_CLASSES[size];
  const isDark = variant === "dark";

  return (
    <span
      className={`inline-flex select-none items-center ${sizing.gap} ${className}`}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`${sizing.box} shrink-0 drop-shadow-sm`}
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="1"
            y1="1"
            x2="39"
            y2="39"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#4845d2" />
            <stop offset="55%" stopColor="#6b63f1" />
            <stop offset="100%" stopColor="#9333ea" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="11"
          fill={`url(#${gradId})`}
          stroke="rgba(255,255,255,0.24)"
          strokeWidth="1"
        />
        <path
          d="M9.5 28.5V14L18.5 23L27.5 14V28.5"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M30.5 6C30.9 8.7 32.3 10.1 35 10.5C32.3 10.9 30.9 12.3 30.5 15C30.1 12.3 28.7 10.9 26 10.5C28.7 10.1 30.1 8.7 30.5 6Z"
          fill="#5EEAD4"
        />
      </svg>

      {!showMarkOnly && (
        <span
          className={`${sizing.text} font-extrabold leading-none tracking-tight`}
        >
          <span className={isDark ? "text-white" : "text-slate-900"}>Mock</span>
          <span
            className={
              isDark
                ? "bg-gradient-to-r from-brand-300 via-indigo-200 to-fuchsia-300 bg-clip-text text-transparent"
                : "gradient-text"
            }
          >
            Tech
          </span>
        </span>
      )}
    </span>
  );
}
