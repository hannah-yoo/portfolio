import { existsSync } from "node:fs";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

// Automatically load local .env / .env.local if present
for (const envFileName of [".env.local", ".env"]) {
  const envFilePath = path.join(rootDir, envFileName);
  if (existsSync(envFilePath)) {
    try {
      process.loadEnvFile(envFilePath);
    } catch {
      // ignore parsing errors
    }
  }
}

const rawToken =
  process.env.PORTFOLIO_TOKEN ||
  process.env.AIRTABLE_API_KEY ||
  process.env.AIRTABLE_TOKEN ||
  process.env.AIRTABLE_PAT ||
  "";

const token = rawToken.trim().replace(/^["']|["']$/g, "");

const baseId = process.env.AIRTABLE_BASE_ID || "app1rO1j6Asf3Ltjp";
const tableName = process.env.AIRTABLE_TABLE_NAME || "collections";
const airtableViewId = process.env.AIRTABLE_VIEW_ID || "viwraXnT87X1NKzpC";
const outputPath = path.join(rootDir, "src", "data", "airtable-projects.json");
const collectionsOutputPath = path.join(rootDir, "src", "data", "airtable-collections.json");
const cvOutputPath = path.join(rootDir, "src", "data", "airtable-cv.json");
const aboutOutputPath = path.join(rootDir, "src", "data", "airtable-about.json");
const aboutTableName = process.env.AIRTABLE_ABOUT_TABLE_NAME || "about";
const sheetId =
  process.env.PORTFOLIO_SHEET_ID || "1rVz650MRdZYBrJ2hRc6OZKyToFWlKnPh-RhWhufHxus";
// Chinese / Japanese artwork text kept in the repo. English, Korean, photos and
// order come only from Airtable `collections`.
const projectTranslationsPath = path.join(rootDir, "src", "data", "project-translations-zh-ja.json");

const fieldAliases = {
  title: ["title", "name", "artwork", "artwork name", "project", "project name", "작품명", "제목"],
  titleKo: ["title ko", "title korean", "korean title", "제목 한국어", "한국어 제목"],
  titleCn: ["title cn", "title zh", "title chinese", "chinese title", "제목 중국어"],
  titleJp: ["title jp", "title ja", "title japanese", "japanese title", "제목 일본어"],
  titleHk: ["title hk", "title tc", "title traditional chinese", "traditional chinese title", "title cantonese", "cantonese title", "title zh hk", "제목 광동어"],
  titleTw: ["title tw", "title zh tw", "title taiwanese", "taiwanese title", "title zh hant", "제목 대만어"],
  subtitle: ["subtitle", "summary", "short description", "sub title", "부제", "한줄설명"],
  subtitleKo: ["subtitle ko", "subtitle korean", "korean subtitle", "부제 한국어"],
  year: ["year", "project term", "date", "created", "연도", "제작연도", "날짜"],
  description: ["description", "body", "details", "note", "설명", "작품설명"],
  descriptionKo: ["description ko", "description korean", "korean description", "설명 한국어"],
  descriptionCn: ["description cn", "description zh", "description chinese", "chinese description", "설명 중국어"],
  descriptionJp: ["description jp", "description ja", "description japanese", "japanese description", "설명 일본어"],
  descriptionHk: ["description hk", "description tc", "description traditional chinese", "traditional chinese description", "description cantonese", "cantonese description", "설명 광동어"],
  descriptionTw: ["description tw", "description zh tw", "description taiwanese", "description zh hant", "설명 대만어"],
  topDescription: ["top description"],
  topDescriptionKo: ["top description ko", "top description korean"],
  middleDescription: ["middle description"],
  middleDescriptionKo: ["middle description ko", "middle description korean"],
  middleDescriptionCn: ["middle description cn", "middle description zh", "middle description chinese"],
  middleDescriptionJp: ["middle description jp", "middle description ja", "middle description japanese"],
  middleDescriptionHk: ["middle description hk", "middle description tc", "middle description traditional chinese", "middle description cantonese"],
  middleDescriptionTw: ["middle description tw", "middle description zh tw", "middle description taiwanese", "middle description zh hant"],
  middleDescriptionAfterImage: ["middle description after image"],
  bottomDescription: ["bottom description"],
  bottomDescriptionKo: ["bottom description ko", "bottom description korean"],
  bottomDescriptionCn: ["bottom description cn", "bottom description zh", "bottom description chinese"],
  bottomDescriptionJp: ["bottom description jp", "bottom description ja", "bottom description japanese"],
  bottomDescriptionHk: ["bottom description hk", "bottom description tc", "bottom description traditional chinese", "bottom description cantonese"],
  bottomDescriptionTw: ["bottom description tw", "bottom description zh tw", "bottom description taiwanese", "bottom description zh hant"],
  bottomDescriptionAfterImage: ["bottom description after image"],
  topDescriptionAfterImage: ["top description after image"],
  role: ["role", "services", "역할", "분야"],
  roleKo: ["role ko", "role korean", "korean role", "역할 한국어"],
  team: ["team", "client", "팀", "클라이언트"],
  teamKo: ["team ko", "team korean", "korean team", "client ko", "클라이언트 한국어"],
  teamCn: ["client cn", "team cn", "client zh", "team zh", "client chinese", "team chinese"],
  teamJp: ["client jp", "team jp", "client ja", "team ja", "client japanese", "team japanese"],
  teamHk: ["client hk", "team hk", "client tc", "team tc", "client traditional chinese", "team traditional chinese", "client cantonese", "team cantonese"],
  teamTw: ["client tw", "team tw", "client zh tw", "team zh tw", "client taiwanese", "team taiwanese", "client zh hant", "team zh hant"],
  personalWork: ["personal work", "personal work en", "personal work (en)", "personal work english", "personal work (english)", "개인 작업 영어"],
  personalWorkKo: ["personal work ko", "personal work (ko)", "personal work korean", "personal work (korean)", "개인 작업 한국어"],
  personalWorkCn: ["personal work cn", "personal work zh", "personal work chinese", "개인 작업 중국어"],
  personalWorkJp: ["personal work jp", "personal work ja", "personal work japanese", "개인 작업 일본어"],
  personalWorkHk: ["personal work hk", "personal work tc", "personal work traditional chinese", "personal work cantonese", "개인 작업 광동어"],
  personalWorkTw: ["personal work tw", "personal work zh tw", "personal work taiwanese", "personal work zh hant", "개인 작업 대만어"],
  relatedWork: ["related work", "related works", "related work title", "related work titles", "관련 작업"],
  timeline: ["timeline", "duration", "period", "기간"],
  timelineKo: ["timeline ko", "timeline korean", "korean timeline", "기간 한국어"],
  heroImage: [
    "hero image",
    "hero",
    "cover",
    "cover image",
    "image",
    "thumbnail",
    "main image",
    "대표 이미지",
    "커버",
    "썸네일",
  ],
  images: ["images", "photos", "photo gallery", "detail images", "gallery", "attachments", "상세 이미지", "이미지", "사진"],
  category: ["category", "type", "tag", "tags", "분류", "카테고리"],
  tags: ["tags", "subcategories", "work types", "disciplines", "labels"],
  tagsKo: ["tags ko", "tags korean", "korean tags", "태그 한국어"],
  tagsCn: ["tags cn", "tags zh", "tags chinese", "chinese tags", "태그 중국어"],
  tagsJp: ["tags jp", "tags ja", "tags japanese", "japanese tags", "태그 일본어"],
  tagsHk: ["tags hk", "tags tc", "tags traditional chinese", "traditional chinese tags", "tags cantonese", "cantonese tags"],
  tagsTw: ["tags tw", "tags zh tw", "tags taiwanese", "tags zh hant", "태그 대만어"],
  medium: ["medium", "mediums", "design disciplines", "매체"],
  mediumKo: ["medium ko", "medium korean", "korean medium", "매체 한국어"],
  mediumCn: ["medium cn", "medium zh", "medium chinese", "chinese medium", "매체 중국어"],
  mediumJp: ["medium jp", "medium ja", "medium japanese", "japanese medium", "매체 일본어"],
  mediumHk: ["medium hk", "medium tc", "medium traditional chinese", "traditional chinese medium", "medium cantonese", "cantonese medium"],
  mediumTw: ["medium tw", "medium zh tw", "medium taiwanese", "medium zh hant", "매체 대만어"],
  featured: ["featured", "highlight", "대표", "추천"],
  externalUrl: ["url", "link", "external url", "project url", "article url", "링크"],
};

const normalizeKey = (key) =>
  String(key)
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[()[\]{}]/g, " ")
    .replace(/[\s_\-/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// Case, spacing and singular/plural differences in field names (for example
// "Project Name" vs "Project Names", or "Description (KO)" vs "description ko")
// should not stop a column from being found. This only touches Latin tokens.
const singularizeKey = (key) =>
  key
    .split(" ")
    .map((token) => {
      if (token.length <= 3 || !/^[a-z]+$/.test(token)) return token;
      if (/ies$/.test(token)) return token.replace(/ies$/, "y");
      if (/(ss|x|z|ch|sh)es$/.test(token)) return token.replace(/es$/, "");
      if (/[^s]s$/.test(token)) return token.replace(/s$/, "");
      return token;
    })
    .join(" ");

const slugify = (value) =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-|-$/g, "") || "untitled-project";

const hasFieldValue = (fields, name) =>
  fields[name] !== undefined && fields[name] !== null && fields[name] !== "";

const findField = (fields, aliases) => {
  const fieldNames = Object.keys(fields);
  const entries = fieldNames.map((name) => {
    const key = normalizeKey(name);
    return { name, key, singular: singularizeKey(key) };
  });

  for (const alias of aliases) {
    const normAlias = normalizeKey(alias);
    const found = entries.find(
      (entry) => entry.key === normAlias && hasFieldValue(fields, entry.name)
    );
    if (found) {
      return fields[found.name];
    }
  }

  for (const alias of aliases) {
    const singularAlias = singularizeKey(normalizeKey(alias));
    const found = entries.find(
      (entry) => entry.singular === singularAlias && hasFieldValue(fields, entry.name)
    );
    if (found) {
      return fields[found.name];
    }
  }

  return undefined;
};

const asText = (value, fallback = "") => {
  if (Array.isArray(value)) return value.map((item) => asText(item)).filter(Boolean).join(", ");
  if (value && typeof value === "object") return value.name || value.text || value.url || fallback;
  return value === undefined || value === null || value === "" ? fallback : String(value);
};

const asBoolean = (value) =>
  value === true || (typeof value === "string" && value.trim().toLowerCase() === "true");

const asImagePosition = (value) => {
  if (value === undefined || value === null || String(value).trim() === "") return undefined;
  const position = Number(value);
  return Number.isInteger(position) && position >= 0 ? position : undefined;
};

const extractImages = (value, projectSlug, groupId) => {
  const values = Array.isArray(value) ? value : value ? [value] : [];
  const processed = [];

  for (let index = 0; index < values.length; index++) {
    const item = values[index];
    const rawUrl = typeof item === "object" ? item.url : item;
    if (!rawUrl) continue;

    const imgId = `${groupId || projectSlug}-${index + 1}`;

    processed.push({
      id: imgId,
      url: rawUrl,
      thumbnailUrl:
        typeof item === "object" && item.thumbnails?.full?.url
          ? item.thumbnails.full.url
          : rawUrl,
      alt: typeof item === "object" && item.filename ? item.filename : projectSlug,
      isAnimatedGif: typeof item === "object" && /\.gif$/i.test(item.filename || ""),
      width: item.layoutWidth || "full",
      aspectRatio:
        typeof item === "object" && item.width > 0 && item.height > 0
          ? item.width / item.height
          : undefined,
      groupId,
      layout: item.layout || "single",
    });
  }

  return processed;
};

const TO_BE_INDICATED = "To be indicated";

// About portrait: optional Airtable table (default `about`) with one record and
// an attachment field (default `Portrait`). Field names are matched loosely so
// `Portrait`, `Profile photo`, `사진` etc. all work.
const aboutPortraitAliases = [
  "portrait",
  "profile portrait",
  "profile photo",
  "profile picture",
  "profile",
  "photo",
  "picture",
  "image",
  "프로필 사진",
  "프로필",
  "사진",
];

const findAttachmentUrl = (fields, aliases) => {
  const entries = Object.keys(fields).map((name) => ({
    name,
    key: normalizeKey(name),
    singular: singularizeKey(normalizeKey(name)),
  }));

  for (const alias of aliases) {
    const aliasKey = normalizeKey(alias);
    const aliasSingular = singularizeKey(aliasKey);
    const matches = entries.filter(
      (entry) => entry.key === aliasKey || entry.singular === aliasSingular
    );
    for (const match of matches) {
      const value = fields[match.name];
      const attachments = Array.isArray(value) ? value : value ? [value] : [];
      for (const attachment of attachments) {
        if (typeof attachment === "string" && attachment.trim()) return attachment.trim();
        const url = attachment && typeof attachment === "object" ? attachment.url : "";
        if (typeof url === "string" && url.trim()) return url.trim();
      }
    }
  }

  return "";
};

const normalizeRecord = async ({ id, fields }) => {
  const title = asText(findField(fields, fieldAliases.title), TO_BE_INDICATED);
  if (title === TO_BE_INDICATED) return null;
  const slug = slugify(title);

  const heroValue = findField(fields, fieldAliases.heroImage);
  const galleryImages = findField(fields, fieldAliases.images);
  const galleryValues = Array.isArray(galleryImages)
    ? galleryImages
    : galleryImages
      ? [galleryImages]
      : [];
  const numberedImages = Object.entries(fields)
    .map(([name, value]) => ({
      match: normalizeKey(name).match(/^(?:image|photo|이미지|사진) (\d+)$/i),
      value,
    }))
    .filter(({ match }) => match && Number(match[1]) >= 2 && Number(match[1]) <= 10)
    .sort((first, second) => Number(first.match[1]) - Number(second.match[1]));
  const images = numberedImages.length
    ? numberedImages.flatMap(({ match, value }) => {
      const fieldNumber = Number(match[1]);
      const attachments = Array.isArray(value) ? value : value ? [value] : [];
      const layoutForAttachment = attachments.length === 2
        ? "pair"
        : attachments.length > 2
          ? "mosaic"
          : "single";
      return extractImages(
        attachments.map((attachment) => ({
          ...attachment,
          layoutWidth: layoutForAttachment === "pair" ? "half" : "full",
          layout:
            layoutForAttachment === "mosaic"
              ? attachment === attachments[0]
                ? "mosaic-lead"
                : "mosaic-tile"
              : "single",
        })),
        slug,
        `${slug}-${fieldNumber}`
      );
    })
    : extractImages(galleryValues, slug);

  let heroImage = "";
  let heroThumbnail = "";
  if (heroValue) {
    const heroExtracted = extractImages(heroValue, `${slug}-hero`);
    heroImage = heroExtracted[0]?.url || "";
    heroThumbnail = heroExtracted[0]?.thumbnailUrl || "";
  }
  if (!heroImage && images[0]?.url) {
    heroImage = images[0].url;
    heroThumbnail = images[0].thumbnailUrl || "";
  }
  const categoryRaw = asText(findField(fields, fieldAliases.category), "").toLowerCase();
  if (["engineering", "broadcast", "broadcasts"].includes(categoryRaw.trim())) return null;
  if (!categoryRaw.trim()) return null;
  const category =
    categoryRaw.includes("photograph") ||
    categoryRaw.includes("photo") ||
    categoryRaw.includes("video") ||
    categoryRaw.includes("사진") ||
    categoryRaw.includes("영상") ||
    categoryRaw.includes("촬영")
      ? "photography-video"
      : categoryRaw.includes("article") ||
        categoryRaw.includes("writing") ||
        categoryRaw.includes("fine art") ||
        categoryRaw.includes("fine-arts") ||
        categoryRaw.includes("미술") ||
        categoryRaw.includes("글")
      ? "fine-arts"
      : categoryRaw.includes("design") || categoryRaw.includes("디자인")
      ? "design"
      : categoryRaw.includes("fine art") || categoryRaw.includes("article") || categoryRaw.includes("writing") || categoryRaw.includes("미술") || categoryRaw.includes("글")
      ? "fine-arts"
      : null;
  if (!category) return null;

  return {
    id,
    slug,
    title,
    titleKo: asText(findField(fields, fieldAliases.titleKo)),
    titleCn: asText(findField(fields, fieldAliases.titleCn)),
    titleHk: asText(findField(fields, fieldAliases.titleHk)),
    titleTw: asText(findField(fields, fieldAliases.titleTw)),
    titleJp: asText(findField(fields, fieldAliases.titleJp)),
    subtitle: asText(findField(fields, fieldAliases.subtitle)),
    subtitleKo: asText(findField(fields, fieldAliases.subtitleKo)),
    year: asText(findField(fields, fieldAliases.year)),
    description: asText(findField(fields, fieldAliases.description)),
    descriptionKo: asText(findField(fields, fieldAliases.descriptionKo)),
    descriptionCn: asText(findField(fields, fieldAliases.descriptionCn)),
    descriptionHk: asText(findField(fields, fieldAliases.descriptionHk)),
    descriptionTw: asText(findField(fields, fieldAliases.descriptionTw)),
    descriptionJp: asText(findField(fields, fieldAliases.descriptionJp)),
    topDescription: asText(findField(fields, fieldAliases.topDescription)),
    topDescriptionKo: asText(findField(fields, fieldAliases.topDescriptionKo)),
    middleDescription: asText(findField(fields, fieldAliases.middleDescription)),
    middleDescriptionKo: asText(findField(fields, fieldAliases.middleDescriptionKo)),
    middleDescriptionCn: asText(findField(fields, fieldAliases.middleDescriptionCn)),
    middleDescriptionHk: asText(findField(fields, fieldAliases.middleDescriptionHk)),
    middleDescriptionTw: asText(findField(fields, fieldAliases.middleDescriptionTw)),
    middleDescriptionJp: asText(findField(fields, fieldAliases.middleDescriptionJp)),
    middleDescriptionAfterImage: asImagePosition(findField(fields, fieldAliases.middleDescriptionAfterImage)),
    bottomDescription: asText(findField(fields, fieldAliases.bottomDescription)),
    bottomDescriptionKo: asText(findField(fields, fieldAliases.bottomDescriptionKo)),
    bottomDescriptionCn: asText(findField(fields, fieldAliases.bottomDescriptionCn)),
    bottomDescriptionHk: asText(findField(fields, fieldAliases.bottomDescriptionHk)),
    bottomDescriptionTw: asText(findField(fields, fieldAliases.bottomDescriptionTw)),
    bottomDescriptionJp: asText(findField(fields, fieldAliases.bottomDescriptionJp)),
    bottomDescriptionAfterImage: asImagePosition(findField(fields, fieldAliases.bottomDescriptionAfterImage)),
    topDescriptionAfterImage: asImagePosition(findField(fields, fieldAliases.topDescriptionAfterImage)),
    role: asText(findField(fields, fieldAliases.role)),
    roleKo: asText(findField(fields, fieldAliases.roleKo)),
    team: asText(findField(fields, fieldAliases.team)),
    teamKo: asText(findField(fields, fieldAliases.teamKo)),
    teamCn: asText(findField(fields, fieldAliases.teamCn)),
    teamHk: asText(findField(fields, fieldAliases.teamHk)),
    teamTw: asText(findField(fields, fieldAliases.teamTw)),
    teamJp: asText(findField(fields, fieldAliases.teamJp)),
    personalWork: asText(findField(fields, fieldAliases.personalWork)),
    personalWorkKo: asText(findField(fields, fieldAliases.personalWorkKo)),
    personalWorkCn: asText(findField(fields, fieldAliases.personalWorkCn)),
    personalWorkHk: asText(findField(fields, fieldAliases.personalWorkHk)),
    personalWorkTw: asText(findField(fields, fieldAliases.personalWorkTw)),
    personalWorkJp: asText(findField(fields, fieldAliases.personalWorkJp)),
    relatedWork: asText(findField(fields, fieldAliases.relatedWork)),
    timeline: asText(findField(fields, fieldAliases.timeline)),
    timelineKo: asText(findField(fields, fieldAliases.timelineKo)),
    heroImage,
    heroThumbnail,
    externalUrl: asText(findField(fields, fieldAliases.externalUrl)),
    images,
    tags: asText(findField(fields, fieldAliases.tags))
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    tagsKo: asText(findField(fields, fieldAliases.tagsKo))
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    tagsCn: asText(findField(fields, fieldAliases.tagsCn))
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    tagsHk: asText(findField(fields, fieldAliases.tagsHk))
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    tagsTw: asText(findField(fields, fieldAliases.tagsTw))
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    tagsJp: asText(findField(fields, fieldAliases.tagsJp))
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    medium: asText(findField(fields, fieldAliases.medium))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    mediumKo: asText(findField(fields, fieldAliases.mediumKo))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    mediumCn: asText(findField(fields, fieldAliases.mediumCn))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    mediumHk: asText(findField(fields, fieldAliases.mediumHk))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    mediumTw: asText(findField(fields, fieldAliases.mediumTw))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    mediumJp: asText(findField(fields, fieldAliases.mediumJp))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    gridWidth: 6,
    featured: asBoolean(findField(fields, fieldAliases.featured)),
    category,
  };
};

// ---------------------------------------------------------------------------
// Google Sheet database (text content: `cv`, `intro`, `project-lang` tabs)
// ---------------------------------------------------------------------------

// Parses a CSV document (quoted cells, doubled quotes, line breaks inside a cell).
const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const input = String(text ?? "").replace(/^\uFEFF/, "");

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i += 1;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
};

// Reads one tab through the public CSV endpoint. The spreadsheet is shared as
// "anyone with the link: viewer", so GitHub Actions needs no OAuth token.
const fetchGoogleSheet = async (tabName) => {
  // `headers=1` pins the first row as the header row. Without it gviz
  // occasionally folds the first few data rows into the column labels.
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tabName)}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Google Sheet tab "${tabName}" request failed (HTTP ${response.status} ${response.statusText})`);
  }
  const text = await response.text();
  if (/^\s*</.test(text)) {
    throw new Error(
      `Google Sheet tab "${tabName}" did not return CSV. Check that the file is shared with "anyone with the link".`
    );
  }
  const [headerRow = [], ...bodyRows] = parseCsv(text);
  const headers = headerRow.map((name) => normalizeKey(name));
  return bodyRows
    .map((cells) => cells.map((cell) => cell.trim()))
    .filter((cells) => cells.some(Boolean))
    .map((cells) => {
      const row = {};
      headers.forEach((name, index) => {
        if (name) row[name] = cells[index] ?? "";
      });
      return row;
    });
};

const loadGoogleSheets = async () => {
  // `project-lang` is its own tab so an error there does not take cv / intro
  // down with it; its translations fall back to the repo JSON file.
  const projectLangPromise = fetchGoogleSheet("project-lang")
    .then((rows) => ({ rows, error: null }))
    .catch((error) => ({ rows: null, error }));
  const [cvRows, introRows, projectLangResult] = await Promise.all([
    fetchGoogleSheet("cv"),
    fetchGoogleSheet("intro"),
    projectLangPromise,
  ]);
  return {
    cvRows,
    introRows,
    projectLangRows: projectLangResult.rows,
    projectLangError: projectLangResult.error,
  };
};

const rowText = (row, ...aliases) => asText(findField(row ?? {}, aliases)).trim();

// Accepts either an array of strings or a comma separated string.
const splitSheetList = (value) => {
  const values = Array.isArray(value) ? value : String(value ?? "").split(/[,，、]/);
  return values.map((item) => asText(item).trim()).filter(Boolean);
};

const cvEntryFromSheetRow = (row, index) => {
  const title = rowText(row, "project name", "title", "title en", "project");
  const titleKo = rowText(row, "project ko", "title ko");
  // Headers use `cn` / `hk` / `tw` / `jp`; the older `zh` / `ja` / `tc` names are still read.
  const titleCn = rowText(row, "project cn", "project zh", "title cn", "title zh");
  const titleHk = rowText(row, "project hk", "project tc", "title hk", "title tc");
  const titleTw = rowText(row, "project tw", "title tw");
  const titleJp = rowText(row, "project jp", "project ja", "title jp", "title ja");
  const organization = rowText(row, "organization");
  const organizationKo = rowText(row, "organization ko");
  const organizationCn = rowText(row, "organization cn", "organization zh");
  const organizationHk = rowText(row, "organization hk", "organization tc");
  const organizationTw = rowText(row, "organization tw");
  const organizationJp = rowText(row, "organization jp", "organization ja");
  const description = rowText(row, "description", "description en");
  const descriptionKo = rowText(row, "description ko");
  const descriptionCn = rowText(row, "description cn", "description zh");
  const descriptionHk = rowText(row, "description hk", "description tc");
  const descriptionTw = rowText(row, "description tw");
  const descriptionJp = rowText(row, "description jp", "description ja");
  const year = rowText(row, "project term", "year", "period", "date", "dates", "timeline");
  const category = rowText(row, "category");

  if (
    !(
      title || titleKo || titleCn || titleHk || titleTw || titleJp ||
      organization || organizationKo || organizationCn || organizationHk || organizationTw || organizationJp ||
      year || description || descriptionKo || descriptionCn || descriptionHk || descriptionTw || descriptionJp
    )
  ) {
    return null;
  }

  return {
    id: `cv-sheet-${index + 1}`,
    year,
    title,
    titleKo,
    titleCn,
    titleHk,
    titleTw,
    titleJp,
    organization,
    organizationKo,
    organizationCn,
    organizationHk,
    organizationTw,
    organizationJp,
    description,
    descriptionKo,
    descriptionCn,
    descriptionHk,
    descriptionTw,
    descriptionJp,
    category,
  };
};

const cvEntriesFromSheet = (cvRows) =>
  cvRows.map((row, index) => cvEntryFromSheetRow(row, index)).filter(Boolean);

// `intro` tab: one row per key — `about` carries the profile intro and
// postscript, the three category keys carry the collection headings/descriptions.
const applyIntroSheet = (introRows, introContent, collections) => {
  const rowsByKey = new Map();
  introRows.forEach((row) => {
    const key = rowText(row, "key").normalize("NFKC").toLowerCase();
    if (key && !rowsByKey.has(key)) rowsByKey.set(key, row);
  });

  const nextIntro = { ...introContent };
  const about = rowsByKey.get("about");
  if (about) {
    const fields = [
      ["intro", "description", "intro"],
      ["introKo", "description ko", "intro ko"],
      ["introCn", "description cn", "description zh", "intro cn", "intro zh"],
      ["introHk", "description hk", "description tc", "intro hk", "intro tc"],
      ["introTw", "description tw", "intro tw"],
      ["introJp", "description jp", "description ja", "intro jp", "intro ja"],
      ["postscript", "postscript"],
      ["postscriptKo", "postscript ko"],
      ["postscriptCn", "postscript cn", "postscript zh"],
      ["postscriptHk", "postscript hk", "postscript tc"],
      ["postscriptTw", "postscript tw"],
      ["postscriptJp", "postscript jp", "postscript ja"],
    ];
    for (const [field, ...aliases] of fields) {
      const value = rowText(about, ...aliases);
      if (value) nextIntro[field] = value;
    }
    // The about row's title is the "About" menu label in the localized modes.
    for (const [field, ...aliases] of [
      ["aboutTitle", "title"],
      ["aboutTitleKo", "title ko"],
      ["aboutTitleCn", "title cn", "title zh"],
      ["aboutTitleHk", "title hk", "title tc"],
      ["aboutTitleTw", "title tw"],
      ["aboutTitleJp", "title jp", "title ja"],
    ]) {
      const value = rowText(about, ...aliases);
      if (value) nextIntro[field] = value;
    }
  }

  const nextCollections = (Array.isArray(collections) ? collections : []).map((collection) => {
    const row = rowsByKey.get(String(collection.category || "").toLowerCase());
    if (!row) return collection;
    const next = { ...collection };
    for (const field of [
      "title", "titleKo", "titleCn", "titleHk", "titleTw", "titleJp",
      "description", "descriptionKo", "descriptionCn", "descriptionHk", "descriptionTw", "descriptionJp",
    ]) {
      const value = rowText(row, field.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`));
      if (value) next[field] = value;
    }
    return next;
  });

  return { introContent: nextIntro, collections: nextCollections, matched: rowsByKey.size > 0 };
};

const isMissingTranslation = (value) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

// ---------------------------------------------------------------------------
// Artwork translations: `project-lang` tab (slug -> cn / hk / tw / jp fields).
// English, Korean, photos and order come ONLY from Airtable `collections`; the
// sheet only supplies the cn / hk / tw / jp translations. The `title (ref)`
// column is a human reference and is never read.
// ---------------------------------------------------------------------------
const projectTranslationFields = [
  { key: "titleCn", field: "titleCn" },
  { key: "titleHk", field: "titleHk" },
  { key: "titleTw", field: "titleTw" },
  { key: "titleJp", field: "titleJp" },
  { key: "teamCn", field: "teamCn" },
  { key: "teamHk", field: "teamHk" },
  { key: "teamTw", field: "teamTw" },
  { key: "teamJp", field: "teamJp" },
  { key: "mediumCn", field: "mediumCn", list: true },
  { key: "mediumHk", field: "mediumHk", list: true },
  { key: "mediumTw", field: "mediumTw", list: true },
  { key: "mediumJp", field: "mediumJp", list: true },
  { key: "tagsCn", field: "tagsCn", list: true },
  { key: "tagsHk", field: "tagsHk", list: true },
  { key: "tagsTw", field: "tagsTw", list: true },
  { key: "tagsJp", field: "tagsJp", list: true },
  { key: "descriptionCn", field: "descriptionCn" },
  { key: "descriptionHk", field: "descriptionHk" },
  { key: "descriptionTw", field: "descriptionTw" },
  { key: "descriptionJp", field: "descriptionJp" },
  { key: "middleDescriptionCn", field: "middleDescriptionCn" },
  { key: "middleDescriptionHk", field: "middleDescriptionHk" },
  { key: "middleDescriptionTw", field: "middleDescriptionTw" },
  { key: "middleDescriptionJp", field: "middleDescriptionJp" },
  { key: "bottomDescriptionCn", field: "bottomDescriptionCn" },
  { key: "bottomDescriptionHk", field: "bottomDescriptionHk" },
  { key: "bottomDescriptionTw", field: "bottomDescriptionTw" },
  { key: "bottomDescriptionJp", field: "bottomDescriptionJp" },
  { key: "personalWorkCn", field: "personalWorkCn" },
  { key: "personalWorkHk", field: "personalWorkHk" },
  { key: "personalWorkTw", field: "personalWorkTw" },
  { key: "personalWorkJp", field: "personalWorkJp" },
];

const projectLangColumns = [
  { field: "titleCn", aliases: ["title cn", "title zh"] },
  { field: "titleHk", aliases: ["title hk", "title tc"] },
  { field: "titleTw", aliases: ["title tw"] },
  { field: "titleJp", aliases: ["title jp", "title ja"] },
  { field: "teamCn", aliases: ["client cn", "client zh", "team cn", "team zh"] },
  { field: "teamHk", aliases: ["client hk", "client tc", "team hk", "team tc"] },
  { field: "teamTw", aliases: ["client tw", "team tw"] },
  { field: "teamJp", aliases: ["client jp", "client ja", "team jp", "team ja"] },
  { field: "mediumCn", aliases: ["medium cn", "medium zh"], list: true },
  { field: "mediumHk", aliases: ["medium hk", "medium tc"], list: true },
  { field: "mediumTw", aliases: ["medium tw"], list: true },
  { field: "mediumJp", aliases: ["medium jp", "medium ja"], list: true },
  { field: "tagsCn", aliases: ["tags cn", "tags zh"], list: true },
  { field: "tagsHk", aliases: ["tags hk", "tags tc"], list: true },
  { field: "tagsTw", aliases: ["tags tw"], list: true },
  { field: "tagsJp", aliases: ["tags jp", "tags ja"], list: true },
  { field: "descriptionCn", aliases: ["description cn", "description zh"] },
  { field: "descriptionHk", aliases: ["description hk", "description tc"] },
  { field: "descriptionTw", aliases: ["description tw"] },
  { field: "descriptionJp", aliases: ["description jp", "description ja"] },
  { field: "middleDescriptionCn", aliases: ["middle description cn", "middle description zh"] },
  { field: "middleDescriptionHk", aliases: ["middle description hk", "middle description tc"] },
  { field: "middleDescriptionTw", aliases: ["middle description tw"] },
  { field: "middleDescriptionJp", aliases: ["middle description jp", "middle description ja"] },
  { field: "bottomDescriptionCn", aliases: ["bottom description cn", "bottom description zh"] },
  { field: "bottomDescriptionHk", aliases: ["bottom description hk", "bottom description tc"] },
  { field: "bottomDescriptionTw", aliases: ["bottom description tw"] },
  { field: "bottomDescriptionJp", aliases: ["bottom description jp", "bottom description ja"] },
  { field: "personalWorkCn", aliases: ["personal work cn", "personal work zh"] },
  { field: "personalWorkHk", aliases: ["personal work hk", "personal work tc"] },
  { field: "personalWorkTw", aliases: ["personal work tw"] },
  { field: "personalWorkJp", aliases: ["personal work jp", "personal work ja"] },
];

const projectLangTranslations = (rows) => {
  const translations = {};
  for (const row of rows ?? []) {
    const slug = rowText(row, "slug").trim();
    if (!slug) continue;
    const entry = {};
    for (const { field, aliases, list } of projectLangColumns) {
      const value = list ? splitSheetList(rowText(row, ...aliases)) : rowText(row, ...aliases);
      if (!isMissingTranslation(value)) entry[field] = value;
    }
    if (Object.keys(entry).length > 0) translations[slug] = entry;
  }
  return translations;
};

// Field names used before the cn / hk / tw / jp rename (including the short
// `tc` era), plus the old `client*` keys of the local fallback file (which map
// to the site's `team*` fields).
const legacyTranslationKeyAliases = {
  titleZh: "titleCn", titleJa: "titleJp",
  titleTc: "titleHk",
  clientZh: "teamCn", clientJa: "teamJp", clientCn: "teamCn", clientJp: "teamJp",
  clientTc: "teamHk", clientTw: "teamTw",
  mediumZh: "mediumCn", mediumJa: "mediumJp", mediumTc: "mediumHk",
  tagsZh: "tagsCn", tagsJa: "tagsJp", tagsTc: "tagsHk",
  descriptionZh: "descriptionCn", descriptionJa: "descriptionJp", descriptionTc: "descriptionHk",
  middleDescriptionZh: "middleDescriptionCn", middleDescriptionJa: "middleDescriptionJp", middleDescriptionTc: "middleDescriptionHk",
  bottomDescriptionZh: "bottomDescriptionCn", bottomDescriptionJa: "bottomDescriptionJp", bottomDescriptionTc: "bottomDescriptionHk",
  personalWorkZh: "personalWorkCn", personalWorkJa: "personalWorkJp", personalWorkTc: "personalWorkHk",
};

const normalizeTranslationEntry = (entry) => {
  if (!entry || typeof entry !== "object") return null;
  const next = {};
  for (const [key, value] of Object.entries(entry)) {
    if (legacyTranslationKeyAliases[key] || /Zh$|Ja$/.test(key)) continue;
    next[key] = value;
  }
  for (const [key, value] of Object.entries(entry)) {
    const target = legacyTranslationKeyAliases[key];
    if (!target) continue;
    if (isMissingTranslation(next[target]) && !isMissingTranslation(value)) next[target] = value;
  }
  return next;
};

// Fallback when the `project-lang` tab cannot be read: the repo file
// `src/data/project-translations-zh-ja.json` (slug -> cn / hk / tw / jp fields).
const readProjectTranslations = async () => {
  try {
    const existing = JSON.parse(await readFile(projectTranslationsPath, "utf8"));
    if (!existing || typeof existing !== "object" || Array.isArray(existing)) return {};
    const normalized = {};
    for (const [slug, entry] of Object.entries(existing)) {
      const next = normalizeTranslationEntry(entry);
      if (next) normalized[slug] = next;
    }
    return normalized;
  } catch {
    return {};
  }
};

// Old JSON files in the repo still carry `*Zh` / `*Ja` field names. They are
// folded into `*Cn` / `*Jp` when an existing JSON is reused without a fresh
// sheet read, so only the new field names are ever written back.
const legacyFieldAliases = {
  titleZh: "titleCn", titleJa: "titleJp", titleTc: "titleHk",
  descriptionZh: "descriptionCn", descriptionJa: "descriptionJp", descriptionTc: "descriptionHk",
  middleDescriptionZh: "middleDescriptionCn", middleDescriptionJa: "middleDescriptionJp", middleDescriptionTc: "middleDescriptionHk",
  bottomDescriptionZh: "bottomDescriptionCn", bottomDescriptionJa: "bottomDescriptionJp", bottomDescriptionTc: "bottomDescriptionHk",
  teamZh: "teamCn", teamJa: "teamJp", teamTc: "teamHk",
  personalWorkZh: "personalWorkCn", personalWorkJa: "personalWorkJp", personalWorkTc: "personalWorkHk",
  tagsZh: "tagsCn", tagsJa: "tagsJp", tagsTc: "tagsHk",
  mediumZh: "mediumCn", mediumJa: "mediumJp", mediumTc: "mediumHk",
  introZh: "introCn", introJa: "introJp", introTc: "introHk",
  postscriptZh: "postscriptCn", postscriptJa: "postscriptJp", postscriptTc: "postscriptHk",
  aboutTitleZh: "aboutTitleCn", aboutTitleJa: "aboutTitleJp", aboutTitleTc: "aboutTitleHk",
  organizationZh: "organizationCn", organizationJa: "organizationJp", organizationTc: "organizationHk",
};

const migrateLegacyFields = (value) => {
  if (Array.isArray(value)) return value.map(migrateLegacyFields);
  if (!value || typeof value !== "object") return value;
  const next = {};
  for (const [key, fieldValue] of Object.entries(value)) {
    if (legacyFieldAliases[key]) continue;
    next[key] = migrateLegacyFields(fieldValue);
  }
  for (const [legacyKey, currentKey] of Object.entries(legacyFieldAliases)) {
    const legacyValue = value[legacyKey];
    if (legacyValue === undefined) continue;
    if (isMissingTranslation(next[currentKey]) && !isMissingTranslation(legacyValue)) {
      next[currentKey] = migrateLegacyFields(legacyValue);
    }
  }
  return next;
};

const applyProjectTranslations = (projects, translations) => {
  let matched = 0;
  const merged = projects.map((project) => {
    const translation = translations?.[project.slug];
    if (!translation || typeof translation !== "object") return project;
    matched += 1;
    const next = { ...project };
    for (const { key, field, list } of projectTranslationFields) {
      const value = list ? splitSheetList(translation[key]) : asText(translation[key]).trim();
      if (isMissingTranslation(value)) continue;
      // Only the cn / hk / tw / jp translation fields are written here; the
      // English, Korean, photo, category and order fields from Airtable stay untouched.
      next[field] = value;
    }
    return next;
  });
  return { projects: merged, matched, translationSlugs: Object.keys(translations || {}).length };
};

const readExistingCv = async () => {
  try {
    const existing = migrateLegacyFields(JSON.parse(await readFile(cvOutputPath, "utf8")));
    return existing && typeof existing === "object" ? existing : {};
  } catch {
    return {};
  }
};

const readExistingCollections = async () => {
  try {
    const existing = JSON.parse(await readFile(collectionsOutputPath, "utf8"));
    return Array.isArray(existing) ? migrateLegacyFields(existing) : [];
  } catch {
    return [];
  }
};

const readExistingAbout = async () => {
  try {
    const existing = JSON.parse(await readFile(aboutOutputPath, "utf8"));
    return existing && typeof existing === "object" && !Array.isArray(existing) ? existing : {};
  } catch {
    return {};
  }
};

const writeAboutPortrait = async (portrait) => {
  const current = await readExistingAbout();
  const next = { ...current, portrait };
  await mkdir(path.dirname(aboutOutputPath), { recursive: true });
  await writeFile(aboutOutputPath, `${JSON.stringify(next, null, 2)}\n`);
};

// Fetches the About portrait attachment from the Airtable `about` table (or
// AIRTABLE_ABOUT_TABLE_NAME). Best-effort: a missing table, missing token
// access or network error only logs a warning, leaving the existing
// airtable-about.json value (and the bundled WebP fallback) in place.
const syncAboutPortrait = async () => {
  const url = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(aboutTableName)}`;
  const records = [];
  let offset;

  try {
    do {
      const requestUrl = new URL(url);
      if (offset) requestUrl.searchParams.set("offset", offset);

      const response = await fetch(requestUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 404) {
        console.log(
          `ℹ️  [Sync] Airtable table "${aboutTableName}" not found — keeping the bundled About portrait fallback.`
        );
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Airtable API error (HTTP ${response.status} ${response.statusText}): ${errorText}`);
      }

      const payload = await response.json();
      records.push(...(payload.records || []));
      offset = payload.offset;
    } while (offset);

    let portrait = "";
    for (const record of records) {
      const found = findAttachmentUrl(record.fields || {}, aboutPortraitAliases);
      if (found) {
        portrait = found;
        break;
      }
    }

    await writeAboutPortrait(portrait);

    if (portrait) {
      console.log(
        `✓ [Sync] About portrait from Airtable table "${aboutTableName}" (${records.length} record(s)).`
      );
    } else {
      console.log(
        `ℹ️  [Sync] Airtable table "${aboutTableName}" has no portrait attachment — using the bundled fallback.`
      );
    }
  } catch (error) {
    console.warn(
      `⚠️  [Sync] Could not fetch the About portrait from Airtable table "${aboutTableName}": ${error.message}`
    );
    console.warn("ℹ️  [Sync] Keeping the existing About portrait value / bundled fallback.");
  }
};

// Writes airtable-cv.json and airtable-collections.json from the Google Sheet
// (`cv` and `intro` tabs). CV and intro text lives only in the Google Sheet now
// that the Airtable `cv` / `intro` tables are retired; if the sheet cannot be
// read, the values already in the JSON files stay as they are.
const writeCvOutputs = async ({ sheet }) => {
  const cvCurrent = await readExistingCv();
  let cvNext = {
    ...cvCurrent,
    entries: Array.isArray(cvCurrent.entries) ? cvCurrent.entries : [],
  };
  let collectionsNext = await readExistingCollections();

  if (sheet) {
    const cvFromSheet = cvEntriesFromSheet(sheet.cvRows);
    if (cvFromSheet.length > 0) {
      cvNext = { ...cvNext, entries: cvFromSheet };
      console.log(`✓ [Sync] CV entries from Google Sheet: ${cvFromSheet.length} row(s).`);
    }
    const applied = applyIntroSheet(sheet.introRows, cvNext, collectionsNext);
    cvNext = applied.introContent;
    collectionsNext = applied.collections;
    if (applied.matched) {
      console.log(`✓ [Sync] Intro / collection text from Google Sheet (${sheet.introRows.length} row(s)).`);
    }
  }

  await writeFile(cvOutputPath, `${JSON.stringify(cvNext, null, 2)}\n`);
  await writeFile(collectionsOutputPath, `${JSON.stringify(collectionsNext, null, 2)}\n`);
};

async function syncAirtable() {
  const isCI = Boolean(process.env.CI || process.env.GITHUB_ACTIONS);
  console.log(`\n[Sync] PORTFOLIO_TOKEN status: ${token ? `Found (length: ${token.length})` : "NOT FOUND"}`);

  // 1. Google Sheet: text database for `cv`, `intro` and `project-lang`.
  let sheet = null;
  try {
    sheet = await loadGoogleSheets();
    console.log(
      `✓ [Sync] Google Sheet loaded (cv: ${sheet.cvRows.length}, intro: ${sheet.introRows.length}, project-lang: ${sheet.projectLangRows ? sheet.projectLangRows.length : 0})`
    );
    if (sheet.projectLangError) {
      console.warn(`⚠️  [Sync] Could not read Google Sheet tab "project-lang": ${sheet.projectLangError.message}`);
    }
  } catch (sheetError) {
    console.warn(`⚠️  [Sync] Could not read Google Sheet ${sheetId}: ${sheetError.message}`);
    console.warn("ℹ️  [Sync] Keeping CV / intro / translations from the existing JSON files.");
  }

  // 2. cn / hk / tw / jp artwork translations: the Google Sheet `project-lang` tab is
  // the primary source; the repo file is the fallback when the tab is unavailable.
  let translations;
  let translationSource;
  if (sheet?.projectLangRows) {
    translations = projectLangTranslations(sheet.projectLangRows);
    translationSource = "Google Sheet project-lang";
  } else {
    translations = await readProjectTranslations();
    translationSource = "src/data/project-translations-zh-ja.json";
  }
  console.log(
    `✓ [Sync] Project cn/hk/tw/jp translations loaded (${Object.keys(translations).length} slug(s) from ${translationSource}).`
  );

  if (!token) {
    if (isCI) {
      console.log("::error title=Missing Airtable Token::PORTFOLIO_TOKEN is missing or empty in GitHub Actions! Please verify your Repository Secret name.");
      throw new Error(
        "❌ PORTFOLIO_TOKEN is missing in GitHub Actions! Please check repository secrets or environment secrets."
      );
    }
    console.warn("\n⚠️  [Sync] PORTFOLIO_TOKEN is not set locally.");
    console.warn("👉 Add your token to .env to fetch artworks from Airtable:");
    console.warn("   PORTFOLIO_TOKEN=patXXXXXXXXXXXXXXX.XXXXXXXXXXXXX\n");
    console.log("ℹ️  [Sync] Skipped Airtable About portrait fetch (no token) — the bundled WebP fallback stays.");

    if (existsSync(outputPath)) {
      try {
        const rawExisting = JSON.parse(await readFile(outputPath, "utf8"));
        const existing = Array.isArray(rawExisting) ? migrateLegacyFields(rawExisting) : rawExisting;
        if (Array.isArray(existing) && existing.length > 0) {
          const merged = applyProjectTranslations(existing, translations);
          if (merged.matched > 0) {
            await writeFile(outputPath, `${JSON.stringify(merged.projects, null, 2)}\n`);
            console.log(
              `✅ [Sync] Preserved ${existing.length} existing project(s) in airtable-projects.json and applied cn/hk/tw/jp translations to ${merged.matched} project(s).`
            );
          } else {
            console.log(`ℹ️  [Sync] Preserving ${existing.length} existing project(s) in airtable-projects.json.`);
          }
          await writeCvOutputs({ sheet });
          console.log("");
          return;
        }
      } catch {}
    }

    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, "[]\n");
    await writeCvOutputs({ sheet });
    return;
  }

  console.log(`🔄 [Sync] Fetching from Airtable (Base: ${baseId}, Table: ${tableName})...`);
  const url = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(tableName)}`;
  const records = [];
  let offset;

  try {
    do {
      const requestUrl = new URL(url);
      if (offset) requestUrl.searchParams.set("offset", offset);
      requestUrl.searchParams.set("view", airtableViewId);

      const response = await fetch(requestUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Airtable API error (HTTP ${response.status} ${response.statusText}): ${errorText}`);
      }

      const payload = await response.json();
      records.push(...(payload.records || []));
      offset = payload.offset;
    } while (offset);

    if (records.length === 0) {
      console.warn("⚠️  [Sync] Airtable returned 0 records. Check if the table has data.");
    } else {
      console.log(`✓ [Sync] Received ${records.length} record(s). Sample fields:`, Object.keys(records[0]?.fields || {}));
    }

    const projects = [];
    for (let i = 0; i < records.length; i++) {
      const project = await normalizeRecord(records[i]);
      if (project) projects.push(project);
    }

    const translated = applyProjectTranslations(projects, translations);
    const outputProjects = translated.projects;
    console.log(
      `✓ [Sync] Applied cn/hk/tw/jp translations to ${translated.matched}/${projects.length} project(s) (${translated.translationSlugs} slug(s) from ${translationSource}).`
    );

    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(outputProjects, null, 2)}\n`);
    console.log(`✅ [Sync] Successfully synced ${outputProjects.length} project(s) to src/data/airtable-projects.json\n`);

    // CV and intro text comes only from the Google Sheet. The Airtable `cv`
    // and `intro` tables were retired, so Airtable is never called for them.
    try {
      await writeCvOutputs({ sheet });
      if (sheet) {
        console.log(`✅ [Sync] Successfully synced CV and intro from Google Sheet\n`);
      } else {
        console.log(`ℹ️  [Sync] Kept CV and intro from the existing JSON files (Google Sheet unavailable)\n`);
      }
    } catch (writeError) {
      console.warn(`⚠️  [Sync] Could not update airtable-cv.json: ${writeError.message}`);
    }

    // About portrait attachment from the Airtable `about` table.
    await syncAboutPortrait();
  } catch (err) {
    console.error(`\n❌ [Sync] Error fetching from Airtable:`, err.message);
    if (isCI) {
      console.log(`::error title=Airtable API Failure::${err.message}`);
      throw err;
    }
    if (existsSync(outputPath)) {
      console.warn("ℹ️  [Sync] Keeping existing cached airtable-projects.json.\n");
    } else {
      await mkdir(path.dirname(outputPath), { recursive: true });
      await writeFile(outputPath, "[]\n");
    }
    await syncAboutPortrait();
  }
}

await syncAirtable();
