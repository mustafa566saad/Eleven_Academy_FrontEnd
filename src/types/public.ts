/**
 * Public catalog & CMS DTOs matching OpenAPI 3.0.4 Swagger schemas
 */

export type SiteSettingsMap = Record<string, string>;

export interface CourseDto {
  id: string;
  slug: string | null;
  title: string | null;
  shortDescription: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  displayOrder: number;
}

export interface CourseInstructorPublicDto {
  instructorId: string;
  name: string | null;
  photoUrl: string | null;
  displayOrder: number;
  isPrimary: boolean;
}

export interface CourseDetailDto {
  id: string;
  slug: string | null;
  title: string | null;
  description: string | null;
  shortDescription: string | null;
  whatYouLearn: string | null;
  thumbnailUrl: string | null;
  displayOrder: number;
  instructors: CourseInstructorPublicDto[] | null;
}

export interface InstructorDto {
  id: string;
  name: string | null;
  bio: string | null;
  specialization: string | null;
  photoUrl: string | null;
  displayOrder: number;
}

export interface GalleryDto {
  id: string;
  fileKey: string | null;
  url: string | null;
  displayOrder: number;
  createdAt: string;
}

export interface TestimonialDto {
  id: string;
  authorName: string | null;
  authorTitle: string | null;
  content: string | null;
  photoStorageKey: string | null;
  photoUrl: string | null;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
}

export interface FaqItemDto {
  id: string;
  question: string | null;
  answer: string | null;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
}
