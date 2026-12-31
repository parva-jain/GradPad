import type { Metadata, Viewport } from 'next'
import { Hanken_Grotesk, Newsreader } from 'next/font/google'
import { Footer } from '@/components/layout/Footer'
import { TabBar } from '@/components/layout/NavLinks'
import { TopBar } from '@/components/layout/TopBar'
import './globals.css'

const hanken = Hanken_Grotesk({ variable: '--font-hanken', subsets: ['latin'] })
const newsreader = Newsreader({ variable: '--font-newsreader', subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'] })

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')
const description = 'A token launchpad on Base. Tokens start on a bonding curve, then graduate to Uniswap with their liquidity locked. Try a trade with no wallet.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'GradPad: token launchpad on Base', template: '%s | GradPad' },
  description,
  openGraph: { type: 'website', siteName: 'GradPad', description },
  twitter: { card: 'summary_large_image' },
}
export const viewport: Viewport = { themeColor: '#100f0d' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hanken.variable} ${newsreader.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-gold focus:p-3 focus:text-on-gold">Skip to content</a>
        <TopBar />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
        <TabBar />
      </body>
    </html>
  )
}
