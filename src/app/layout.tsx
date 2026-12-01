import type { Metadata } from "next";
import 'bootstrap/dist/css/bootstrap.min.css'
import "./globals.css";
import { NotificationProvider } from "./context/NotificationContext";
import Navbar from "./ui/Home/navbar";
import Footer from "./footer/page";


export const metadata: Metadata = {
	title: "Insta Mart",
	description: "E-commerce application",
};

export default function RootLayout({ children, }: Readonly<{ children: React.ReactNode; }>) {
	return (
        <html lang="en" data-scroll-behavior="smooth">
            <body className="min-h-screen">
                <div className="flex flex-col min-h-screen">
                    <Navbar />
                    
                    <main className="flex-1">
                        <NotificationProvider>{children}</NotificationProvider>
                    </main>

                    <Footer />
                </div>
            </body>
        </html>
    );
}
