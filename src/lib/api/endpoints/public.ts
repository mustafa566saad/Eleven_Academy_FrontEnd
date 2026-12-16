import { cache } from "react";
import { apiClient } from "@/lib/api/client";
import type { AppLocale } from "@/i18n/routing";
import type { PagedResult } from "@/types/api";
import type {
  CourseDetailDto,
  CourseDto,
  FaqItemDto,
  GalleryDto,
  InstructorDto,
  SiteSettingsMap,
  TestimonialDto,
} from "@/types/public";

const REVALIDATE_SHORT = 60;

export async function getSiteSettings(
  locale: AppLocale
): Promise<SiteSettingsMap> {
  try {
    return await apiClient.get<SiteSettingsMap>("/site-settings", {
      locale,
      skipAuth: true,
      next: { revalidate: REVALIDATE_SHORT },
    });
  } catch {
    return {};
  }
}

export async function getGallery(): Promise<GalleryDto[]> {
  try {
    return await apiClient.get<GalleryDto[]>("/gallery", {
      skipAuth: true,
      next: { revalidate: REVALIDATE_SHORT },
    });
  } catch {
    return [];
  }
}

export async function getTestimonials(
  locale: AppLocale
): Promise<TestimonialDto[]> {
  try {
    return await apiClient.get<TestimonialDto[]>("/testimonials", {
      locale,
      skipAuth: true,
      next: { revalidate: REVALIDATE_SHORT },
    });
  } catch {
    return [];
  }
}

export async function getFaqItems(locale: AppLocale): Promise<FaqItemDto[]> {
  try {
    return await apiClient.get<FaqItemDto[]>("/faq", {
      locale,
      skipAuth: true,
      next: { revalidate: REVALIDATE_SHORT },
    });
  } catch {
    return [];
  }
}

export interface PublicCoursesQuery {
  q?: string;
  instructorId?: string;
  slug?: string;
  page?: number;
  pageSize?: number;
}

export async function getPublicCourses(
  locale: AppLocale,
  query: PublicCoursesQuery = {}
): Promise<PagedResult<CourseDto>> {
  try {
    return await apiClient.get<PagedResult<CourseDto>>("/courses", {
      locale,
      skipAuth: true,
      params: {
        q: query.q,
        instructorId: query.instructorId,
        slug: query.slug,
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 12,
      },
      next: { revalidate: REVALIDATE_SHORT },
    });
  } catch {
    return {
      items: [],
      page: query.page ?? 1,
      pageSize: query.pageSize ?? 12,
      totalCount: 0,
      totalPages: 0,
      hasPreviousPage: false,
      hasNextPage: false,
    };
  }
}

export async function getPublicCourseById(
  locale: AppLocale,
  id: string
): Promise<CourseDetailDto | null> {
  try {
    return await apiClient.get<CourseDetailDto>(`/courses/${id}`, {
      locale,
      skipAuth: true,
      next: { revalidate: REVALIDATE_SHORT },
    });
  } catch {
    return null;
  }
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resolves a public course either by UUID directly or by slug lookup via /courses?slug=...
 * Wrapped in React.cache() so generateMetadata and CourseDetailPage share one lookup per render.
 */
export const getPublicCourseBySlugOrId = cache(async function getPublicCourseBySlugOrId(
  locale: AppLocale,
  slugOrId: string
): Promise<CourseDetailDto | null> {
  if (UUID_REGEX.test(slugOrId)) {
    return getPublicCourseById(locale, slugOrId);
  }

  const list = await getPublicCourses(locale, {
    slug: slugOrId,
    page: 1,
    pageSize: 1,
  });
  const matched = list?.items?.[0];
  if (!matched) return null;

  return getPublicCourseById(locale, matched.id);
});

export async function getPublicInstructors(
  locale: AppLocale,
  page = 1,
  pageSize = 20
): Promise<PagedResult<InstructorDto>> {
  try {
    return await apiClient.get<PagedResult<InstructorDto>>("/instructors", {
      locale,
      skipAuth: true,
      params: { page, pageSize },
      next: { revalidate: REVALIDATE_SHORT },
    });
  } catch {
    return {
      items: [],
      page,
      pageSize,
      totalCount: 0,
      totalPages: 0,
      hasPreviousPage: false,
      hasNextPage: false,
    };
  }
}

export async function getInstructorOptions(locale: AppLocale) {
  const first = await getPublicInstructors(locale, 1, 50);
  const options = new Map<string, string>();
  // Limit concurrent requests as the directory grows.
  const addPage = ({ items }: PagedResult<InstructorDto>) => {
    for (const { id, name } of items) {
      if (name?.trim()) options.set(id, name.trim());
    }
  };
  addPage(first);
  for (let page = 2; page <= first.totalPages; page += 4) {
    const count = Math.min(4, first.totalPages - page + 1);
    const batch = await Promise.all(Array.from({ length: count }, (_, i) =>
      getPublicInstructors(locale, page + i, 50)
    ));
    batch.forEach(addPage);
  }
  return options;
}
