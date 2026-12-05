"use client";

import { usePathname } from "next/navigation";
import Nav from "../header/Navbar";

export function ConditionalNav() {
    const pathname = usePathname();

    const withNav =
        pathname === "/" ||
        pathname.startsWith("/shop") ||
        pathname.startsWith("/fitness") ||
        pathname.startsWith("/coaches");

    if (!withNav) {
        return null;
    }
    return <Nav />;
}
