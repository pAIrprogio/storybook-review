import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	detectPackageManager,
	findStorybookProject,
	isProjectPing,
} from "./storybook-project";

let root = "";

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), "storybook-project-"));
});

afterEach(async () => {
	await rm(root, { recursive: true, force: true });
});

async function storybookIn(dir: string, config = "export default {};") {
	await mkdir(join(root, dir, ".storybook"), { recursive: true });
	await writeFile(join(root, dir, ".storybook", "main.ts"), config);
}

describe("findStorybookProject", () => {
	test("given a Storybook in the current folder, when searching, then it is found", async () => {
		// Given
		await storybookIn(".");

		// When
		const search = await findStorybookProject(root, undefined);

		// Then
		expect(search).toEqual({
			kind: "found",
			project: { dir: root, configPath: join(root, ".storybook", "main.ts") },
		});
	});

	test("given one nested Storybook, when searching from the repo root, then it is found", async () => {
		// Given
		await storybookIn("apps/web");

		// When
		const search = await findStorybookProject(root, undefined);

		// Then
		expect(search.kind === "found" && search.project.dir).toBe(
			join(root, "apps/web"),
		);
	});

	test("given two nested Storybooks, when searching without --dir, then it is ambiguous", async () => {
		// Given
		await storybookIn("apps/web");
		await storybookIn("packages/ui");

		// When
		const search = await findStorybookProject(root, undefined);

		// Then
		expect(search).toEqual({
			kind: "ambiguous",
			dirs: [join(root, "apps/web"), join(root, "packages/ui")],
		});
	});

	test("given a Storybook inside node_modules only, when searching, then none is found", async () => {
		// Given
		await storybookIn("node_modules/some-lib");

		// When
		const search = await findStorybookProject(root, undefined);

		// Then
		expect(search).toEqual({ kind: "none" });
	});

	test("given --dir, when searching, then that folder is used", async () => {
		// Given
		await storybookIn("apps/web");
		await storybookIn("packages/ui");

		// When
		const search = await findStorybookProject(root, "packages/ui");

		// Then
		expect(search.kind === "found" && search.project.dir).toBe(
			join(root, "packages/ui"),
		);
	});
});

describe("detectPackageManager", () => {
	test("given a pnpm lockfile at the repo root, when detecting from a nested folder, then it is pnpm", async () => {
		// Given
		await mkdir(join(root, "apps/web"), { recursive: true });
		await writeFile(join(root, "pnpm-lock.yaml"), "");

		// When
		const manager = detectPackageManager(join(root, "apps/web"));

		// Then
		expect(manager).toBe("pnpm");
	});
});

describe("isProjectPing", () => {
	const ping = (configDir: string) => ({
		protocol: "storybook-review/2",
		configDir,
	});
	const projectIn = (dir: string) => ({
		dir: join(root, dir),
		configPath: join(root, dir, ".storybook", "main.ts"),
	});

	test("given a ping from the project's own Storybook, when checking, then it matches", async () => {
		// Given
		await storybookIn("web");

		// When
		const matches = isProjectPing(
			ping(join(root, "web", ".storybook")),
			projectIn("web"),
		);

		// Then
		expect(matches).toBe(true);
	});

	test("given a ping from another project's Storybook, when checking, then it does not match", async () => {
		// Given
		await storybookIn("web");
		await storybookIn("other");

		// When
		const matches = isProjectPing(
			ping(join(root, "other", ".storybook")),
			projectIn("web"),
		);

		// Then
		expect(matches).toBe(false);
	});

	test("given a ping through a symlinked folder, when checking, then it matches", async () => {
		// Given
		await storybookIn("web");
		await symlink(join(root, "web"), join(root, "link"));

		// When
		const matches = isProjectPing(
			ping(join(root, "link", ".storybook")),
			projectIn("web"),
		);

		// Then
		expect(matches).toBe(true);
	});

	test("given an older addon's text ping, when checking, then it does not match", async () => {
		// Given
		await storybookIn("web");

		// When
		const matches = isProjectPing("storybook-review/1", projectIn("web"));

		// Then
		expect(matches).toBe(false);
	});
});
