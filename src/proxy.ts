import { NextResponse, NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(request: NextRequest) {
    console.log("Login request comes");
    const token = await getToken({ req: request, secret: process.env.AUTH_SECRET });
    const pathname = request.nextUrl.pathname;


    const isLoginPage = request.nextUrl.pathname === "/login";
    const isProtectedPage = [ "/profile/dashboard",  "/profile/orders","/profile/wishlists",].includes(pathname) || pathname.startsWith("/product/buy/");
    
    if ((token && isLoginPage) || (!token && isProtectedPage)) {
        return NextResponse.redirect(new URL(token ? "/profile/dashboard" : "/login", request.url));   
    }
}

export const config = {
    matcher: ["/login", "/profile/dashboard", "/profile/orders", "/profile/wishlists", "/product/buy/:path*"],
};