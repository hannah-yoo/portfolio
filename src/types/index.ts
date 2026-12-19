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
  titleZh?: string;
  titleJa?: string;
  description: string;
  descriptionKo?: string;
  descriptionZh?: string;
  descriptionJa?: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  titleKo?: string;
  titleZh?: string;
  titleJa?: string;
  subtitle?: string;
  subtitleKo?: string;
  year: string;
  description: string;
  descriptionKo?: string;
  descriptionZh?: string;
  descriptionJa?: string;
  topDescription?: string;
  topDescriptionKo?: string;
  topDescriptionAfterImage?: number;
  middleDescription?: string;
  middleDescriptionKo?: string;
  middleDescriptionZh?: string;
  middleDescriptionJa?: string;
  middleDescriptionAfterImage?: number;
  bottomDescription?: string;
  bottomDescriptionKo?: string;
  bottomDescriptionZh?: string;
  bottomDescriptionJa?: string;
  bottomDescriptionAfterImage?: number;
  role: string;
  roleKo?: string;
  team: string;
  teamKo?: string;
  teamZh?: string;
  teamJa?: string;
  personalWork?: string;
  personalWorkKo?: string;
  personalWorkZh?: string;
  personalWorkJa?: string;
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
  tagsZh?: string[];
  tagsJa?: string[];
  medium?: string[];
  mediumKo?: string[];
  mediumZh?: string[];
  mediumJa?: string[];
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
