import { NextResponse } from "next/server";
import { auth } from "@/app/auth";

export const proxy = auth((request) => {
    const isAuthenticated = !!request.auth?.user;

    const pathname = request.nextUrl.pathname;

    const isLoginPage = pathname === "/login";

    const isProtectedPage =
        ["/profile/dashboard", "/profile/orders", "/profile/wishlists"].includes(pathname) ||
        pathname.startsWith("/product/buy/");

    // Logged-in user trying to access login
    if (isAuthenticated && isLoginPage) {
        return NextResponse.redirect(new URL("/profile/dashboard", request.url));
    }

    // Logged-out user trying to access protected pages
    if (!isAuthenticated && isProtectedPage) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
});

export const config = {
    matcher: ["/login", "/profile/dashboard", "/profile/orders", "/profile/wishlists", "/product/buy/:path*"],
};
