/// <reference path="../.astro/types.d.ts" />
/// <reference path="./types/global.d.ts" />

interface ImportMetaEnv {
  readonly BASIC_AUTH_ENABLED?: string;
  readonly BASIC_AUTH_USER?: string;
  readonly BASIC_AUTH_PASSWORD?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
