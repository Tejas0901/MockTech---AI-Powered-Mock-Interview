import { Outfit } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "@/components/ui/sonner";

const outfit = Outfit({ subsets: ["latin"] });

export const metadata = {
  title: "MockTech — Your Personal AI Interview Coach",
  description:
    "Practice job interviews with an AI coach. Get role-specific questions, record answers, and receive instant feedback to land your dream job.",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider>
    <html lang="en" className="scroll-smooth">
      <body className={outfit.className}>
        <Toaster richColors position="top-center" />
        {children}
      </body>
    </html>
    </ClerkProvider>
  );
}
