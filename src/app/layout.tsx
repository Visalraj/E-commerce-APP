import type { Metadata } from "next";
import 'bootstrap/dist/css/bootstrap.min.css'
import "./globals.css";
import { NotificationProvider } from "./context/NotificationContext";
import Navbar from "./ui/Home/navbar";


export const metadata: Metadata = {
	title: "Insta Mart",
	description: "E-commerce application",
};

export default function RootLayout({ children, }: Readonly<{ children: React.ReactNode; }>) {
	return (
        <html lang="en" data-scroll-behavior="smooth">
            <body className={""}>
				<Navbar />
                <NotificationProvider>{children}</NotificationProvider>
            </body>
        </html>
    );
}
