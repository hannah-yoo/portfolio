/**
 * Type definitions for the Creative Portfolio Platform
 * Based on SPECIFICATION.md data models
 */

export interface Designer {
  name: string;
  bio: string;
  email: string;
  photo: string;
  services: string[];
  socialLinks: {
    instagram?: string;
    threads?: string;
    linkedin?: string;
    github?: string;
    email: string;
  };
}

export interface ProjectImage {
  id: string;
  url: string;
  alt: string;
  thumbnailUrl?: string;
  isAnimatedGif?: boolean;
  width: "full" | "half";
  aspectRatio?: number;
  groupId?: string;
  layout?: "single" | "mosaic-lead" | "mosaic-tile";
  caption?: string;
}

export type ProjectCategory = "fine-arts" | "design" | "photography-video";

export interface CollectionContent {
  category: ProjectCategory;
  title: string;
  titleKo?: string;
  titleCn?: string;
  titleHk?: string;
  titleTw?: string;
  titleJp?: string;
  description: string;
  descriptionKo?: string;
  descriptionCn?: string;
  descriptionHk?: string;
  descriptionTw?: string;
  descriptionJp?: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  titleKo?: string;
  titleCn?: string;
  titleHk?: string;
  titleTw?: string;
  titleJp?: string;
  subtitle?: string;
  subtitleKo?: string;
  year: string;
  description: string;
  descriptionKo?: string;
  descriptionCn?: string;
  descriptionHk?: string;
  descriptionTw?: string;
  descriptionJp?: string;
  topDescription?: string;
  topDescriptionKo?: string;
  topDescriptionAfterImage?: number;
  middleDescription?: string;
  middleDescriptionKo?: string;
  middleDescriptionCn?: string;
  middleDescriptionHk?: string;
  middleDescriptionTw?: string;
  middleDescriptionJp?: string;
  middleDescriptionAfterImage?: number;
  bottomDescription?: string;
  bottomDescriptionKo?: string;
  bottomDescriptionCn?: string;
  bottomDescriptionHk?: string;
  bottomDescriptionTw?: string;
  bottomDescriptionJp?: string;
  bottomDescriptionAfterImage?: number;
  role: string;
  roleKo?: string;
  team: string;
  teamKo?: string;
  teamCn?: string;
  teamHk?: string;
  teamTw?: string;
  teamJp?: string;
  personalWork?: string;
  personalWorkKo?: string;
  personalWorkCn?: string;
  personalWorkHk?: string;
  personalWorkTw?: string;
  personalWorkJp?: string;
  relatedWork?: string;
  timeline: string;
  timelineKo?: string;
  heroImage: string;
  heroThumbnail?: string;
  externalUrl?: string;
  images: ProjectImage[];
  gridWidth: 3 | 6 | 12;
  featured: boolean;
  /** Which work section this project belongs to */
  category: ProjectCategory;
  tags?: string[];
  tagsKo?: string[];
  tagsCn?: string[];
  tagsHk?: string[];
  tagsTw?: string[];
  tagsJp?: string[];
  medium?: string[];
  mediumKo?: string[];
  mediumCn?: string[];
  mediumHk?: string[];
  mediumTw?: string[];
  mediumJp?: string[];
}

export interface Testimonial {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
}

export interface ContactFormData {
  fullName: string;
  email: string;
  message: string;
}
