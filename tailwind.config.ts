import type { Config } from "tailwindcss";
const config: Config = { content: ["./app/**/*.{js,ts,jsx,tsx,mdx}","./components/**/*.{js,ts,jsx,tsx,mdx}"], theme: { extend: { colors: { ink:"#101216", panel:"#171A20", wine:"#651E38", signal:"#16865A", electric:"#2475B9" }, boxShadow: { glow:"0 0 40px rgba(101,30,56,.22)" } } }, plugins: [] };
export default config;