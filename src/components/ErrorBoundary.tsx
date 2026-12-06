import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Menangkap error render di seluruh aplikasi agar pengguna tidak melihat
 * layar kosong. Detail error tetap dicatat ke console untuk pengembang.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary menangkap error:', error, info.componentStack)
  }

  private handleReload = () => {
    window.location.reload()
  }

  render() {
    const { error } = this.state

    if (error) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-cream px-6 py-16 text-brown">
          <div className="w-full max-w-lg rounded-xl border border-line bg-white p-8 text-center shadow-[0_18px_40px_rgba(44,26,14,0.08)]">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-rust">
              Terjadi kesalahan
            </p>
            <h1 className="mb-3 font-serif text-3xl font-bold">
              Halaman gagal dimuat
            </h1>
            <p className="mb-6 text-sm leading-relaxed text-muted">
              Maaf, ada gangguan tak terduga. Coba muat ulang halaman ini. Jika
              masih terjadi, kembali ke beranda.
            </p>
            <div className="flex flex-col justify-center gap-2 sm:flex-row">
              <button
                type="button"
                onClick={this.handleReload}
                className="cursor-pointer rounded-md border-none bg-brown px-6 py-2 text-sm font-semibold text-cream transition-colors hover:bg-[#3d2614]"
              >
                Muat ulang
              </button>
              <a
                href="/"
                className="rounded-md border border-line bg-transparent px-6 py-2 text-sm font-semibold text-brown no-underline transition-colors hover:border-rust hover:text-rust"
              >
                Kembali ke beranda
              </a>
            </div>
          </div>
        </main>
      )
    }

    return this.props.children
  }
}
