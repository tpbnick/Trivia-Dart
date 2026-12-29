import { execSync } from "node:child_process";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

function resolveGitSha(): string {
	if (process.env.COMMIT_REF) {
		return process.env.COMMIT_REF.slice(0, 7);
	}
	if (process.env.VITE_GIT_SHA) {
		return process.env.VITE_GIT_SHA;
	}
	try {
		return execSync("git rev-parse --short HEAD", {
			stdio: ["ignore", "pipe", "ignore"],
		})
			.toString()
			.trim();
	} catch {
		return "dev";
	}
}

function resolveBuildDate(): string {
	return new Date().toISOString().slice(0, 10);
}

export default defineConfig({
	define: {
		__GIT_SHA__: JSON.stringify(resolveGitSha()),
		__BUILD_DATE__: JSON.stringify(resolveBuildDate()),
	},
	plugins: [
		react(),
		tailwindcss(),
		VitePWA({
			registerType: "autoUpdate",
			includeAssets: ["favicon.ico", "apple-touch-icon-180x180.png", "dart.svg"],
			manifest: {
				name: "TriviaDart",
				short_name: "Trivia🎯",
				description: "Fast, customizable trivia web app supporting multiple question sources.",
				display: "standalone",
				background_color: "#1d232a",
				theme_color: "#1d232a",
				icons: [
					{
						src: "pwa-64x64.png",
						sizes: "64x64",
						type: "image/png",
					},
					{
						src: "pwa-192x192.png",
						sizes: "192x192",
						type: "image/png",
					},
					{
						src: "pwa-512x512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "any",
					},
					{
						src: "maskable-icon-512x512.png",
						sizes: "512x512",
						type: "image/png",
						purpose: "maskable",
					},
				],
			},
		}),
	],
	server: {
		watch: {
			usePolling: process.env.CHOKIDAR_USEPOLLING === "true",
		},
		host: true,
		strictPort: true,
		port: 3000,
	},
});
