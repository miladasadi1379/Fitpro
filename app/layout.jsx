/**
 * لِی‌اوت ریشه: فونت‌ها، تم، هدر و فوتر شرطی و ظرف کل اپلیکیشن.
 */
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";

import { ThemeProvider } from "@/src/components/ui/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ConditionalNav } from "@/src/components/header/ConditionalNav";
import { ConditionalFooter } from "@/src/components/footer/ConditionalFooter";
import Footer from "@/src/components/footer/Footer";
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_NAME_EN,
  SITE_OG_IMAGE,
  SITE_URL,
  absoluteUrl,
} from "@/src/lib/site";
import "../src/style/globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

/** متادیتای پیش‌فرض همه‌ی صفحه‌ها؛ عنوان صفحه‌ها با قالب «%s | فیت‌پرو» کامل می‌شود. */
export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | برنامه تمرینی و تغذیه شخصی‌سازی‌شده`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "سلامت و تناسب اندام",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} | برنامه تمرینی و تغذیه شخصی‌سازی‌شده`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: absoluteUrl(SITE_OG_IMAGE),
        width: 1568,
        height: 672,
        alt: `${SITE_NAME} — برنامه تمرینی و تغذیه`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | برنامه تمرینی و تغذیه شخصی‌سازی‌شده`,
    description: SITE_DESCRIPTION,
    images: [absoluteUrl(SITE_OG_IMAGE)],
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/brand/fitpro-logo.svg", type: "image/svg+xml" },
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: { telephone: false, email: false, address: false },
};

/** رنگ نوار مرورگر در حالت روشن و تاریک. */
export const viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6fbf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1712" },
  ],
};

/** داده‌ی ساختاریافته‌ی سازمان و وب‌سایت برای موتورهای جستجو. */
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      alternateName: SITE_NAME_EN,
      url: SITE_URL,
      logo: absoluteUrl("/brand/fitpro-logo.svg"),
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: SITE_NAME_EN,
      inLanguage: "fa-IR",
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider>
            {/* هدر فقط در صفحه‌های عمومی */}
            <Suspense fallback={null}>
              <ConditionalNav />
            </Suspense>

            {children}

            {/* فوتر در پنل‌ها و صفحه‌های چاپ نمایش داده نمی‌شود */}
            <Suspense fallback={null}>
              <ConditionalFooter>
                <Footer />
              </ConditionalFooter>
            </Suspense>

            <Toaster
              dir="rtl"
              position="top-center"
              richColors
              theme="system"
              toastOptions={{ className: "BYekan" }}
            />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
