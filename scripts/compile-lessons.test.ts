import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { compileLessons } from "./compile-lessons";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

async function fixtureRoot(): Promise<string> {
  const root = await mkdtemp(join(process.cwd(), ".tmp-lessons-"));
  temporaryRoots.push(root);
  await mkdir(join(root, "content/lessons"), { recursive: true });
  await cp(
    join(process.cwd(), "content/lessons/power-rule.yaml"),
    join(root, "content/lessons/power-rule.yaml"),
  );
  return root;
}

describe("compileLessons", () => {
  it("generates deterministic typed output and accepts a current artifact", async () => {
    const rootDir = await fixtureRoot();
    await compileLessons({ rootDir });
    const generatedPath = join(rootDir, "content/generated/power-rule.ts");
    const first = await readFile(generatedPath, "utf8");

    await compileLessons({ rootDir });
    expect(await readFile(generatedPath, "utf8")).toBe(first);
    await expect(compileLessons({ rootDir, check: true })).resolves.toBeUndefined();
    expect(first).toContain("satisfies WorksheetContent");
  });

  it("rejects stale generated output in check mode", async () => {
    const rootDir = await fixtureRoot();
    await compileLessons({ rootDir });
    await writeFile(
      join(rootDir, "content/generated/power-rule.ts"),
      "// stale\n",
    );

    await expect(compileLessons({ rootDir, check: true })).rejects.toThrow(
      "is stale",
    );
  });
});
