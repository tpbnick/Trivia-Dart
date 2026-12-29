import type { SupabaseClient } from "@supabase/supabase-js";

let cachedClientPromise: Promise<SupabaseClient | null> | null = null;
let warnedMissingConfig = false;

export function isTriviaDartEnabled(): boolean {
	if (import.meta.env.VITE_ENABLE_TRIVIADART !== "true") {
		return false;
	}

	const url = import.meta.env.VITE_SUPABASE_URL?.trim();
	const key = import.meta.env.VITE_SUPABASE_APIKEY?.trim();

	if ((!url || !key) && !warnedMissingConfig) {
		warnedMissingConfig = true;
		console.warn(
			"VITE_ENABLE_TRIVIADART is true, but VITE_SUPABASE_URL or VITE_SUPABASE_APIKEY is missing. TriviaDart source will be disabled.",
		);
	}

	return Boolean(url && key);
}

export async function getSupabaseClient(): Promise<SupabaseClient | null> {
	// Direct static env check allows Vite/Rolldown to dead-code-eliminate
	// @supabase/supabase-js completely when deploying without Supabase.
	if (import.meta.env.VITE_ENABLE_TRIVIADART !== "true") {
		return null;
	}

	if (cachedClientPromise !== null) {
		return cachedClientPromise;
	}

	if (!isTriviaDartEnabled()) {
		cachedClientPromise = Promise.resolve(null);
		return cachedClientPromise;
	}

	const url = import.meta.env.VITE_SUPABASE_URL as string;
	const key = import.meta.env.VITE_SUPABASE_APIKEY as string;

	cachedClientPromise = import("@supabase/supabase-js").then(({ createClient }) =>
		createClient(url, key, {
			auth: {
				persistSession: false,
				autoRefreshToken: false,
			},
		}),
	);

	return cachedClientPromise;
}

export function resetSupabaseClient(): void {
	cachedClientPromise = null;
	warnedMissingConfig = false;
}
