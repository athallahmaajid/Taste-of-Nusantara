import type { ReactNode } from 'react'
import { Dialog } from '../Dialog'
import { CloseIcon } from '../Icons'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  danger?: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  danger = true,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      labelledBy="dlg-konfirmasi-title"
      panelClassName="w-[min(560px,calc(100vw-32px))] p-0"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line bg-[#fffdf8] px-[22px] pb-3.5 pt-5 max-[560px]:px-4">
        <h2
          className="m-0 font-display text-[26px] leading-tight"
          id="dlg-konfirmasi-title"
        >
          {title}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Tutup dialog"
          className="-mr-1.5 -mt-1.5 grid size-11 flex-none cursor-pointer place-items-center rounded-lg border border-transparent bg-transparent text-muted transition-colors hover:bg-[#f3e8d4] hover:text-brown focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="px-[22px] pb-1.5 pt-[18px] max-[560px]:px-4">
        <p className="m-0 text-[14.5px] leading-relaxed text-muted">{description}</p>
      </div>
      <div className="flex flex-wrap justify-end gap-2.5 px-[22px] pb-[22px] pt-4 max-[560px]:px-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-[18px] py-2.5 text-[14.5px] font-semibold text-brown transition-colors hover:border-rust hover:bg-rust-tint hover:text-rust focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust motion-reduce:transition-none max-[560px]:flex-1"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={
            'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border px-[18px] py-2.5 text-[14.5px] font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brown motion-reduce:transition-none max-[560px]:flex-1 ' +
            (danger
              ? 'border-danger bg-danger hover:border-danger-dark hover:bg-danger-dark'
              : 'border-rust bg-rust hover:border-rust-dark hover:bg-rust-dark')
          }
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
