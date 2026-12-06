import { Dialog } from './Dialog'

interface AlertDialogProps {
  open: boolean
  title?: string
  message: string
  closeLabel?: string
  onClose: () => void
}

export function AlertDialog({
  open,
  title = 'Perhatian',
  message,
  closeLabel = 'OK',
  onClose,
}: AlertDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="alert-title"
      panelClassName="w-[min(400px,calc(100vw-32px))] p-6 text-center"
    >
      <h3 id="alert-title" className="mb-3 text-lg font-semibold text-brown">
        {title}
      </h3>
      <p className="mb-5 text-sm leading-relaxed text-[#5a4033]">{message}</p>
      <button
        type="button"
        onClick={onClose}
        className="w-full cursor-pointer rounded-md border-none bg-brown px-6 py-2 text-sm font-semibold text-cream transition-colors hover:bg-[#3d2614]"
      >
        {closeLabel}
      </button>
    </Dialog>
  )
}
