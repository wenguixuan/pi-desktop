/**
 * LoadingSpinner — a simple animated loading indicator.
 */
export function LoadingSpinner(): React.ReactElement {
  return (
    <div className="flex items-center justify-center" role="status" aria-label="Loading">
      <div className="w-5 h-5 border-2 border-pi-accent border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
