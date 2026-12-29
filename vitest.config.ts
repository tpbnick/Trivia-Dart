import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
	define: {
		__GIT_SHA__: JSON.stringify("testsha"),
		__BUILD_DATE__: JSON.stringify("2026-12-28"),
	},
	plugins: [react()],
	test: {
		environment: "jsdom",
		globals: true,
		setupFiles: ["./src/test/setup.ts"],
		css: false,
	},
});
