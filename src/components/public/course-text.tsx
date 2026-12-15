// Keep Latin names, leading dots and versions together within Arabic copy.
export function CourseText({ text }: { text: string | null }) {
  if (!text || !/\p{Script=Arabic}/u.test(text)) return text;
  const parts = text.split(/(\.?[A-Za-z][\w+#-]*(?:[ .][\w+#-]+)*)/);
  return parts.map((part, index) =>
    index % 2 ? <bdi key={index} dir="ltr">{part}</bdi> : part
  );
}
