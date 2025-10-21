import React, { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import oneDark from 'react-syntax-highlighter/dist/esm/styles/prism/one-dark';
import oneLight from 'react-syntax-highlighter/dist/esm/styles/prism/one-light';
import { CopyIcon, CheckIcon } from './Icons';

export const CodeBlock: React.FC<any & { isDarkMode: boolean }> = ({ node, inline, className, children, isDarkMode, ...props }) => {
  const [isCopied, setIsCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const codeString = String(children).replace(/\n$/, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return !inline && match ? (
    <div className="relative group my-4 rounded-lg overflow-hidden border border-gray-200 dark:border-zinc-700 shadow-md">
      <div className="flex items-center justify-between px-4 py-1.5 bg-gray-100 dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700">
        <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">{match[1]}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          aria-label="Copy code"
        >
          {isCopied ? <CheckIcon /> : <CopyIcon />}
          {isCopied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        style={isDarkMode ? oneDark : oneLight}
        language={match[1]}
        PreTag="div"
        customStyle={{ margin: 0, padding: '1rem', backgroundColor: isDarkMode ? '#18181b' : '#f9fafb' }}
        {...props}
      >
        {codeString}
      </SyntaxHighlighter>
    </div>
  ) : (
    <code className={`bg-gray-200 dark:bg-zinc-800 text-red-600 dark:text-red-400 font-mono rounded-md px-1.5 py-0.5 text-sm ${className}`} {...props}>
      {children}
    </code>
  );
};