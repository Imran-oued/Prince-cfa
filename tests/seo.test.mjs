import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  slugifyProductName,
  getProductSlug,
  extractProductIdFromSlug,
  getProductUrl,
  toAbsoluteImageUrl,
} from "../src/lib/seo.ts";

test("SEO 1: slugifyProductName normalizes accents and spaces into clean URL slugs", () => {
  assert.equal(slugifyProductName("iPhone 18 Pro Max"), "iphone-18-pro-max");
  assert.equal(slugifyProductName("iPhone Duo"), "iphone-duo");
  assert.equal(slugifyProductName("Énergie Solaire & Kit 500W"), "energie-solaire-kit-500w");
});

test("SEO 2: getProductSlug & extractProductIdFromSlug round-trip accurately", () => {
  const slug = getProductSlug({ id: "pcfa-18duo", name: "iPhone Duo" });
  assert.equal(slug, "iphone-duo--pcfa-18duo");
  assert.equal(extractProductIdFromSlug(slug), "pcfa-18duo");
  assert.equal(extractProductIdFromSlug("pcfa-18duo"), "pcfa-18duo");
  assert.equal(getProductUrl({ id: "pcfa-18promax", name: "iPhone 18 Pro Max" }), "/produit/iphone-18-pro-max--pcfa-18promax");
});

test("SEO 3: toAbsoluteImageUrl resolves relative product paths into full URLs", () => {
  const abs = toAbsoluteImageUrl("/products/apple/iphone-18-duo-starwhite-v3.jpg");
  assert.ok(abs.startsWith("https://") || abs.startsWith("http://"));
  assert.ok(abs.endsWith("/products/apple/iphone-18-duo-starwhite-v3.jpg"));
});

test("SEO 4: Dedicated product route, sitemap.ts, and robots.ts exist for Google indexing", () => {
  const root = process.cwd();
  assert.ok(fs.existsSync(path.join(root, "src/app/produit/[slug]/page.tsx")));
  assert.ok(fs.existsSync(path.join(root, "src/app/sitemap.ts")));
  assert.ok(fs.existsSync(path.join(root, "src/app/robots.ts")));
});
