import { useCallback, useState } from 'react'

interface CodeBlockProps {
  code: string
  language?: string
}

/**
 * CodeBlock — renders a code snippet with syntax highlighting and a copy button.
 *
 * Currently uses basic pre formatting. Full syntax highlighting will be added
 * in Phase 3 with rehype-highlight integration.
 */
export function CodeBlock({ code, language }: CodeBlockProps): React.ReactElement {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard access may be unavailable
    }
  }, [code])

  return (
    <div className="relative group rounded-md border border-pi-border bg-[#1e1e1e] overflow-hidden my-2">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#2d2d2d] border-b border-pi-border">
        <span className="text-xs text-gray-400">{language ?? 'code'}</span>
        <button
          onClick={handleCopy}
          className="text-xs text-gray-400 hover:text-white transition-colors min-h-[24px]"
          aria-label={copied ? 'Copied' : 'Copy code'}
        >
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="px-3 py-2 overflow-x-auto">
        <code className="text-sm text-gray-200 font-mono leading-relaxed">{code}</code>
      </pre>
    </div>
  )
}
