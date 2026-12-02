import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Técnico Pro — IT Operations", short_name: "Técnico Pro",
    description: "IT Operations & Intelligence Platform by RTO Studio.",
    start_url: "/", scope: "/", display: "standalone",
    background_color: "#0b0e13", theme_color: "#0b0e13", lang: "en-US",
    categories: ["business", "productivity", "utilities"],
    icons: [
      { src: "/icons/tecnico-pro.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/tecnico-pro-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" }
    ]
  };
}