import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { Toaster } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: "NeoConnect — Staff Feedback Platform",
  description:
    "Transparent, accountable staff feedback and complaint management with AI-powered triage",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
