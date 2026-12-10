import React from "react";
import "./globals.css";

export const metadata = {
  title: "CourtSide Badminton Club",
  description: "Member authentication and court booking dashboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
