import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { CodeBlock } from './CodeBlock';

interface AnimatedMessageProps {
  text: string;
  isStreaming: boolean;
  isDarkMode: boolean;
}

// 5x faster animation speed
const TYPING_SPEED_MS = 2;

export const AnimatedMessage: React.FC<AnimatedMessageProps> = ({ text, isStreaming, isDarkMode }) => {
  const [displayedText, setDisplayedText] = useState('');
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    // This effect ensures the animation always runs to completion,
    // independent of the streaming status.

    // Clear any previous animation interval to prevent multiple intervals running.
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    // Start a new interval to continue the animation from where it left off.
    intervalRef.current = window.setInterval(() => {
      setDisplayedText(prev => {
        const currentLength = prev.length;
        if (currentLength < text.length) {
          // Add the next character from the target text.
          return text.substring(0, currentLength + 1);
        } else {
          // Animation is complete, so we clear the interval.
          if (intervalRef.current) clearInterval(intervalRef.current);
          return text; // Ensure final state is exactly the full text.
        }
      });
    }, TYPING_SPEED_MS);

    // Cleanup function runs when the component unmounts or `text` changes,
    // which stops the old interval before the new one starts.
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [text]); // Re-run the effect only when the target `text` prop changes.

  // The animation is considered "active" if we are still streaming new tokens
  // OR if the displayed text hasn't caught up to the final text yet.
  const isAnimationActive = isStreaming || (text.length > 0 && displayedText.length < text.length);

  return (
    <div className={`prose prose-zinc dark:prose-invert max-w-none prose-headings:my-4 prose-blockquote:my-4 prose-ol:my-4 prose-ul:my-4 prose-pre:my-0 prose-pre:bg-transparent prose-pre:p-0 ${isAnimationActive ? 'is-streaming' : ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
            code: (props) => <CodeBlock {...props} isDarkMode={isDarkMode} />
        }}
      >
        {displayedText}
      </ReactMarkdown>
    </div>
  );
};
