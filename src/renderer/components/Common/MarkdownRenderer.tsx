import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from '../Chat/CodeBlock'

interface MarkdownRendererProps {
  content: string
}

/**
 * MarkdownRenderer — renders markdown content with GFM support.
 *
 * Architecture: Uses react-markdown with remark-gfm for GitHub-flavored
 * markdown. Custom code block rendering via CodeBlock component.
 * rehype-highlight will be added in Phase 3 for syntax highlighting.
 */
export function MarkdownRenderer({ content }: MarkdownRendererProps): React.ReactElement {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        code({ className, children, ...props }) {
          const match = /language-(\w+)/.exec(className ?? '')
          const code = String(children).replace(/\n$/, '')

          if (match) {
            return <CodeBlock code={code} language={match[1]} />
          }

          return (
            <code
              className="bg-gray-100 dark:bg-gray-800 rounded px-1 py-0.5 text-sm font-mono"
              {...props}
            >
              {children}
            </code>
          )
        },
        pre({ children }) {
          return <>{children}</>
        },
      }}
    >
      {content}
    </ReactMarkdown>
  )
}
