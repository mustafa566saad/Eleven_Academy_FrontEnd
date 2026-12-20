"use client";

import { UserRound } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { RemoteImage } from "@/components/shared/remote-image";
import { buildFileUrl } from "@/lib/api/client";
import type { InstructorDto } from "@/types/public";

interface InstructorCardProps {
  instructor: InstructorDto;
}

export function InstructorCard({ instructor }: InstructorCardProps) {
  const photo = buildFileUrl(instructor.photoUrl);
  const name = instructor.name?.trim() || "Eleven Academy Mentor";

  const fallbackAvatar = (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-eleven-obsidian via-[#132226] to-eleven-teal/40 text-eleven-mint/75">
      <UserRound className="h-12 w-12" aria-hidden="true" />
    </div>
  );

  return (
    <Link
      href={`/courses?instructorId=${instructor.id}`}
      className="group flex flex-col items-center text-center focus-visible:outline-none"
    >
      <div className="relative h-36 w-36 overflow-hidden rounded-full border-2 border-eleven-teal/80 bg-[#11181d] shadow-[0_0_28px_rgba(0,254,162,0.08)] transition-all duration-300 group-hover:scale-[1.03] group-hover:border-eleven-mint group-hover:shadow-[0_0_32px_rgba(0,254,162,0.22)] group-focus-visible:ring-2 group-focus-visible:ring-eleven-mint group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-[#0d1317] sm:h-40 sm:w-40">
        {photo ? (
          <RemoteImage
            src={photo}
            alt={name}
            fill
            sizes="(max-width: 640px) 144px, 160px"
            className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
            fallback={fallbackAvatar}
          />
        ) : (
          fallbackAvatar
        )}
      </div>

      <h3 className="mt-4 text-lg font-bold text-white transition-colors duration-200 group-hover:text-eleven-amber">
        {name}
      </h3>

      {instructor.specialization && (
        <p className="mt-1 max-w-[220px] text-sm font-medium leading-snug text-eleven-mint/85">
          {instructor.specialization}
        </p>
      )}
    </Link>
  );
}
