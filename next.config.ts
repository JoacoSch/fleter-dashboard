import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite que la suite e2e compile en su propio directorio
  // (`NEXT_DIST_DIR=.next-e2e`, ver playwright.config.ts) para no pisar el
  // `.next` de desarrollo con un build hecho en modo MOCK.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // Fija la raíz del proyecto. Si no, Turbopack la infiere buscando lockfiles
  // hacia arriba: un `package-lock.json` suelto en ~/Developer la corría a esa
  // carpeta y el dev server tiraba "Could not find the module … in the React
  // Client Manifest" en todas las páginas.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
