import fs from "node:fs/promises";
import path from "node:path";

function parseArgs(argv) {
  const args = { from: null, to: null, files: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--from") args.from = argv[++i];
    else if (a === "--to") args.to = argv[++i];
    else if (a === "--files") {
      for (let j = i + 1; j < argv.length; j += 1) {
        if (argv[j].startsWith("--")) break;
        args.files.push(argv[j]);
        i = j;
      }
    }
  }
  return args;
}

function extractMetaFromFilename(filename) {
  const base = filename.replace(/\.(md|mdx)$/i, "");
  const match = base.match(/^(\d{4}-\d{2}-\d{2})_(.+)$/);
  if (!match) return { date: null, title: base };
  return { date: match[1], title: match[2] };
}

function firstParagraph(markdown) {
  const lines = markdown.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) continue;
    if (line.startsWith(">")) continue;
    if (line.startsWith("```")) continue;
    return line.slice(0, 140);
  }
  return "";
}

function sanitizeObsidianLinks(markdown) {
  // [[xxx]] -> xxx
  return markdown.replace(/\[\[([^\]]+)\]\]/g, "$1");
}

function safeSlug(input, fallback) {
  // 優先保留 a-z0-9-，其他都砍掉，避免 Windows/URL 難搞
  const s = input
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/--+/g, "-");
  return s || fallback;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.from || !args.to || args.files.length === 0) {
    console.error(
      [
        "用法：",
        "  node scripts/import-daily-notes.mjs --from <每日筆記資料夾> --to <輸出資料夾> --files <檔名1> <檔名2> ...",
        "",
        "範例：",
        '  node scripts/import-daily-notes.mjs --from "..\\\\..\\\\每日筆記" --to ".\\\\src\\\\content\\\\blog" --files "2025-12-17_接案市場倒推_可產品化商機分析.md"',
      ].join("\n"),
    );
    process.exit(1);
  }

  const fromDir = path.resolve(process.cwd(), args.from);
  const toDir = path.resolve(process.cwd(), args.to);
  await fs.mkdir(toDir, { recursive: true });

  for (const file of args.files) {
    const srcPath = path.join(fromDir, file);
    const src = await fs.readFile(srcPath, "utf8");
    const meta = extractMetaFromFilename(file);

    const pubDate = meta.date ?? new Date().toISOString().slice(0, 10);
    const title = meta.title ?? file;
    const desc = firstParagraph(src);

    // 預設用「日期 + 英文 slug」，避免中文檔名造成網址難分享；若 title 全中文，就退回 date。
    const slug = safeSlug(title, pubDate);
    const outFilename = `${slug}.md`;
    const outPath = path.join(toDir, outFilename);

    const body = sanitizeObsidianLinks(src);
    const content =
      `---\n` +
      `title: "${title.replace(/"/g, '\\"')}"\n` +
      `description: "${desc.replace(/"/g, '\\"')}"\n` +
      `pubDate: ${pubDate}\n` +
      `---\n\n` +
      body +
      (body.endsWith("\n") ? "" : "\n");

    try {
      await fs.access(outPath);
      console.warn(`[skip] 已存在：${outFilename}`);
      continue;
    } catch {
      // ok
    }

    await fs.writeFile(outPath, content, "utf8");
    console.log(`[ok] ${file} -> ${path.relative(process.cwd(), outPath)}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});







