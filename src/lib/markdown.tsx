import { marked } from 'marked';
import { useMemo } from 'react';

marked.setOptions({ gfm: true, breaks: false });

// Content is authored in this repo (not user input), so rendering HTML is safe.
// External links open in a new tab.
const renderer = new marked.Renderer();
renderer.link = ({ href, text }) => {
  const external = /^https?:/.test(href);
  return `<a href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text}</a>`;
};

export function Markdown({ text, inline = false }: { text: string; inline?: boolean }) {
  const html = useMemo(
    () => (inline ? (marked.parseInline(text, { renderer }) as string) : (marked.parse(text, { renderer }) as string)),
    [text, inline],
  );
  return inline ? <span className="md" dangerouslySetInnerHTML={{ __html: html }} /> : <div className="md" dangerouslySetInnerHTML={{ __html: html }} />;
}
