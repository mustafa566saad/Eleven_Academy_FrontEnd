export interface CourseTranslationDto {
  languageCode: string;
  title: string;
  description?: string | null;
  shortDescription?: string | null;
  whatYouLearn?: string | null;
}

export interface InstructorTranslationDto {
  languageCode: string;
  name: string;
  bio?: string | null;
  specialization?: string | null;
}
