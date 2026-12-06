import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChevronLeftIcon,
  EyeIcon,
  EyeOffIcon,
} from '../components/Icons'
import { useAuth } from '../context/AuthContext'
import { resolveImage } from '../lib/format'

type Mode = 'masuk' | 'daftar'
type Status = { kind: 'ok' | 'err' | 'info'; content: ReactNode } | null

type LoginField = 'email' | 'password'
type RegisterField = 'nama' | 'email' | 'password' | 'konfirmasi' | 'setuju'

type LoginErrors = Partial<Record<LoginField, string>>
type RegisterErrors = Partial<Record<RegisterField, string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const COPY: Record<Mode, { title: string; sub: string }> = {
  masuk: {
    title: 'Selamat datang kembali',
    sub: 'Masuk untuk melanjutkan pesanan Anda.',
  },
  daftar: {
    title: 'Buat akun Anda',
    sub: 'Daftar gratis dan simpan menu favorit Anda.',
  },
}

const EMPTY_LOGIN = { email: '', password: '', remember: false }
const EMPTY_REGISTER = {
  nama: '',
  email: '',
  password: '',
  konfirmasi: '',
  setuju: false,
}

function strengthOf(value: string): number {
  if (!value) return 0
  let score = 0
  if (value.length >= 8) score++
  if (value.length >= 12) score++
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++
  if (/\d/.test(value)) score++
  if (/[^\w\s]/.test(value)) score++
  if (value.length < 8) return 1
  return Math.min(4, Math.max(1, score - 1))
}

const STRENGTH_LABELS = ['-', 'lemah', 'cukup', 'baik', 'kuat']

export function AuthPage() {
  const { session, login: signIn, logout } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<Mode>('masuk')
  const [login, setLogin] = useState(EMPTY_LOGIN)
  const [register, setRegister] = useState(EMPTY_REGISTER)
  const [loginErrors, setLoginErrors] = useState<LoginErrors>({})
  const [registerErrors, setRegisterErrors] = useState<RegisterErrors>({})
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [showRegisterPassword, setShowRegisterPassword] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const strength = strengthOf(register.password)

  // Tujuan setelah berhasil masuk/daftar: alamat asal dari penjaga rute
  // (state `from`), atau ?next=... Bila tidak ada, kembali ke katalog.
  const stateFrom = (location.state as { from?: unknown } | null)?.from
  const nextParam = new URLSearchParams(location.search).get('next')
  const internalPath = (value: unknown): string | null =>
    typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
      ? value
      : null
  const postAuthPath =
    internalPath(stateFrom) ?? internalPath(nextParam) ?? '/katalog'
  const continueLabel = postAuthPath.startsWith('/kelola-')
    ? 'Lanjut ke Halaman Admin'
    : 'Lanjut ke Menu'

  function activateTab(next: Mode) {
    setMode(next)
    setStatus(null)
    setLoginErrors({})
    setRegisterErrors({})
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: Mode) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    activateTab(current === 'masuk' ? 'daftar' : 'masuk')
  }

  function validateLoginField(field: LoginField, value: string): string {
    if (field === 'email') {
      const email = value.trim()
      if (!email) return 'Email wajib diisi.'
      return EMAIL_RE.test(email) ? '' : 'Format email belum benar, contoh: nama@email.com.'
    }
    return value ? '' : 'Kata sandi wajib diisi.'
  }

  function validateRegisterField(field: RegisterField, value: string | boolean): string {
    switch (field) {
      case 'nama': {
        const nama = String(value).trim()
        if (!nama) return 'Nama lengkap wajib diisi.'
        return nama.length < 2 ? 'Nama terlalu pendek.' : ''
      }
      case 'email': {
        const email = String(value).trim()
        if (!email) return 'Email wajib diisi.'
        return EMAIL_RE.test(email)
          ? ''
          : 'Format email belum benar, contoh: nama@email.com.'
      }
      case 'password': {
        if (!String(value)) return 'Kata sandi wajib diisi.'
        return String(value).length < 8 ? 'Kata sandi minimal 8 karakter.' : ''
      }
      case 'konfirmasi': {
        if (!String(value)) return 'Ulangi kata sandi Anda.'
        return String(value) === register.password ? '' : 'Kata sandi tidak sama.'
      }
      case 'setuju':
        return value ? '' : 'Anda perlu menyetujui syarat & ketentuan.'
      default:
        return ''
    }
  }

  function updateLogin<K extends LoginField>(field: K, value: string) {
    setLogin((prev) => ({ ...prev, [field]: value }))
    if (loginErrors[field]) {
      setLoginErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  function updateRegister<K extends Exclude<RegisterField, 'setuju'>>(
    field: K,
    value: string,
  ) {
    setRegister((prev) => ({ ...prev, [field]: value }))
    if (registerErrors[field]) {
      setRegisterErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (field === 'password' && registerErrors.konfirmasi) {
      setRegisterErrors((prev) => {
        const next = { ...prev }
        delete next.konfirmasi
        return next
      })
    }
  }

  function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors: LoginErrors = {}
    ;(['email', 'password'] as const).forEach((field) => {
      const message = validateLoginField(field, login[field])
      if (message) errors[field] = message
    })

    setLoginErrors(errors)
    setStatus(null)

    if (Object.keys(errors).length > 0) {
      setStatus({
        kind: 'err',
        content:
          'Beberapa isian belum benar. Periksa kembali kolom yang ditandai merah.',
      })
      return
    }

    setBusy(true)
    timerRef.current = window.setTimeout(() => {
      setBusy(false)
      signIn(login.email.trim(), '')
      const sapaan = login.email.trim()
      setStatus({
        kind: 'ok',
        content: (
          <>
            Berhasil masuk sebagai <strong>{sapaan}</strong>.{' '}
            <Link to={postAuthPath}>{continueLabel} &rarr;</Link>
          </>
        ),
      })
    }, 900)
  }

  function handleRegisterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const errors: RegisterErrors = {}
    const checks: [RegisterField, string | boolean][] = [
      ['nama', register.nama],
      ['email', register.email],
      ['password', register.password],
      ['konfirmasi', register.konfirmasi],
      ['setuju', register.setuju],
    ]

    checks.forEach(([field, value]) => {
      const message = validateRegisterField(field, value)
      if (message) errors[field] = message
    })

    setRegisterErrors(errors)
    setStatus(null)

    if (Object.keys(errors).length > 0) {
      setStatus({
        kind: 'err',
        content:
          'Beberapa isian belum benar. Periksa kembali kolom yang ditandai merah.',
      })
      return
    }

    setBusy(true)
    timerRef.current = window.setTimeout(() => {
      setBusy(false)
      const nama = register.nama.trim()
      signIn(register.email.trim(), nama)
      const sapaan = nama ? nama.split(' ')[0] : register.email.trim()
      setStatus({
        kind: 'ok',
        content: (
          <>
            Akun untuk <strong>{sapaan}</strong> berhasil dibuat.{' '}
            <Link to={postAuthPath}>{continueLabel} &rarr;</Link>
          </>
        ),
      })
      setRegister(EMPTY_REGISTER)
      setRegisterErrors({})
    }, 900)
  }

  function showForgotInfo() {
    setStatus({
      kind: 'info',
      content: (
        <>
          Kami reset kata sandi lewat verifikasi manual. Hubungi kami di{' '}
          <strong>0851-7504-5332</strong> atau{' '}
          <strong>athallahmuhammad@students.usu.ac.id</strong> dengan menyertakan email akun
          Anda (respons 1x24 jam).
        </>
      ),
    })
  }

  return (
    <div className="auth-shell">
      <header className="auth-top">
        <Link className="brand" to="/">
          Taste of Nusantara
        </Link>
        <Link className="auth-back" to="/">
          <ChevronLeftIcon />
          Kembali ke beranda
        </Link>
      </header>

      <main className="auth-main">
        <aside className="auth-aside">
          <img src={resolveImage('img/hero.jpg')} alt="" aria-hidden="true" />
          <div className="auth-aside-content">
            <p className="auth-eyebrow">Masuk &amp; Daftar</p>
            <p className="auth-quote">&ldquo;Rasa rumahan, disimpan untuk Anda.&rdquo;</p>
            <p className="auth-aside-desc">
              Simpan menu favorit, ulang pesanan mingguan, dan lacak status
              pesanan Anda dalam satu akun Taste of Nusantara.
            </p>
            <div className="auth-points">
              <span className="auth-point">Tanpa biaya berlangganan</span>
              <span className="auth-point">Pesan lebih cepat</span>
              <span className="auth-point">Riwayat tersimpan</span>
            </div>
          </div>
        </aside>

        <section className="auth-panel">
          <div className="auth-card">
            <h1 className="auth-title">{COPY[mode].title}</h1>
            <p className="auth-sub">{COPY[mode].sub}</p>

            {session && (
              <div
                className="auth-status is-shown is-info"
                role="status"
                aria-live="polite"
              >
                Anda sudah masuk sebagai{' '}
                <strong>{session.nama || session.email}</strong>.{' '}
                <Link to={postAuthPath}>{continueLabel} &rarr;</Link>{' '}
                <button
                  type="button"
                  className="auth-link auth-link--btn"
                  onClick={() => {
                    logout()
                    setStatus(null)
                  }}
                >
                  Keluar
                </button>
              </div>
            )}

            <div className="auth-tabs" role="tablist" aria-label="Pilih masuk atau daftar">
              <button
                type="button"
                className="auth-tab"
                role="tab"
                id="tab-masuk"
                aria-controls="panel-masuk"
                aria-selected={mode === 'masuk'}
                tabIndex={mode === 'masuk' ? 0 : -1}
                onClick={() => activateTab('masuk')}
                onKeyDown={(event) => handleTabKeyDown(event, 'masuk')}
              >
                Masuk
              </button>
              <button
                type="button"
                className="auth-tab"
                role="tab"
                id="tab-daftar"
                aria-controls="panel-daftar"
                aria-selected={mode === 'daftar'}
                tabIndex={mode === 'daftar' ? 0 : -1}
                onClick={() => activateTab('daftar')}
                onKeyDown={(event) => handleTabKeyDown(event, 'daftar')}
              >
                Daftar
              </button>
            </div>

            {status && (
              <div
                className={'auth-status is-shown is-' + status.kind}
                role="status"
                aria-live="polite"
              >
                {status.content}
              </div>
            )}

            {mode === 'masuk' ? (
              <div role="tabpanel" id="panel-masuk" aria-labelledby="tab-masuk">
                <form id="form-masuk" noValidate onSubmit={handleLoginSubmit}>
                  <div className="field">
                    <label htmlFor="login-email">Email</label>
                    <span className="control">
                      <input
                        className="auth-input"
                        type="email"
                        id="login-email"
                        name="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        aria-describedby="login-email-err"
                        aria-invalid={loginErrors.email ? 'true' : undefined}
                        value={login.email}
                        onChange={(event) => updateLogin('email', event.target.value)}
                        onBlur={() => {
                          const message = validateLoginField('email', login.email)
                          if (message) setLoginErrors((prev) => ({ ...prev, email: message }))
                        }}
                      />
                    </span>
                    <p
                      className={
                        'auth-error' + (loginErrors.email ? ' is-shown' : '')
                      }
                      id="login-email-err"
                      role="alert"
                    >
                      {loginErrors.email}
                    </p>
                  </div>

                  <div className="field">
                    <label htmlFor="login-password">Kata Sandi</label>
                    <span className="control">
                      <input
                        className="auth-input auth-input--pw"
                        type={showLoginPassword ? 'text' : 'password'}
                        id="login-password"
                        name="password"
                        autoComplete="current-password"
                        aria-describedby="login-password-err"
                        aria-invalid={loginErrors.password ? 'true' : undefined}
                        value={login.password}
                        onChange={(event) =>
                          updateLogin('password', event.target.value)
                        }
                        onBlur={() => {
                          const message = validateLoginField(
                            'password',
                            login.password,
                          )
                          if (message)
                            setLoginErrors((prev) => ({ ...prev, password: message }))
                        }}
                      />
                      <button
                        type="button"
                        className="auth-pw-btn"
                        aria-label={
                          showLoginPassword
                            ? 'Sembunyikan kata sandi'
                            : 'Tampilkan kata sandi'
                        }
                        aria-pressed={showLoginPassword}
                        onClick={() => setShowLoginPassword((value) => !value)}
                      >
                        {showLoginPassword ? <EyeIcon /> : <EyeOffIcon />}
                      </button>
                    </span>
                    <p
                      className={
                        'auth-error' + (loginErrors.password ? ' is-shown' : '')
                      }
                      id="login-password-err"
                      role="alert"
                    >
                      {loginErrors.password}
                    </p>
                  </div>

                  <div className="auth-row">
                    <label className="auth-check" htmlFor="login-remember">
                      <input
                        type="checkbox"
                        id="login-remember"
                        name="remember"
                        checked={login.remember}
                        onChange={(event) =>
                          setLogin((prev) => ({
                            ...prev,
                            remember: event.target.checked,
                          }))
                        }
                      />
                      Ingat saya
                    </label>
                    <button
                      type="button"
                      className="auth-link auth-link--btn"
                      onClick={showForgotInfo}
                    >
                      Lupa kata sandi?
                    </button>
                  </div>

                  <button type="submit" className="auth-submit" disabled={busy}>
                    {busy ? (
                      <>
                        <span className="auth-spinner" aria-hidden="true" /> Memproses...
                      </>
                    ) : (
                      'Masuk ke Akun Saya'
                    )}
                  </button>

                  <p className="auth-alt">
                    Belum punya akun?{' '}
                    <button
                      type="button"
                      className="auth-link auth-link--btn"
                      onClick={() => activateTab('daftar')}
                    >
                      Daftar sekarang
                    </button>
                  </p>
                </form>
              </div>
            ) : (
              <div role="tabpanel" id="panel-daftar" aria-labelledby="tab-daftar">
                <form id="form-daftar" noValidate onSubmit={handleRegisterSubmit}>
                  <div className="field">
                    <label htmlFor="reg-nama">Nama Lengkap</label>
                    <span className="control">
                      <input
                        className="auth-input"
                        type="text"
                        id="reg-nama"
                        name="nama"
                        autoComplete="name"
                        placeholder="Nama Anda"
                        aria-describedby="reg-nama-err"
                        aria-invalid={registerErrors.nama ? 'true' : undefined}
                        value={register.nama}
                        onChange={(event) => updateRegister('nama', event.target.value)}
                        onBlur={() => {
                          const message = validateRegisterField('nama', register.nama)
                          if (message)
                            setRegisterErrors((prev) => ({ ...prev, nama: message }))
                        }}
                      />
                    </span>
                    <p
                      className={
                        'auth-error' + (registerErrors.nama ? ' is-shown' : '')
                      }
                      id="reg-nama-err"
                      role="alert"
                    >
                      {registerErrors.nama}
                    </p>
                  </div>

                  <div className="field">
                    <label htmlFor="reg-email">Email</label>
                    <span className="control">
                      <input
                        className="auth-input"
                        type="email"
                        id="reg-email"
                        name="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        aria-describedby="reg-email-err"
                        aria-invalid={registerErrors.email ? 'true' : undefined}
                        value={register.email}
                        onChange={(event) => updateRegister('email', event.target.value)}
                        onBlur={() => {
                          const message = validateRegisterField('email', register.email)
                          if (message)
                            setRegisterErrors((prev) => ({ ...prev, email: message }))
                        }}
                      />
                    </span>
                    <p
                      className={
                        'auth-error' + (registerErrors.email ? ' is-shown' : '')
                      }
                      id="reg-email-err"
                      role="alert"
                    >
                      {registerErrors.email}
                    </p>
                  </div>

                  <div className="field">
                    <label htmlFor="reg-password">Kata Sandi</label>
                    <span className="control">
                      <input
                        className="auth-input auth-input--pw"
                        type={showRegisterPassword ? 'text' : 'password'}
                        id="reg-password"
                        name="password"
                        autoComplete="new-password"
                        aria-describedby="reg-password-help reg-password-err"
                        aria-invalid={registerErrors.password ? 'true' : undefined}
                        value={register.password}
                        onChange={(event) =>
                          updateRegister('password', event.target.value)
                        }
                        onBlur={() => {
                          const message = validateRegisterField(
                            'password',
                            register.password,
                          )
                          if (message)
                            setRegisterErrors((prev) => ({
                              ...prev,
                              password: message,
                            }))
                        }}
                      />
                      <button
                        type="button"
                        className="auth-pw-btn"
                        aria-label={
                          showRegisterPassword
                            ? 'Sembunyikan kata sandi'
                            : 'Tampilkan kata sandi'
                        }
                        aria-pressed={showRegisterPassword}
                        onClick={() => setShowRegisterPassword((value) => !value)}
                      >
                        {showRegisterPassword ? <EyeIcon /> : <EyeOffIcon />}
                      </button>
                    </span>
                    <div className="auth-meter" data-score={strength} aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                    <p className="auth-help" id="reg-password-help">
                      Minimal 8 karakter. Kekuatan:{' '}
                      <strong>{STRENGTH_LABELS[strength]}</strong>
                    </p>
                    <p
                      className={
                        'auth-error' + (registerErrors.password ? ' is-shown' : '')
                      }
                      id="reg-password-err"
                      role="alert"
                    >
                      {registerErrors.password}
                    </p>
                  </div>

                  <div className="field">
                    <label htmlFor="reg-konfirmasi">Ulangi Kata Sandi</label>
                    <span className="control">
                      <input
                        className="auth-input"
                        type="password"
                        id="reg-konfirmasi"
                        name="konfirmasi"
                        autoComplete="new-password"
                        aria-describedby="reg-konfirmasi-err"
                        aria-invalid={registerErrors.konfirmasi ? 'true' : undefined}
                        value={register.konfirmasi}
                        onChange={(event) =>
                          updateRegister('konfirmasi', event.target.value)
                        }
                        onBlur={() => {
                          const message = validateRegisterField(
                            'konfirmasi',
                            register.konfirmasi,
                          )
                          if (message)
                            setRegisterErrors((prev) => ({
                              ...prev,
                              konfirmasi: message,
                            }))
                        }}
                      />
                    </span>
                    <p
                      className={
                        'auth-error' +
                        (registerErrors.konfirmasi ? ' is-shown' : '')
                      }
                      id="reg-konfirmasi-err"
                      role="alert"
                    >
                      {registerErrors.konfirmasi}
                    </p>
                  </div>

                  <div className="field">
                    <label className="auth-check" htmlFor="reg-setuju">
                      <input
                        type="checkbox"
                        id="reg-setuju"
                        name="setuju"
                        checked={register.setuju}
                        aria-describedby="reg-setuju-err"
                        onChange={(event) => {
                          setRegister((prev) => ({
                            ...prev,
                            setuju: event.target.checked,
                          }))
                          setRegisterErrors((prev) => {
                            const next = { ...prev }
                            delete next.setuju
                            return next
                          })
                        }}
                      />
                      <span>
                        Saya menyetujui{' '}
                        <a className="auth-link" href="#syarat">
                          Syarat &amp; Ketentuan
                        </a>{' '}
                        serta Kebijakan Privasi.
                      </span>
                    </label>
                    <p
                      className={
                        'auth-error' + (registerErrors.setuju ? ' is-shown' : '')
                      }
                      id="reg-setuju-err"
                      role="alert"
                    >
                      {registerErrors.setuju}
                    </p>
                  </div>

                  <button type="submit" className="auth-submit" disabled={busy}>
                    {busy ? (
                      <>
                        <span className="auth-spinner" aria-hidden="true" /> Memproses...
                      </>
                    ) : (
                      'Buat Akun Saya'
                    )}
                  </button>

                  <p className="auth-alt">
                    Sudah punya akun?{' '}
                    <button
                      type="button"
                      className="auth-link auth-link--btn"
                      onClick={() => activateTab('masuk')}
                    >
                      Masuk
                    </button>
                  </p>
                </form>
              </div>
            )}

            <p className="auth-privacy">
              Data Anda hanya diproses untuk kebutuhan pesanan dan tidak
              dibagikan ke pihak ketiga.
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
