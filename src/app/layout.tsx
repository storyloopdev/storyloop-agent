import './globals.css'
import { SessionProvider } from '@/components/providers/session-provider'
import { Toaster } from 'sonner'

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>{children}</SessionProvider>
        <Toaster position="top-center" richColors />
      </body>
    </html>
  )
}
