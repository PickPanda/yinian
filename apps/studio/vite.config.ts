import { createViteConfig } from "@yinian/config/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import path from "node:path";
import type { PluginOption } from "vite";

export default createViteConfig({
  appName: "studio",
  port: 5173,
  plugins: [tanstackRouter() as PluginOption],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
