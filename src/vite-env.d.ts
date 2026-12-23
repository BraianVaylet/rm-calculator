// Global que inyecta `define` de vite.config.ts (spec 011 tech §3).
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  readonly VITE_SUPPORT_WHATSAPP?: string;
}
