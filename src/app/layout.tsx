import "./globals.css";

const title = "Real Scale Solar System";
const description =
  "A true-to-scale 3D model of our solar system with accurate planetary sizes, distances, and scientific data";
const image = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Saturn and its rings at true scale, with the Sun behind",
};

export const metadata = {
  metadataBase: new URL("https://solar.heimerng.dev"),
  title,
  description,
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: title,
    title,
    description,
    images: [image],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [image.url],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
