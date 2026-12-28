// src/env.d.ts
// Vite environment variable types — tech contract 1.4

// eslint-disable-next-line @typescript-eslint/no-empty-interface
interface ImportMetaEnv {
  readonly VITE_API_URL: string
  // Address of the menu with all games, set by app/build.mjs
  readonly VITE_HUB?: string
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Vite gives the address of the file
declare module '*.woff2' {
  const url: string
  export default url
}
