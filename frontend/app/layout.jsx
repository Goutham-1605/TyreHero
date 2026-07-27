import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

export const metadata = {
  title: "TyreHero",
  description: "On demand roadside assistance",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}