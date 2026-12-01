"use client";
import Dropdown from 'react-bootstrap/Dropdown';
import Link from 'next/link';
import { signOut } from "next-auth/react";

export default function MyAccount() {

     const handleLogout = async (e: React.MouseEvent<HTMLButtonElement>) => {
         e.preventDefault();

         try {
             await signOut({
                 redirectTo: "/login",
             });
         } catch (error) {
             console.error("Error during logout:", error);
         }
     };

    return (
        <Dropdown className="ml-7">
            <Dropdown.Toggle variant="primary" id="dropdown-basic">
                My Account
            </Dropdown.Toggle>

            <Dropdown.Menu>
                <Dropdown.Item as="button">
                    <Link href="/profile/dashboard">Dashboard</Link>
                </Dropdown.Item>
                <Dropdown.Item as="button">
                    <Link href="/profile/wishlists">Wishlists</Link>
                </Dropdown.Item>
                <Dropdown.Item as="button">
                    <Link href="/profile/orders">Orders</Link>
                </Dropdown.Item>
                <Dropdown.Item as="button" onClick={handleLogout} style={{ color: "red" }}>
                    Signout
                </Dropdown.Item>
            </Dropdown.Menu>
        </Dropdown>
    );
}
