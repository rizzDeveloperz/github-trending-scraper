#!/usr/bin/env node
/**
 * GitHub Trending Scraper
 * CLI dan module ESM. Output default JSON; pakai --text untuk teks.
 *
 * Usage:
 *   node github-trending.js --help
 *
 * Credit: rizzDeveloperz — https://github.com/rizzDeveloperz
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_LIMIT = 10;
const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function normalizeLimit(value, fallback = DEFAULT_LIMIT) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.floor(number));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchText(url, { timeoutMs = DEFAULT_TIMEOUT_MS, retries = 1 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": USER_AGENT,
          "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "accept-language": "id-ID,id;q=0.9,en;q=0.8"
        },
        signal: controller.signal
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      const retryable = error.name === "AbortError" || /HTTP (5\d\d|429)/.test(error.message);
      if (attempt < retries && retryable) await sleep(500 * (attempt + 1));
      else throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

async function fetchJson(url, { timeoutMs = DEFAULT_TIMEOUT_MS, retries = 1 } = {}) {
  const text = await fetchText(url, { timeoutMs, retries });
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Respons bukan JSON valid.");
  }
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try { return String.fromCodePoint(Number.parseInt(hex, 16)); } catch { return ""; }
    })
    .replace(/&#(\d+);/g, (_, decimal) => {
      try { return String.fromCodePoint(Number(decimal)); } catch { return ""; }
    })
    .replace(/&amp;/gi, "&");
}

function stripTags(value) {
  return decodeEntities(String(value || "").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function attr(block, regex) {
  const match = String(block || "").match(regex);
  return match ? decodeEntities(match[1]) : "";
}

const SOURCE_URL = "https://github.com/trending";

const JSONLD_SKIP_TYPES = new Set([
  "website",
  "organization",
  "webpage",
  "breadcrumblist",
  "itemlist",
  "listitem",
  "searchaction",
  "entrypoint",
  "readaction",
  "imageobject",
  "person",
  "corporation"
]);

function extractJsonLd(html) {
  const scripts = [...String(html || "").matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => match[1]);
  const output = [];

  function collect(value) {
    if (Array.isArray(value)) {
      value.forEach(collect);
      return;
    }
    if (!value || typeof value !== "object") return;

    const rawType = value["@type"];
    const types = (Array.isArray(rawType) ? rawType : [rawType])
      .filter(Boolean)
      .map((type) => String(type).toLowerCase());
    const title = value.name || value.headline || value.title || "";
    const skip = types.some((type) => JSONLD_SKIP_TYPES.has(type));

    if (!skip && (title || value.url || value.offers)) {
      const offers = Array.isArray(value.offers) ? value.offers : [value.offers];
      let price = value.price ?? "";
      for (const offer of offers) {
        if (!offer || typeof offer !== "object") continue;
        const candidate = offer.price ?? offer.lowPrice;
        if (candidate !== undefined && candidate !== null && candidate !== "") {
          price = candidate;
          break;
        }
      }
      output.push({
        title: String(title),
        url: value.url || "",
        description: stripTags(value.description || ""),
        price: price === undefined || price === null ? "" : String(price),
        type: value["@type"] || ""
      });
    }

    for (const key of ["@graph", "mainEntity", "itemListElement", "itemListElements", "mainEntityOfPage", "item"]) {
      if (value[key]) collect(value[key]);
    }
  }

  for (const raw of scripts) {
    try { collect(JSON.parse(raw)); } catch {}
  }

  return output;
}

function firstText(block, pattern) {
  const match = String(block || "").match(pattern);
  return match ? stripTags(match[1]) : "";
}

function firstAttr(block, pattern) {
  const match = String(block || "").match(pattern);
  return match ? decodeEntities(match[1]) : "";
}

export function parseHtml(html, baseUrl, limit = DEFAULT_LIMIT) {
  const jsonLd = extractJsonLd(html);
  if (jsonLd.length) return jsonLd.slice(0, normalizeLimit(limit));

  const blocks = [...String(html || "").matchAll(/<article[\s>][\s\S]*?<\/article>/gi)]
    .map((match) => match[0]);

  if (blocks.length) {
    return blocks.map((block) => {
      const title = firstText(block, /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i) || stripTags(block).slice(0, 120);
      const rawHref = firstAttr(block, /href=["']([^"']+)["']/i);
      let url = baseUrl;
      if (rawHref) {
        try {
          const parsed = new URL(rawHref, baseUrl);
          const target = parsed.searchParams.get("return_to");
          url = target ? new URL(target, baseUrl).href : parsed.href;
        } catch {
          url = rawHref;
        }
      }
      const description = stripTags(block).replace(title, "").slice(0, 400);
      return { title: stripTags(title), url, description };
    }).filter((item) => item.title || item.url).slice(0, normalizeLimit(limit));
  }

  const pageTitle = firstText(html, /<title[^>]*>([\s\S]*?)<\/title>/i) || "Halaman";
  return [{
    title: stripTags(pageTitle),
    url: baseUrl,
    description: stripTags(html).slice(0, 500)
  }].slice(0, normalizeLimit(limit));
}

export async function scrape({ limit = DEFAULT_LIMIT, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const url = SOURCE_URL;
  const text = await fetchText(url, { timeoutMs });
  return parseHtml(text, url, limit);
}

function printHelp() {
  console.log(`
Usage:
  node github-trending.js [--limit 10] [--text]

Options:
  --limit N    Jumlah item maksimum (default 10)
  --text       Tampilkan teks manusiawi; default JSON
  --help       Tampilkan bantuan
`);
}

function printItems(items, asText) {
  if (asText) {
    if (items.length === 0) {
      console.log("Tidak ada hasil.");
      return;
    }
    for (const [index, item] of items.entries()) {
      console.log(`${index + 1}. ${item.title || "(tanpa judul)"}`);
      if (item.url) console.log(`   URL: ${item.url}`);
      if (item.price) console.log(`   Harga: ${item.price}`);
      if (item.description) console.log(`   Ringkasan: ${item.description.slice(0, 300)}`);
      console.log("");
    }
    return;
  }
  console.log(JSON.stringify(items, null, 2));
}

function parseOptions(argv) {
  const options = { command: null, limit: DEFAULT_LIMIT, json: !argv.includes("--text") };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--text") options.json = false;
    else if (arg === "--limit") {
      options.limit = normalizeLimit(argv[index + 1]);
      index += 1;
    } else if (!arg.startsWith("--")) {
      if (!options.command) options.command = arg;
    }
  }
  return options;
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (process.argv.slice(2).includes("--help") || process.argv.slice(2).includes("-h")) {
    printHelp();
    return;
  }
  try {
    const items = await scrape({ limit: options.limit });
    printItems(items, !options.json);
  } catch (error) {
    if (options.json) console.error(JSON.stringify({ error: error.message }, null, 2));
    else console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  }
}

const invokedDirectly = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) main();
