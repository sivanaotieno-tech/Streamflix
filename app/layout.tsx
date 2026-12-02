import "./globals.css";
import OfflineSupport from "./OfflineSupport";

export const metadata = {
  title: "Streamivio",
  description: "Stories worth discovering. Movies, series, anime and more — all in one place.",
  applicationName: "Streamivio",
  manifest: "/manifest.json",
  icons: {
    icon: "/streamivio-icon.svg",
    shortcut: "/streamivio-icon.svg",
    apple: "/streamivio-icon.svg",
  },
};

export const viewport = {
  themeColor: "#070d17",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <OfflineSupport />
        {children}
      </body>
    </html>
  );
}
