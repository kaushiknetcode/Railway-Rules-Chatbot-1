import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Railway Rules Chatbot',
  description: 'AI-powered chatbot for Indian Railway rules with accurate answers and proper rule citations',
  keywords: ['railway', 'rules', 'chatbot', 'AI', 'indian railway', 'regulations'],
  authors: [{ name: 'Railway Rules Team' }],
  viewport: 'width=device-width, initial-scale=1',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen bg-background font-sans antialiased">
          <header className="border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
            <div className="container flex h-14 items-center">
              <div className="mr-4 flex">
                <a className="mr-6 flex items-center space-x-2" href="/">
                  <div className="h-6 w-6 rounded bg-railway-blue"></div>
                  <span className="font-bold text-railway-blue">Railway Rules</span>
                </a>
              </div>
              <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
                <nav className="flex items-center space-x-6 text-sm font-medium">
                  {/* Navigation will be added here */}
                </nav>
              </div>
            </div>
          </header>
          <main className="flex-1">
            {children}
          </main>
          <footer className="border-t py-6 md:py-0">
            <div className="container flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row">
              <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
                Built for Indian Railway employees and enthusiasts. 
                <span className="font-medium text-railway-blue"> Accurate • Reliable • Up-to-date</span>
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  )
}
