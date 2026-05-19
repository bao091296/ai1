import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ScriptWriter 95 — Tạo Kịch Bản Voice-Over',
  description: 'Công cụ tạo kịch bản video & voice-over chuẩn Việt Nam với giao diện Windows 95',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  )
}
