import { createHash } from "node:crypto";
import { readdir, readFile, mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const defaultDataDir = path.join(rootDir, "src", "data");
const defaultMediaDir = path.join(rootDir, "public", "media");

const AIRTABLE_ATTACHMENT_URL = /^https?:\/\/[^/\s]+\.airtableusercontent\.com\//i;
const WEBP_QUALITY = 88;
const DOWNLOAD_CONCURRENCY = 4;
const DOWNLOAD_RETRIES = 3;
const LOCAL_MEDIA_PREFIX = "media/";

// The About portrait (airtable-about.json) keeps the film grain of the source
// photo, so it uses the same quality and maximum width as the bundled
// fallback (src/assets/hannah-yoo-portrait.webp).
const ABOUT_MEDIA_FILE = "airtable-about.json";
const ABOUT_MEDIA_OPTIONS = { webpQuality: 90, maxWidth: 1200 };

const EXT_BY_FORMAT = {
  webp: "webp",
  png: "png",
  gif: "gif",
  svg: "svg",
  avif: "avif",
  heic: "heic",
  tiff: "tiff",
  bmp: "bmp",
  ico: "ico",
};

const FORMAT_BY_CONTENT_TYPE = {
  "image/jpeg": "jpeg",
  "image/jpg": "jpeg",
  "image/webp": "webp",
  "image/png": "png",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/heic": "heic",
  "image/tiff": "tiff",
};

export const isAirtableAttachmentUrl = (value) =>
  typeof value === "string" && AIRTABLE_ATTACHMENT_URL.test(value.trim());

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const formatBytes = (bytes) => {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
};

const formatFromContentType = (contentType) => {
  const type = (contentType || "").split(";")[0].trim().toLowerCase();
  if (FORMAT_BY_CONTENT_TYPE[type]) return FORMAT_BY_CONTENT_TYPE[type];
  if (type.startsWith("image/")) return type.slice("image/".length).replace(/[^a-z0-9]+/g, "") || null;
  return null;
};

const extensionFromContentType = (contentType) => {
  const type = (contentType || "").split(";")[0].trim().toLowerCase();
  if (type === "image/svg+xml") return "svg";
  const subtype = type.split("/")[1] || "";
  const cleaned = subtype.replace(/[^a-z0-9]+/g, "");
  return cleaned || null;
};

async function fetchAttachment(url) {
  let lastError;

  for (let attempt = 1; attempt <= DOWNLOAD_RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: "follow",
        headers: { "User-Agent": "hannah-yoo-portfolio-build/1.0" },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length === 0) throw new Error("empty response body");

      return {
        buffer,
        contentType: (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase(),
      };
    } catch (error) {
      lastError = error;
      if (attempt < DOWNLOAD_RETRIES) await sleep(500 * attempt);
    }
  }

  throw new Error(`download failed after ${DOWNLOAD_RETRIES} attempts (${lastError?.message ?? lastError})`);
}

const getFileKey = (url) => createHash("sha256").update(url).digest("hex").slice(0, 16);

async function processAttachment(url, { mediaDir, webpQuality = WEBP_QUALITY, maxWidth }) {
  const { buffer, contentType } = await fetchAttachment(url);
  const metadata = await sharp(buffer).metadata().catch(() => null);
  const detectedFormat = (metadata?.format || "").toLowerCase();
  const contentTypeFormat = formatFromContentType(contentType);
  const format = detectedFormat || contentTypeFormat;
  // Trust the actual bytes (sharp metadata) over the response header, but fall
  // back to the header when sharp cannot read the format.
  const isJpeg = detectedFormat
    ? detectedFormat === "jpeg" || detectedFormat === "jpg"
    : contentTypeFormat === "jpeg";
  const key = getFileKey(url);

  let output = buffer;
  let fileName;
  let converted = false;

  if (isJpeg) {
    let pipeline = sharp(buffer).rotate();
    if (maxWidth) pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
    output = await pipeline.webp({ quality: webpQuality }).toBuffer();
    fileName = `${key}.webp`;
    converted = true;
  } else if (format && EXT_BY_FORMAT[format]) {
    fileName = `${key}.${EXT_BY_FORMAT[format]}`;
  } else {
    const extension = extensionFromContentType(contentType) || "bin";
    fileName = `${key}.${extension}`;
  }

  await writeFile(path.join(mediaDir, fileName), output);

  return {
    fileName,
    converted,
    format: format || "unknown",
    beforeBytes: buffer.length,
    afterBytes: output.length,
  };
}

const collectRemoteUrls = (value, isRemoteUrl, found) => {
  if (typeof value === "string") {
    if (isRemoteUrl(value)) found.add(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectRemoteUrls(item, isRemoteUrl, found);
    return;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectRemoteUrls(item, isRemoteUrl, found);
  }
};

const rewriteRemoteUrls = (value, isRemoteUrl, toLocal, stats) => {
  if (typeof value === "string") {
    if (!isRemoteUrl(value)) return value;
    const local = toLocal(value);
    if (local !== value) stats.replaced += 1;
    return local;
  }
  if (Array.isArray(value)) {
    return value.map((item) => rewriteRemoteUrls(item, isRemoteUrl, toLocal, stats));
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        rewriteRemoteUrls(item, isRemoteUrl, toLocal, stats),
      ])
    );
  }
  return value;
};

const collectLocalMediaFiles = (value, found = new Set()) => {
  if (typeof value === "string") {
    if (value.startsWith(LOCAL_MEDIA_PREFIX)) {
      const fileName = value.slice(LOCAL_MEDIA_PREFIX.length);
      if (fileName && !fileName.includes("..") && !fileName.includes("/")) found.add(fileName);
    }
    return found;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectLocalMediaFiles(item, found);
    return found;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectLocalMediaFiles(item, found);
  }
  return found;
};

const runPool = async (items, limit, worker) => {
  let nextIndex = 0;
  const results = new Array(items.length);
  const workerCount = Math.max(1, Math.min(limit, items.length));

  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex;
        nextIndex += 1;
        results[index] = await worker(items[index], index);
      }
    })
  );

  return results;
};

async function listDataFiles(dataDir) {
  const entries = await readdir(dataDir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /^airtable-.*\.json$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

/**
 * Downloads every Airtable attachment URL found in the generated data JSON,
 * stores it under `public/media/` (copied into `dist/media/` by Vite), converts
 * JPEGs to WebP, and rewrites the data JSON URLs to `media/<file>` paths.
 * `resolveAssetUrl()` in `src/lib/utils.ts` prefixes `import.meta.env.BASE_URL`
 * at runtime, so the deployed paths become `/portfolio/media/<file>`.
 */
export async function bundleMedia({
  dataDir = defaultDataDir,
  mediaDir = defaultMediaDir,
  dataFileNames,
  isRemoteUrl = isAirtableAttachmentUrl,
  webpQuality = WEBP_QUALITY,
  concurrency = DOWNLOAD_CONCURRENCY,
  logger = console.log,
} = {}) {
  const fileNames = dataFileNames ?? (await listDataFiles(dataDir));
  const dataEntries = [];
  const remoteUrls = new Set();
  const urlOptions = new Map();

  for (const name of fileNames) {
    const filePath = path.join(dataDir, name);
    const raw = await readFile(filePath, "utf8");
    const data = JSON.parse(raw);
    const fileUrls = new Set();
    collectRemoteUrls(data, isRemoteUrl, fileUrls);
    const fileOptions = name.toLowerCase() === ABOUT_MEDIA_FILE ? ABOUT_MEDIA_OPTIONS : null;
    for (const url of fileUrls) {
      remoteUrls.add(url);
      if (fileOptions) urlOptions.set(url, fileOptions);
    }
    dataEntries.push({ name, filePath, raw, data });
  }

  await mkdir(mediaDir, { recursive: true });

  const urlList = [...remoteUrls];
  const downloaded = new Map();
  let completed = 0;

  if (urlList.length > 0) {
    logger(`[Media] Bundling ${urlList.length} Airtable attachment URL(s) into ${path.relative(rootDir, mediaDir)}/ ...`);
    await runPool(urlList, concurrency, async (url) => {
      let result;
      try {
        const options = urlOptions.get(url);
        result = await processAttachment(url, {
          mediaDir,
          webpQuality: options?.webpQuality ?? webpQuality,
          maxWidth: options?.maxWidth,
        });
      } catch (error) {
        throw new Error(`[Media] ${error.message} — source: ${new URL(url).host}`);
      }
      downloaded.set(url, result);
      completed += 1;
      const change = result.converted
        ? `JPEG→WebP ${formatBytes(result.beforeBytes)} → ${formatBytes(result.afterBytes)}`
        : `${result.format} ${formatBytes(result.afterBytes)} (kept)`;
      logger(`[Media] (${completed}/${urlList.length}) ${result.fileName} · ${change}`);
    });
  } else {
    logger("[Media] No Airtable attachment URLs found in data JSON.");
  }

  const stats = { replaced: 0 };
  const referencedFiles = new Set();

  for (const entry of dataEntries) {
    const nextData = rewriteRemoteUrls(
      entry.data,
      isRemoteUrl,
      (url) => {
        const result = downloaded.get(url);
        return result ? `${LOCAL_MEDIA_PREFIX}${result.fileName}` : url;
      },
      stats
    );
    collectLocalMediaFiles(nextData, referencedFiles);
    const nextRaw = `${JSON.stringify(nextData, null, 2)}\n`;
    if (nextRaw !== entry.raw) await writeFile(entry.filePath, nextRaw);
  }

  // Keep the generated media folder in sync with the current data JSON so old
  // files from removed or replaced attachments do not accumulate in dist/.
  const existing = await readdir(mediaDir, { withFileTypes: true });
  let pruned = 0;
  for (const entry of existing) {
    if (!entry.isFile()) continue;
    if (referencedFiles.has(entry.name)) continue;
    await unlink(path.join(mediaDir, entry.name));
    pruned += 1;
  }

  const remainingFiles = new Set((await readdir(mediaDir)).filter(Boolean));
  const missingFiles = [...referencedFiles].filter((fileName) => !remainingFiles.has(fileName));
  if (missingFiles.length > 0) {
    logger(
      `[Media] ⚠️ ${missingFiles.length} referenced file(s) are missing from ${path.relative(rootDir, mediaDir)}/: ` +
        missingFiles.slice(0, 5).join(", ") +
        (missingFiles.length > 5 ? " …" : "")
    );
  }

  let beforeBytes = 0;
  let afterBytes = 0;
  let convertedCount = 0;
  for (const result of downloaded.values()) {
    beforeBytes += result.beforeBytes;
    afterBytes += result.afterBytes;
    if (result.converted) convertedCount += 1;
  }

  if (downloaded.size > 0) {
    const saved = beforeBytes > 0 ? Math.max(0, Math.round((1 - afterBytes / beforeBytes) * 100)) : 0;
    logger(
      `[Media] Done: ${downloaded.size} file(s) saved to ${path.relative(rootDir, mediaDir)}/ ` +
        `(${convertedCount} JPEG→WebP, ${downloaded.size - convertedCount} kept) · ` +
        `${formatBytes(beforeBytes)} → ${formatBytes(afterBytes)} (${saved}% smaller)` +
        (pruned > 0 ? ` · ${pruned} stale file(s) removed` : "")
    );
  }

  return {
    dataFiles: fileNames,
    downloaded: [...downloaded.values()],
    convertedCount,
    keptCount: downloaded.size - convertedCount,
    beforeBytes,
    afterBytes,
    rewrittenEntries: stats.replaced,
    referencedFiles: [...referencedFiles],
    referencedFileCount: referencedFiles.size,
    missingFiles,
    prunedCount: pruned,
  };
}

const isEntryPoint =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntryPoint) {
  bundleMedia().catch((error) => {
    console.error(`\n❌ [Media] ${error.message}`);
    process.exitCode = 1;
  });
}
