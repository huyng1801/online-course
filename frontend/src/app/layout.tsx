import type { Metadata } from 'next';
import { Manrope, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';

const sans = Manrope({ subsets: ['latin', 'vietnamese'], variable: '--font-sans' });
const display = Space_Grotesk({ subsets: ['latin', 'vietnamese'], variable: '--font-display' });

export const metadata: Metadata = {
  title: 'Sàn khóa học trực tuyến • Chứng chỉ NFT',
  description:
    'Nền tảng sàn khóa học với chứng chỉ NFT không thể chuyển nhượng, xác minh công khai và bằng chứng cho nhà tuyển dụng.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={`${sans.variable} ${display.variable} min-h-screen flex flex-col font-[var(--font-sans)]`}>
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
