import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabaseClient, isTriviaDartEnabled, resetSupabaseClient } from "./supabase";

describe("optional supabase client", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		resetSupabaseClient();
	});

	it("stays disabled and returns null without throwing when env vars are unset", async () => {
		vi.stubEnv("VITE_ENABLE_TRIVIADART", "false");
		vi.stubEnv("VITE_SUPABASE_URL", "");
		vi.stubEnv("VITE_SUPABASE_APIKEY", "");

		expect(isTriviaDartEnabled()).toBe(false);
		expect(await getSupabaseClient()).toBeNull();
	});

	it("warns and stays disabled when enabled without credentials", async () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		vi.stubEnv("VITE_ENABLE_TRIVIADART", "true");
		vi.stubEnv("VITE_SUPABASE_URL", "");
		vi.stubEnv("VITE_SUPABASE_APIKEY", "");

		expect(isTriviaDartEnabled()).toBe(false);
		expect(await getSupabaseClient()).toBeNull();
		expect(warnSpy).toHaveBeenCalledOnce();
		warnSpy.mockRestore();
	});

	it("lazily initializes and caches a Supabase client when enabled with credentials", async () => {
		vi.stubEnv("VITE_ENABLE_TRIVIADART", "true");
		vi.stubEnv("VITE_SUPABASE_URL", "https://example.supabase.co");
		vi.stubEnv("VITE_SUPABASE_APIKEY", "test-anon-key");

		expect(isTriviaDartEnabled()).toBe(true);
		const client = await getSupabaseClient();
		expect(client).not.toBeNull();
		expect(await getSupabaseClient()).toBe(client);
	});
});
