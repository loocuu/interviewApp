import { Fragment } from 'react';

interface RichTextProps {
  text: string;
}

/**
 * Safely renders inline backtick code segments (`foo`) as <code> tags
 * without using dangerouslySetInnerHTML.
 */
export function RichText({ text }: RichTextProps) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code key={idx} className="inline-code">
              {part.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}
