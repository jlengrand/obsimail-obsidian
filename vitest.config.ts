import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		coverage: {
			provider: "v8",
			reporter: ["lcov", "text"],
			include: ["src/**/*.ts"],
			exclude: ["src/__mocks__/**", "src/__tests__/**"],
			thresholds: {
				perFile: true,
				lines: 70,
				functions: 70,
				branches: 70,
				statements: 70,
			},
		},
	},
	resolve: {
		alias: {
			obsidian: resolve(__dirname, "src/__mocks__/obsidian.ts"),
		},
	},
});
