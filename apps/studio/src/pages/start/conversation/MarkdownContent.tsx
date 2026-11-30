import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { cn } from "@/lib/utils";

type MarkdownContentProps = {
  content: string;
  className?: string;
  preserveLineBreaks?: boolean;
};

export function MarkdownContent({
  content,
  className,
  preserveLineBreaks = false,
}: MarkdownContentProps) {
  const normalizedContent = React.useMemo(() => {
    return content
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.replace(/^>\s+(?=\|)/, ""))
      .join("\n");
  }, [content]);

  return (
    <div
      className={cn(
        "markdown-content text-[13px] leading-7 text-text-primary",
        preserveLineBreaks && "[&_p]:whitespace-pre-wrap [&_li]:whitespace-pre-wrap [&_blockquote]:whitespace-pre-wrap",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-5 text-[18px] font-semibold first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-5 text-[16px] font-semibold first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-4 text-[14px] font-semibold first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="mt-3 first:mt-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="mt-3 list-disc space-y-2 pl-5 first:mt-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mt-3 list-decimal space-y-2 pl-5 first:mt-0">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-7">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-text-primary">
              {children}
            </strong>
          ),
          code: ({ children, className, node }) => {
            const inline =
              node?.position?.start.line === node?.position?.end.line;
            const rawCode = String(children).replace(/\n$/, "");
            if (!inline) {
              const language = resolveCodeLanguage(className, rawCode);
              return (
                <SyntaxHighlighter
                  language={language}
                  style={oneDark}
                  PreTag="div"
                  customStyle={{
                    marginTop: "0.75rem",
                    marginBottom: 0,
                    borderRadius: "0.25rem",
                    background: "var(--panel)",

                    fontSize: "12px",
                    lineHeight: "1.7",
                    overflowX: "auto",
                  }}
                  codeTagProps={{
                    style: {
                      fontFamily:
                        "ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, monospace",
                    },
                  }}
                >
                  {rawCode}
                </SyntaxHighlighter>
              );
            }

            return (
              <code className="rounded bg-bg-panel/80 px-1.5 py-0.5 text-[12px] text-text-primary">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="mt-3 overflow-x-auto rounded-xl bg-bg-panel/80 text-[12px] leading-6 text-text-primary first:mt-0">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="mt-3 overflow-x-auto rounded-xl border border-white/6 bg-bg-panel/30 first:mt-0">
              <table className="min-w-full border-collapse text-left text-[12.5px] leading-6">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-bg-panel/60 text-text-primary">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-white/6 px-3 py-2 font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-t border-white/6 px-3 py-2 align-top text-text-secondary">
              {children}
            </td>
          ),
          blockquote: ({ children }) => (
            <blockquote className="mt-3 border-l-2 border-white/10 pl-4 text-text-secondary first:mt-0">
              {children}
            </blockquote>
          ),
        }}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}

function resolveCodeLanguage(className: string | undefined, code: string) {
  const matchedLanguage = className?.match(/language-([\w-]+)/)?.[1];
  if (matchedLanguage) {
    return matchedLanguage;
  }

  const trimmed = code.trim();
  if (!trimmed) {
    return "text";
  }

  if (looksLikeJson(trimmed)) {
    return "json";
  }

  return "text";
}

function looksLikeJson(value: string) {
  if (
    !(
      (value.startsWith("{") && value.endsWith("}")) ||
      (value.startsWith("[") && value.endsWith("]"))
    )
  ) {
    return false;
  }

  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}
