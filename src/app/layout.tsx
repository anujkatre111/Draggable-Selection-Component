import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Draggable Selection',
  description: 'Premium draggable selection indicator',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}
