import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Inter } from 'next/font/google';
import { ChatLauncher } from '@/components/chat/ChatLauncher';
import { ChatProvider } from '@/components/chat/ChatProvider';
import { PROFILE } from '@/config/profile';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-bricolage',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${PROFILE.name} — ${PROFILE.roleShort}`,
  description: PROFILE.about,
  openGraph: {
    title: `${PROFILE.name} — ${PROFILE.roleShort}`,
    description: PROFILE.about,
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${inter.variable} dark`}>
      <body className="bg-black font-sans text-white antialiased selection:bg-white selection:text-black">
        <ChatProvider>
          {children}
          <ChatLauncher />
        </ChatProvider>
      </body>
    </html>
  );
}
