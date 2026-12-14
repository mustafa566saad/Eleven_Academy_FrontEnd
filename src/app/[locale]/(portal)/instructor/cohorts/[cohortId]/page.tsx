import { redirect } from "next/navigation";

export default async function InstructorCohortIndexPage({
  params,
}: {
  params: Promise<{ locale: string; cohortId: string }>;
}) {
  const { locale, cohortId } = await params;
  redirect(`/${locale}/instructor/cohorts/${cohortId}/materials`);
}
