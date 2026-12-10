import { useMemo } from 'react';
import { renderMarkdown } from '../lib/markdown';

interface MarkdownProps {
  source: string;
  className?: string;
}

export function Markdown({ source, className = '' }: MarkdownProps) {
  const html = useMemo(() => renderMarkdown(source), [source]);
  return (
    <div
      className={`course-prose ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
