import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/lib/auth';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'FixFlow Tech | منصتك التعليمية.. باسمك',
  description:
    'نسخة تجريبية حية لمنصة المدرس التعليمية من FixFlow Tech — فيديوهات محمية، أكواد تفعيل، دفع أونلاين، امتحانات إلكترونية، حضور QR وتقارير لولي الأمر.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="font-sans antialiased selection:bg-cyan-400/30 selection:text-cyan-100">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
