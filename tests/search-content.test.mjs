import assert from "node:assert/strict";
import test from "node:test";
import { GUIDES } from "../src/features/guides/content.ts";
import { getToolText } from "../src/features/tools/copy.ts";
import { getToolBySlug, getVisibleTools } from "../src/features/tools/registry.ts";
import { LOCALES } from "../src/lib/site.ts";

for (const locale of LOCALES) {
  test(`${locale}: published tools and guides are ready for search visitors`, async () => {
    const dictionary = (await import(`../src/features/tools/locales/${locale}.ts`)).default;
    for (const tool of getVisibleTools(locale)) {
      assert.ok(dictionary.tools[tool.id], `${tool.slug}: requires native copy`);
      const text = await getToolText(locale, tool);
      for (const field of ["title", "description", "longDescription", "howToUse"]) {
        assert.ok(text[field]?.trim(), `${tool.slug}: requires ${field}`);
      }
      assert.ok(text.examples?.some((example) => example.trim()), `${tool.slug}: requires a useful example`);
    }
    for (const { toolSlug, slug } of GUIDES) {
      assert.ok(getToolBySlug(toolSlug, locale), `${slug}: requires a working tool in this locale`);
    }
  });
}
