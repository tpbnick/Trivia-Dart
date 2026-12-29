/// <reference types="vite/client" />

declare const __GIT_SHA__: string;
declare const __BUILD_DATE__: string;

interface ImportMetaEnv {
	readonly VITE_ENABLE_TRIVIADART?: string;
	readonly VITE_SUPABASE_URL?: string;
	readonly VITE_SUPABASE_APIKEY?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
