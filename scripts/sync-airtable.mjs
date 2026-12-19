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
const cvViewId = process.env.AIRTABLE_CV_VIEW_ID || "Grid view";
const outputPath = path.join(rootDir, "src", "data", "airtable-projects.json");
const collectionsOutputPath = path.join(rootDir, "src", "data", "airtable-collections.json");
const cvTableName = process.env.AIRTABLE_CV_TABLE_NAME || "cv";
const cvOutputPath = path.join(rootDir, "src", "data", "airtable-cv.json");
const introTableName = process.env.AIRTABLE_INTRO_TABLE_NAME || "intro";
const sheetId =
  process.env.PORTFOLIO_SHEET_ID || "1rVz650MRdZYBrJ2hRc6OZKyToFWlKnPh-RhWhufHxus";
// Chinese / Japanese artwork text kept in the repo. English, Korean, photos and
// order come only from Airtable `collections`.
const projectTranslationsPath = path.join(rootDir, "src", "data", "project-translations-zh-ja.json");

const fieldAliases = {
  title: ["title", "name", "artwork", "artwork name", "project", "project name", "작품명", "제목"],
  titleKo: ["title ko", "title korean", "korean title", "제목 한국어", "한국어 제목"],
  titleZh: ["title zh", "title chinese", "chinese title", "제목 중국어"],
  titleJa: ["title ja", "title japanese", "japanese title", "제목 일본어"],
  subtitle: ["subtitle", "summary", "short description", "sub title", "부제", "한줄설명"],
  subtitleKo: ["subtitle ko", "subtitle korean", "korean subtitle", "부제 한국어"],
  year: ["year", "project term", "date", "created", "연도", "제작연도", "날짜"],
  description: ["description", "body", "details", "note", "설명", "작품설명"],
  descriptionKo: ["description ko", "description korean", "korean description", "설명 한국어"],
  descriptionZh: ["description zh", "description chinese", "chinese description", "설명 중국어"],
  descriptionJa: ["description ja", "description japanese", "japanese description", "설명 일본어"],
  topDescription: ["top description"],
  topDescriptionKo: ["top description ko", "top description korean"],
  middleDescription: ["middle description"],
  middleDescriptionKo: ["middle description ko", "middle description korean"],
  middleDescriptionZh: ["middle description zh", "middle description chinese"],
  middleDescriptionJa: ["middle description ja", "middle description japanese"],
  middleDescriptionAfterImage: ["middle description after image"],
  bottomDescription: ["bottom description"],
  bottomDescriptionKo: ["bottom description ko", "bottom description korean"],
  bottomDescriptionZh: ["bottom description zh", "bottom description chinese"],
  bottomDescriptionJa: ["bottom description ja", "bottom description japanese"],
  bottomDescriptionAfterImage: ["bottom description after image"],
  topDescriptionAfterImage: ["top description after image"],
  role: ["role", "services", "역할", "분야"],
  roleKo: ["role ko", "role korean", "korean role", "역할 한국어"],
  team: ["team", "client", "팀", "클라이언트"],
  teamKo: ["team ko", "team korean", "korean team", "client ko", "클라이언트 한국어"],
  teamZh: ["client zh", "team zh", "client chinese", "team chinese"],
  teamJa: ["client ja", "team ja", "client japanese", "team japanese"],
  personalWork: ["personal work", "personal work en", "personal work (en)", "personal work english", "personal work (english)", "개인 작업 영어"],
  personalWorkKo: ["personal work ko", "personal work (ko)", "personal work korean", "personal work (korean)", "개인 작업 한국어"],
  personalWorkZh: ["personal work zh", "personal work chinese", "개인 작업 중국어"],
  personalWorkJa: ["personal work ja", "personal work japanese", "개인 작업 일본어"],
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
  tagsZh: ["tags zh", "tags chinese", "chinese tags", "태그 중국어"],
  tagsJa: ["tags ja", "tags japanese", "japanese tags", "태그 일본어"],
  medium: ["medium", "mediums", "design disciplines", "매체"],
  mediumKo: ["medium ko", "medium korean", "korean medium", "매체 한국어"],
  mediumZh: ["medium zh", "medium chinese", "chinese medium", "매체 중국어"],
  mediumJa: ["medium ja", "medium japanese", "japanese medium", "매체 일본어"],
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

const cvFieldAliases = {
  intro: ["intro", "introduction", "about", "about me", "bio", "bibliography", "소개", "자기소개"],
  introKo: ["intro ko", "intro korean", "korean intro", "intro kr", "소개 한국어", "한국어 소개"],
  postscript: ["postscript", "post script", "ps", "closing", "맺음말", "추가 소개"],
  postscriptKo: ["postscript ko", "postscript korean", "korean postscript", "postscript kr", "추가 소개 한국어", "맺음말 한국어"],
  year: ["project term", "year", "years", "period", "term", "date", "dates", "timeline", "연도", "기간", "날짜", "연월", "재직 기간", "활동 기간"],
  title: [
    "project name",
    "project",
    "project title",
    "title",
    "title en",
    "title english",
    "english title",
    "role",
    "position",
    "degree",
    "program",
    "programme",
    "activity",
    "name",
    "제목",
    "영문 제목",
    "직함",
    "직무",
    "학위",
    "과정",
    "프로그램",
    "활동",
    "활동명",
    "이름",
  ],
  titleKo: ["title ko", "project ko", "project korean", "project kr", "project name ko", "project name korean", "project name kr", "title korean", "korean title", "title kr", "직함 한국어", "활동 한국어", "제목 한국어", "한국어 제목"],
  organization: [
    "organization",
    "organisation",
    "organization name",
    "organization en",
    "organization english",
    "company",
    "school",
    "university",
    "institution",
    "client",
    "employer",
    "기관",
    "기관명",
    "회사",
    "회사명",
    "학교",
    "학교명",
    "소속",
    "소속 기관",
  ],
  organizationKo: ["organization ko", "organization korean", "korean organization", "organization kr", "기관 한국어", "소속 한국어", "한국어 기관"],
  description: [
    "description",
    "description en",
    "description english",
    "english description",
    "details",
    "detail",
    "note",
    "notes",
    "body",
    "summary",
    "설명",
    "상세",
    "내용",
    "설명문",
  ],
  descriptionKo: ["description ko", "description korean", "korean description", "description kr", "설명 한국어", "한국어 설명", "상세 한국어"],
  category: ["category", "categories", "section", "type", "kind", "group", "division", "분류", "카테고리", "구분", "섹션", "종류"],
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

const normalizeCvRecords = (records) => {
  let intro = "";
  let introKo = "";
  let postscript = "";
  let postscriptKo = "";
  const entries = [];

  records.forEach(({ id, fields }, index) => {
    const safeFields = fields || {};
    const recordIntro = asText(findField(safeFields, cvFieldAliases.intro));
    if (recordIntro && !intro) intro = recordIntro;
    const recordIntroKo = asText(findField(safeFields, cvFieldAliases.introKo));
    if (recordIntroKo && !introKo) introKo = recordIntroKo;
    const recordPostscript = asText(findField(safeFields, cvFieldAliases.postscript));
    if (recordPostscript && !postscript) postscript = recordPostscript;
    const recordPostscriptKo = asText(findField(safeFields, cvFieldAliases.postscriptKo));
    if (recordPostscriptKo && !postscriptKo) postscriptKo = recordPostscriptKo;

    const title = asText(findField(safeFields, cvFieldAliases.title));
    const titleKo = asText(findField(safeFields, cvFieldAliases.titleKo));
    const organization = asText(findField(safeFields, cvFieldAliases.organization));
    const organizationKo = asText(findField(safeFields, cvFieldAliases.organizationKo));
    const year = asText(findField(safeFields, cvFieldAliases.year));
    const description = asText(findField(safeFields, cvFieldAliases.description));
    const descriptionKo = asText(findField(safeFields, cvFieldAliases.descriptionKo));
    const category = asText(findField(safeFields, cvFieldAliases.category)).trim();
    if (title || titleKo || organization || organizationKo || year || description || descriptionKo) {
      entries.push({
        id: String(id || `cv-${index + 1}`),
        year,
        title,
        titleKo,
        organization,
        organizationKo,
        description,
        descriptionKo,
        category,
      });
    }
  });

  return {
    intro,
    introKo,
    postscript,
    postscriptKo,
    entries,
  };
};

const collectionFields = [
  { category: "design", field: "description", aliases: ["design description"] },
  { category: "design", field: "descriptionKo", aliases: ["design description ko"] },
  { category: "fine-arts", field: "description", aliases: ["fine arts description"] },
  { category: "fine-arts", field: "descriptionKo", aliases: ["fine arts description ko"] },
  { category: "photography-video", field: "description", aliases: ["photography video description"] },
  { category: "photography-video", field: "descriptionKo", aliases: ["photography video description ko"] },
];

const normalizeIntroRecords = (records, fallbackCollections) => {
  let intro = "";
  let introKo = "";
  let postscript = "";
  let postscriptKo = "";
  const collections = structuredClone(fallbackCollections);
  let hasCollectionFields = false;

  for (const { fields = {} } of records) {
    intro ||= asText(findField(fields, cvFieldAliases.intro));
    introKo ||= asText(findField(fields, cvFieldAliases.introKo));
    postscript ||= asText(findField(fields, cvFieldAliases.postscript));
    postscriptKo ||= asText(findField(fields, cvFieldAliases.postscriptKo));
    for (const config of collectionFields) {
      const matchingField = Object.keys(fields).find((name) =>
        config.aliases.includes(normalizeKey(name))
      );
      if (!matchingField) continue;
      hasCollectionFields = true;
      collections.find((item) => item.category === config.category)[config.field] =
        asText(fields[matchingField]);
    }
  }

  return { intro, introKo, postscript, postscriptKo, collections: hasCollectionFields ? collections : fallbackCollections };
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
    titleZh: asText(findField(fields, fieldAliases.titleZh)),
    titleJa: asText(findField(fields, fieldAliases.titleJa)),
    subtitle: asText(findField(fields, fieldAliases.subtitle)),
    subtitleKo: asText(findField(fields, fieldAliases.subtitleKo)),
    year: asText(findField(fields, fieldAliases.year)),
    description: asText(findField(fields, fieldAliases.description)),
    descriptionKo: asText(findField(fields, fieldAliases.descriptionKo)),
    descriptionZh: asText(findField(fields, fieldAliases.descriptionZh)),
    descriptionJa: asText(findField(fields, fieldAliases.descriptionJa)),
    topDescription: asText(findField(fields, fieldAliases.topDescription)),
    topDescriptionKo: asText(findField(fields, fieldAliases.topDescriptionKo)),
    middleDescription: asText(findField(fields, fieldAliases.middleDescription)),
    middleDescriptionKo: asText(findField(fields, fieldAliases.middleDescriptionKo)),
    middleDescriptionZh: asText(findField(fields, fieldAliases.middleDescriptionZh)),
    middleDescriptionJa: asText(findField(fields, fieldAliases.middleDescriptionJa)),
    middleDescriptionAfterImage: asImagePosition(findField(fields, fieldAliases.middleDescriptionAfterImage)),
    bottomDescription: asText(findField(fields, fieldAliases.bottomDescription)),
    bottomDescriptionKo: asText(findField(fields, fieldAliases.bottomDescriptionKo)),
    bottomDescriptionZh: asText(findField(fields, fieldAliases.bottomDescriptionZh)),
    bottomDescriptionJa: asText(findField(fields, fieldAliases.bottomDescriptionJa)),
    bottomDescriptionAfterImage: asImagePosition(findField(fields, fieldAliases.bottomDescriptionAfterImage)),
    topDescriptionAfterImage: asImagePosition(findField(fields, fieldAliases.topDescriptionAfterImage)),
    role: asText(findField(fields, fieldAliases.role)),
    roleKo: asText(findField(fields, fieldAliases.roleKo)),
    team: asText(findField(fields, fieldAliases.team)),
    teamKo: asText(findField(fields, fieldAliases.teamKo)),
    teamZh: asText(findField(fields, fieldAliases.teamZh)),
    teamJa: asText(findField(fields, fieldAliases.teamJa)),
    personalWork: asText(findField(fields, fieldAliases.personalWork)),
    personalWorkKo: asText(findField(fields, fieldAliases.personalWorkKo)),
    personalWorkZh: asText(findField(fields, fieldAliases.personalWorkZh)),
    personalWorkJa: asText(findField(fields, fieldAliases.personalWorkJa)),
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
    tagsZh: asText(findField(fields, fieldAliases.tagsZh))
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    tagsJa: asText(findField(fields, fieldAliases.tagsJa))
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
    mediumZh: asText(findField(fields, fieldAliases.mediumZh))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    mediumJa: asText(findField(fields, fieldAliases.mediumJa))
      .split(",")
      .map((medium) => medium.trim())
      .filter(Boolean),
    gridWidth: 6,
    featured: asBoolean(findField(fields, fieldAliases.featured)),
    category,
  };
};

// ---------------------------------------------------------------------------
// Google Sheet database (text content: `cv`, `intro` tabs)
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
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tabName)}`;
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
  const [cvRows, introRows] = await Promise.all([
    fetchGoogleSheet("cv"),
    fetchGoogleSheet("intro"),
  ]);
  return { cvRows, introRows };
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
  const titleZh = rowText(row, "project zh", "title zh");
  const titleJa = rowText(row, "project ja", "title ja");
  const organization = rowText(row, "organization");
  const organizationKo = rowText(row, "organization ko");
  const organizationZh = rowText(row, "organization zh");
  const organizationJa = rowText(row, "organization ja");
  const description = rowText(row, "description", "description en");
  const descriptionKo = rowText(row, "description ko");
  const descriptionZh = rowText(row, "description zh");
  const descriptionJa = rowText(row, "description ja");
  const year = rowText(row, "project term", "year", "period", "date", "dates", "timeline");
  const category = rowText(row, "category");

  if (
    !(title || titleKo || titleZh || titleJa || organization || organizationKo || year || description || descriptionKo)
  ) {
    return null;
  }

  return {
    id: `cv-sheet-${index + 1}`,
    year,
    title,
    titleKo,
    titleZh,
    titleJa,
    organization,
    organizationKo,
    organizationZh,
    organizationJa,
    description,
    descriptionKo,
    descriptionZh,
    descriptionJa,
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
      ["introZh", "description zh", "intro zh"],
      ["introJa", "description ja", "intro ja"],
      ["postscript", "postscript"],
      ["postscriptKo", "postscript ko"],
      ["postscriptZh", "postscript zh"],
      ["postscriptJa", "postscript ja"],
    ];
    for (const [field, ...aliases] of fields) {
      const value = rowText(about, ...aliases);
      if (value) nextIntro[field] = value;
    }
    // The about row's title is the "About" menu label in Chinese / Japanese.
    for (const [field, column] of [
      ["aboutTitle", "title"],
      ["aboutTitleKo", "title ko"],
      ["aboutTitleZh", "title zh"],
      ["aboutTitleJa", "title ja"],
    ]) {
      const value = rowText(about, column);
      if (value) nextIntro[field] = value;
    }
  }

  const nextCollections = (Array.isArray(collections) ? collections : []).map((collection) => {
    const row = rowsByKey.get(String(collection.category || "").toLowerCase());
    if (!row) return collection;
    const next = { ...collection };
    for (const field of ["title", "titleKo", "titleZh", "titleJa", "description", "descriptionKo", "descriptionZh", "descriptionJa"]) {
      const value = rowText(row, field.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`));
      if (value) next[field] = value;
    }
    return next;
  });

  return { introContent: nextIntro, collections: nextCollections, matched: rowsByKey.size > 0 };
};

// Chinese / Japanese artwork translations kept in the repo
// (`src/data/project-translations-zh-ja.json`, slug -> fields). The Google Sheet
// `projects` tab is retired: English, Korean, photos and order come only from
// Airtable `collections`, and these zh / ja values fill in only when the
// Airtable record has no zh / ja value of its own (Airtable wins).
// In the file `clientZh` / `clientJa` are the client columns of the old sheet;
// they map to the site's `teamZh` / `teamJa` fields.
const projectTranslationFields = [
  { key: "titleZh", field: "titleZh" },
  { key: "titleJa", field: "titleJa" },
  { key: "clientZh", field: "teamZh" },
  { key: "clientJa", field: "teamJa" },
  { key: "mediumZh", field: "mediumZh", list: true },
  { key: "mediumJa", field: "mediumJa", list: true },
  { key: "tagsZh", field: "tagsZh", list: true },
  { key: "tagsJa", field: "tagsJa", list: true },
  { key: "descriptionZh", field: "descriptionZh" },
  { key: "descriptionJa", field: "descriptionJa" },
  { key: "middleDescriptionZh", field: "middleDescriptionZh" },
  { key: "middleDescriptionJa", field: "middleDescriptionJa" },
  { key: "bottomDescriptionZh", field: "bottomDescriptionZh" },
  { key: "bottomDescriptionJa", field: "bottomDescriptionJa" },
  { key: "personalWorkZh", field: "personalWorkZh" },
  { key: "personalWorkJa", field: "personalWorkJa" },
];

const readProjectTranslations = async () => {
  try {
    const existing = JSON.parse(await readFile(projectTranslationsPath, "utf8"));
    return existing && typeof existing === "object" && !Array.isArray(existing) ? existing : {};
  } catch {
    return {};
  }
};

const isMissingTranslation = (value) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

const applyProjectTranslations = (projects, translations) => {
  let matched = 0;
  const merged = projects.map((project) => {
    const translation = translations?.[project.slug];
    if (!translation || typeof translation !== "object") return project;
    matched += 1;
    const next = { ...project };
    for (const { key, field, list } of projectTranslationFields) {
      // A zh / ja value coming from Airtable always wins over the local file.
      if (!isMissingTranslation(next[field])) continue;
      const value = list ? splitSheetList(translation[key]) : asText(translation[key]).trim();
      if (isMissingTranslation(value)) continue;
      next[field] = value;
    }
    return next;
  });
  return { projects: merged, matched, translationSlugs: Object.keys(translations || {}).length };
};

const readExistingCv = async () => {
  try {
    const existing = JSON.parse(await readFile(cvOutputPath, "utf8"));
    return existing && typeof existing === "object" ? existing : {};
  } catch {
    return {};
  }
};

const readExistingCollections = async () => {
  try {
    const existing = JSON.parse(await readFile(collectionsOutputPath, "utf8"));
    return Array.isArray(existing) ? existing : [];
  } catch {
    return [];
  }
};

// Writes airtable-cv.json and airtable-collections.json. The Google Sheet is the
// top-priority database for text; `cvContent` / `introContent` / `collections`
// are the fallbacks from Airtable (or from the files already in the repo).
const writeCvOutputs = async ({ cvContent, introContent, collections, sheet }) => {
  const baseCv = cvContent ?? (await readExistingCv());
  const baseIntro = introContent ?? {};
  let cvNext = {
    intro: baseIntro.intro || baseCv.intro || "",
    introKo: baseIntro.introKo || baseCv.introKo || "",
    introZh: baseIntro.introZh || baseCv.introZh || "",
    introJa: baseIntro.introJa || baseCv.introJa || "",
    postscript: baseIntro.postscript || baseCv.postscript || "",
    postscriptKo: baseIntro.postscriptKo || baseCv.postscriptKo || "",
    postscriptZh: baseIntro.postscriptZh || baseCv.postscriptZh || "",
    postscriptJa: baseIntro.postscriptJa || baseCv.postscriptJa || "",
    entries: Array.isArray(baseCv.entries) ? baseCv.entries : [],
  };
  let collectionsNext = collections ?? (await readExistingCollections());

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

  // 1. Google Sheet: text database for `cv` and `intro` only.
  let sheet = null;
  try {
    sheet = await loadGoogleSheets();
    console.log(`✓ [Sync] Google Sheet loaded (cv: ${sheet.cvRows.length}, intro: ${sheet.introRows.length})`);
  } catch (sheetError) {
    console.warn(`⚠️  [Sync] Could not read Google Sheet ${sheetId}: ${sheetError.message}`);
    console.warn("ℹ️  [Sync] Falling back to Airtable text and the existing JSON files.");
  }

  // 2. zh / ja artwork translations stored in the repo (no Sheet `projects` tab).
  const translations = await readProjectTranslations();
  console.log(`✓ [Sync] Project zh/ja translations loaded (${Object.keys(translations).length} slug(s)).`);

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

    if (existsSync(outputPath)) {
      try {
        const existing = JSON.parse(await readFile(outputPath, "utf8"));
        if (Array.isArray(existing) && existing.length > 0) {
          const merged = applyProjectTranslations(existing, translations);
          if (merged.matched > 0) {
            await writeFile(outputPath, `${JSON.stringify(merged.projects, null, 2)}\n`);
            console.log(
              `✅ [Sync] Preserved ${existing.length} existing project(s) in airtable-projects.json and applied zh/ja translations to ${merged.matched} project(s).`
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
      `✓ [Sync] Applied zh/ja translations to ${translated.matched}/${projects.length} project(s) (${translated.translationSlugs} slug(s) in project-translations-zh-ja.json).`
    );

    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${JSON.stringify(outputProjects, null, 2)}\n`);
    console.log(`✅ [Sync] Successfully synced ${outputProjects.length} project(s) to src/data/airtable-projects.json\n`);

    try {
      const cvUrl = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(cvTableName)}`;
      const cvRecords = [];
      let cvOffset;

      do {
        const cvRequestUrl = new URL(cvUrl);
        cvRequestUrl.searchParams.set("view", cvViewId);
        if (cvOffset) cvRequestUrl.searchParams.set("offset", cvOffset);
        const cvResponse = await fetch(cvRequestUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!cvResponse.ok) {
          throw new Error(`Airtable CV API error (HTTP ${cvResponse.status} ${cvResponse.statusText})`);
        }
        const cvPayload = await cvResponse.json();
        cvRecords.push(...(cvPayload.records || []));
        cvOffset = cvPayload.offset;
      } while (cvOffset);

      const cvContent = normalizeCvRecords(cvRecords);
      let introContent = { intro: "", introKo: "", postscript: "", postscriptKo: "" };
      let collectionsContent;

      try {
        const introUrl = `https://api.airtable.com/v0/${baseId}/${encodeURIComponent(introTableName)}`;
        const introRecords = [];
        let introOffset;

        do {
          const introRequestUrl = new URL(introUrl);
          if (introOffset) introRequestUrl.searchParams.set("offset", introOffset);
          const introResponse = await fetch(introRequestUrl, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!introResponse.ok) {
            throw new Error(`Airtable intro API error (HTTP ${introResponse.status} ${introResponse.statusText})`);
          }
          const introPayload = await introResponse.json();
          introRecords.push(...(introPayload.records || []));
          introOffset = introPayload.offset;
        } while (introOffset);

        const fallbackCollections = await readExistingCollections();
        const normalizedIntro = normalizeIntroRecords(introRecords, fallbackCollections);
        introContent = normalizedIntro;
        collectionsContent = normalizedIntro.collections;
        console.log(`✅ [Sync] Synced intro from ${introTableName}`);
      } catch (introError) {
        console.warn(`⚠️  [Sync] Could not sync intro table ${introTableName}: ${introError.message}`);
        console.warn(`ℹ️  [Sync] Keeping legacy intro fields from ${cvTableName}.`);
      }

      await writeCvOutputs({
        cvContent,
        introContent,
        collections: collectionsContent,
        sheet,
      });
      console.log(`✅ [Sync] Successfully synced CV from ${sheet ? "Google Sheet + " : ""}${cvTableName}\n`);
    } catch (cvError) {
      console.warn(`⚠️  [Sync] Could not sync CV table ${cvTableName}: ${cvError.message}`);
      console.warn("ℹ️  [Sync] Falling back to the Google Sheet and the existing airtable-cv.json.\n");
      try {
        await writeCvOutputs({ sheet });
      } catch (writeError) {
        console.warn(`⚠️  [Sync] Could not update airtable-cv.json: ${writeError.message}`);
      }
    }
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
  }
}

await syncAirtable();
