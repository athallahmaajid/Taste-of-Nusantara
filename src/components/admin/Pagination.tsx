import { ChevronLeftIcon, ChevronRightIcon } from '../Icons'

interface PaginationProps {
  totalPages: number
  current: number
  onChange: (page: number) => void
}

const PAGE_BTN =
  'grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-lg border border-line bg-white text-[13px] text-muted transition-colors hover:border-rust hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none aria-[current=page]:border-rust aria-[current=page]:bg-rust aria-[current=page]:text-white disabled:cursor-not-allowed disabled:opacity-45'

export function Pagination({ totalPages, current, onChange }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages: (number | 'dots')[] = []
  if (totalPages <= 6) {
    for (let page = 1; page <= totalPages; page++) pages.push(page)
  } else {
    pages.push(1)
    if (current > 3) pages.push('dots')
    for (
      let page = Math.max(2, current - 1);
      page <= Math.min(totalPages - 1, current + 1);
      page++
    ) {
      pages.push(page)
    }
    if (current < totalPages - 2) pages.push('dots')
    pages.push(totalPages)
  }

  return (
    <nav className="flex gap-1.5" aria-label="Navigasi halaman daftar menu">
      <button
        type="button"
        className={PAGE_BTN}
        aria-label="Halaman sebelumnya"
        title="Halaman sebelumnya"
        disabled={current === 1}
        onClick={() => onChange(current - 1)}
      >
        <ChevronLeftIcon />
      </button>

      {pages.map((page, index) =>
        page === 'dots' ? (
          <span
            key={'dots-' + index}
            className="inline-grid h-[34px] min-w-[34px] place-items-center text-[13px] text-muted"
            aria-hidden="true"
          >
            …
          </span>
        ) : (
          <button
            key={page}
            type="button"
            className={PAGE_BTN}
            aria-label={'Halaman ' + page}
            title={'Halaman ' + page}
            aria-current={page === current ? 'page' : undefined}
            disabled={page === current}
            onClick={() => onChange(page)}
          >
            {page}
          </button>
        ),
      )}

      <button
        type="button"
        className={PAGE_BTN}
        aria-label="Halaman berikutnya"
        title="Halaman berikutnya"
        disabled={current === totalPages}
        onClick={() => onChange(current + 1)}
      >
        <ChevronRightIcon />
      </button>
    </nav>
  )
}
