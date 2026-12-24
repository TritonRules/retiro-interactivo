/// <reference types="astro/client" />
/// <reference types="@unplugin-pwa/core/vanillajs" />
/// <reference types="@unplugin-pwa/core/info" />

interface ImportMetaEnv {
  readonly PUBLIC_E2E_FIXTURE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
