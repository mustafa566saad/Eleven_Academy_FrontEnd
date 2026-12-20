import type { ReactNode } from "react";

export function accent(text: ReactNode) {
  return <span className="text-eleven-amber">{text}</span>;
}

// Keep plain titles available for metadata, navigation and accessible labels.
export function AccentText({ text, phrase }: { text: string; phrase: string }) {
  const start = text.indexOf(phrase);
  if (!phrase || start < 0) return text;

  return (
    <>
      {text.slice(0, start)}
      <span className="inline-block text-eleven-amber">{phrase}</span>
      {text.slice(start + phrase.length)}
    </>
  );
}
