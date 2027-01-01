import React from 'react';
import ReactMarkdown, { type Components, type Options } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkCjkFriendly from 'remark-cjk-friendly';
import remarkGfm from 'remark-gfm';

const plugins: Options['remarkPlugins'] = [
  // One ~ stays a character: "1~2시간, 3~4마리" would be struck through otherwise.
  [remarkGfm, { singleTilde: false }],
  // Lets **"점검"**을 be bold although a letter follows right after.
  remarkCjkFriendly,
  // A single line break is kept, as in the notices written before Markdown.
  remarkBreaks,
];

const components: Components = {
  // Links are not clickable and pictures are not loaded (docs/36-gm-account-plan.md): the address is shown as text.
  a: ({ href, children }) => {
    const label = React.Children.toArray(children).join('');
    return <span>{children}{href && !href.startsWith('#') && !href.endsWith(label) && ` (${href})`}</span>;
  },
  img: ({ alt }) => <>{alt}</>,
  table: ({ children }) => <div className="md-table"><table>{children}</table></div>,
};

/** Text written in Markdown. HTML in it shows as plain characters. */
export const Markdown: React.FC<{ text: string }> = ({ text }) => (
  <div className="md-text select-text">
    <ReactMarkdown remarkPlugins={plugins} components={components}>{text}</ReactMarkdown>
  </div>
);
