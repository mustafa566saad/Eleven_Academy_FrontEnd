import Image from "next/image";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buildFileUrl } from "@/lib/api/client";
import { isRtlLocale } from "@/i18n/routing";
import type { CourseDto } from "@/types/public";

interface CourseCardProps {
  course: CourseDto;
  locale: string;
  ctaLabel: string;
}

export function CourseCard({ course, locale, ctaLabel }: CourseCardProps) {
  const rtl = isRtlLocale(locale);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;
  const thumbnail = buildFileUrl(course.thumbnailUrl);
  const href = `/courses/${course.slug || course.id}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-eleven-teal/70 bg-[#11181d] transition-colors duration-200 hover:border-eleven-mint/70">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-eleven-obsidian">
        {thumbnail ? (
          <Image
            src={thumbnail}
            alt={course.title ?? "Eleven Academy Course"}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-eleven-obsidian via-[#132226] to-eleven-teal/40">
            <BookOpen
              className="h-10 w-10 text-eleven-mint/60"
              aria-hidden="true"
            />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5 text-start">
        <h3 className="text-lg font-bold leading-snug text-white">
          <Link
            href={href}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint rounded"
          >
            {course.title || "Untitled Course"}
          </Link>
        </h3>

        {(course.shortDescription || course.description) && (
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-eleven-silver">
            {course.shortDescription || course.description}
          </p>
        )}

        <div className="mt-5 pt-4 border-t border-eleven-teal/40">
          <Link
            href={href}
            className="inline-flex items-center gap-2 text-sm font-semibold text-eleven-mint transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-eleven-mint rounded"
          >
            <span>{ctaLabel}</span>
            <ArrowIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
