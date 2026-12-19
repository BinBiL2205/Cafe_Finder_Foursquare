import { SearchX, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function EmptyState({ onReset }: { onReset?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
      <SearchX className="h-8 w-8 text-stone-400" aria-hidden />
      <h2 className="mt-3 font-semibold">Belum ada kafe yang cocok</h2>
      <p className="mt-1 max-w-sm text-sm text-stone-600">Coba kurangi filter atau ubah kata pencarian.</p>
      {onReset && <Button variant="outline" size="sm" className="mt-4" onClick={onReset}>Reset filter</Button>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border bg-card px-6 py-12 text-center">
      <TriangleAlert className="h-8 w-8 text-primary" aria-hidden />
      <h2 className="mt-3 font-semibold">Data kafe belum bisa dimuat</h2>
      <p className="mt-1 max-w-sm text-sm text-stone-600">{message}</p>
      <Button size="sm" className="mt-4" onClick={onRetry}>Muat ulang</Button>
    </div>
  )
}
