import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { games, tracks, visualLabs } from "../client/src/data/labCatalog";
import portal from "../client/src/data/portal.json";

const publicRoot = path.resolve(process.cwd(), "client/public");
const hrefs = [
  ...visualLabs,
  ...games,
  ...tracks.flatMap((track) => track.items),
].map((item) => item.href);

describe("portal content catalog", () => {
  it("keeps every catalog entry linked to an HTML file in public", () => {
    expect(visualLabs).toHaveLength(17);
    expect(games).toHaveLength(5);
    expect(tracks[0]?.items).toHaveLength(12);

    for (const href of hrefs) {
      expect(href).toMatch(/^\/labs\/.+\.html$/);
      expect(fs.existsSync(path.join(publicRoot, href.slice(1)))).toBe(true);
    }
  });

  it("keeps every home anchor pointed at an existing section", () => {
    const home = fs.readFileSync(path.resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
    const anchors = [...home.matchAll(/href="#([^\"]+)"/g)].map((match) => match[1]);

    expect(anchors).toContain("html-games");
    expect(anchors).toContain("trilhas");
    expect(new Set(anchors).size).toBeGreaterThan(4);

    for (const anchor of anchors) {
      expect(home).toContain(`id="${anchor}"`);
    }
  });

  it("keeps the requested header removals and all original Learning Labs links", () => {
    const home = fs.readFileSync(path.resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
    const header = home.split("</header>")[0] ?? "";

    expect(header).not.toContain("Acesso dos alunos");
    expect(header).not.toContain('to="/admin"');
    expect(header).toContain('text-[14px] uppercase');

    expect(portal.learningLabs).toHaveLength(3);
    for (const lab of portal.learningLabs) {
      if (lab.href.startsWith("#")) {
        expect(home).toContain(`id="${lab.href.slice(1)}"`);
      } else {
        expect(fs.existsSync(path.join(publicRoot, lab.href.replace(/^\//, "")))).toBe(true);
      }
    }
  });
});
