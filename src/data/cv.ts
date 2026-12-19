import cvData from "./airtable-cv.json";

export type CvEntry = {
  id: string;
  year: string;
  title: string;
  titleKo?: string;
  titleCn?: string;
  titleHk?: string;
  titleTw?: string;
  titleJp?: string;
  organization: string;
  organizationKo?: string;
  organizationCn?: string;
  organizationHk?: string;
  organizationTw?: string;
  organizationJp?: string;
  description: string;
  descriptionKo?: string;
  descriptionCn?: string;
  descriptionHk?: string;
  descriptionTw?: string;
  descriptionJp?: string;
  category?: string;
};

export type CvContent = {
  intro: string;
  introKo?: string;
  introCn?: string;
  introHk?: string;
  introTw?: string;
  introJp?: string;
  postscript?: string;
  postscriptKo?: string;
  postscriptCn?: string;
  postscriptHk?: string;
  postscriptTw?: string;
  postscriptJp?: string;
  /** "About" label from the sheet's `intro` tab (about row). */
  aboutTitle?: string;
  aboutTitleKo?: string;
  aboutTitleCn?: string;
  aboutTitleHk?: string;
  aboutTitleTw?: string;
  aboutTitleJp?: string;
  entries: CvEntry[];
};

const fallbackCv: CvContent = {
  intro: "Hannah Yoo is an artist and designer working across visual identity, digital experiences, illustration, and painting. Her practice moves between precise systems and intuitive image-making, with each project shaped by close observation and clear visual language.",
  introKo: "한나 유는 시각 아이덴티티, 디지털 경험, 일러스트레이션, 회화를 넘나들며 작업하는 아티스트이자 디자이너입니다. 정교한 시스템과 직관적인 이미지 표현을 오가며, 세심한 관찰과 명확한 시각 언어로 각 프로젝트를 만들어갑니다.",
  entries: [],
};

const getCvContent = (): CvContent => {
  if (!cvData || typeof cvData !== "object") return fallbackCv;
  const content = cvData as CvContent;
  return {
    ...fallbackCv,
    ...content,
    introKo: content.introKo || fallbackCv.introKo,
  };
};

let cv = getCvContent();

export const loadCv = async (): Promise<CvContent> => {
  cv = getCvContent();
  return cv;
};

export const getCv = (): CvContent => cv;
