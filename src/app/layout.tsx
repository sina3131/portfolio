import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { linkedIn } from "@/content/contact";
import { site } from "@/content/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.address),
  title: { default: site.title, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, locale: "en" },
  twitter: { card: "summary_large_image" },
};

/** Tells search engines that this site is about a person, and which profile is theirs. */
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  url: site.address,
  jobTitle: "Forward Deployed Engineer",
  worksFor: { "@type": "Organization", name: "Eggsplain" },
  sameAs: [linkedIn],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body className="bg-ground font-sans text-ink text-[17px] leading-normal">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      </body>
    </html>
  );
}
