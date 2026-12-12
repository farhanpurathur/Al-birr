import type { Metadata } from "next";
import { Montserrat, Plus_Jakarta_Sans, Amiri } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  weight: ["500", "600", "700", "800"],
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  variable: "--font-amiri",
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Swafwathul Quran | Al Birr Islamic School Portal",
  description:
    "Shaping Future Generations with Faith and Knowledge — Official School & Student Management Portal for Swafwathul Quran (Al Birr Islamic School).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${jakarta.variable} ${amiri.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 font-sans text-slate-900 selection:bg-emerald-200 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}