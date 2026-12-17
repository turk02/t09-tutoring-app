import { Noto_Sans, Fraunces, Roboto_Mono } from "next/font/google";
const body = Noto_Sans({ variable: "--font-body", subsets: ["latin"] });
const heading = Fraunces({ variable: "--font-heading", subsets: ["latin"], display: "swap" });
const code = Roboto_Mono({ variable: "--font-code", subsets: ["latin"] });
export const fontVariables = `${body.variable} ${heading.variable} ${code.variable}`;
