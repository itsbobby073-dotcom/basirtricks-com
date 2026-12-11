import './globals.css'
import type { Metadata, Viewport } from 'next'
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0b0616' };
export const metadata: Metadata = { title: 'Basir Tricks — Video Editing + AI', description: 'Basir Tricks: video editing, AI tools, live Zoom classes, 470 prompts, Basir AI.' }
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className="dark"><body className="min-h-screen bg-ink text-mist antialiased">{children}</body></html>)
}
