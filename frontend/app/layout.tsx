import type { Metadata } from "next";
import "./globals.css";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export const metadata: Metadata = {
    title: "ComputerShop",
    description: "Website bán máy tính và phụ kiện công nghệ",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="vi">
            <body className="min-h-screen bg-gray-50">
                <div className="flex min-h-screen flex-col">
                    <Header />

                    <main className="flex-1">
                        {children}
                    </main>

                    <Footer />
                </div>
            </body>
        </html>
    );
}