import { Noto_Sans, Nunito, Roboto_Mono } from "next/font/google";
const body = Noto_Sans({ variable: "--font-body", subsets: ["latin"] });
const heading = Nunito({ variable: "--font-heading", subsets: ["latin"] });
const code = Roboto_Mono({ variable: "--font-code", subsets: ["latin"] });
export const fontVariables = `${body.variable} ${heading.variable} ${code.variable}`;
