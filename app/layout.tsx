import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource/dm-serif-display/400.css";
import "./styles.css";
import { Demo } from "../src/demo";
export const metadata: Metadata = {
  title: "Operations Hub | Systemaura Solutions",
  description: "Explore the Ironwood Components operations demo.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body>
        <Demo />
        {children}
      </body>
    </html>
  );
}
