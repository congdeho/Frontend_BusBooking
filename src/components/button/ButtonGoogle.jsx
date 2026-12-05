import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { withErrorBoundary } from 'react-error-boundary'
import ErrorComponent from '../common/ErrorComponent'
import { ensureGoogleInitialized, renderGoogleButton, processGoogleCredential } from '../../services/googleIdentity'

const ButtonGoogle = ({ text = 'Tiếp tục với Google', onLoginSuccess, className = '' }) => {
  const mountRef = useRef(null)
  const onSuccessRef = useRef(onLoginSuccess)
  const [ready, setReady] = useState(false)
  const [failure, setFailure] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => { onSuccessRef.current = onLoginSuccess }, [onLoginSuccess])

  useEffect(() => {
    let mounted = true
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

    const callback = (response) => {
      // reuse centralized processing
      processGoogleCredential(response, {
        onSuccess: (user) => { if (mounted) onSuccessRef.current?.(user) },
        onError: (err) => { if (mounted) setFailure(err) },
      })
    }

    ;(async () => {
      const res = await ensureGoogleInitialized(clientId, callback)
      if (!mounted) return
      if (res.ok) {
        // attempt to render official button if mount element exists
        if (mountRef.current) {
          // ensure render uses the element's id; assign one if missing
          if (!mountRef.current.id) mountRef.current.id = `google-btn-${Math.random().toString(36).slice(2,9)}`
          const width = Math.floor(mountRef.current.getBoundingClientRect().width)
          const rendered = renderGoogleButton(mountRef.current.id, {
            text: 'continue_with',
            width: Math.min(Math.max(width, 240), 400),
            shape: 'rectangular',
            size: 'large',
            theme: 'outline',
            logo_alignment: 'left',
          })
          setReady(rendered)
          setFailure(rendered ? '' : 'Không thể hiển thị nút Google. Vui lòng thử lại.')
        }
      } else {
        setReady(false)
        setFailure(clientId?.trim() ? 'Không thể tải Google Sign-In. Vui lòng thử lại.' : 'Chưa cấu hình đăng nhập Google.')
      }
    })()

    return () => { mounted = false }
  }, [attempt])

  return (
    <div className={`google-signin-shell w-full ${className}`}>
      <div ref={mountRef} className={`google-signin-mount flex w-full items-center justify-center overflow-hidden rounded-xl bg-white ${ready ? 'h-14' : 'h-0'}`} />
      {failure && <p role="status" className="my-2 text-center text-xs text-slate-600">{failure}</p>}
      {!ready && failure && import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() && (
        <button
          type="button"
          aria-label={text}
          onClick={() => { setFailure(''); setAttempt(value => value + 1) }}
          className="flex min-h-[56px] w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-primary-300 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-primary-100"
        >
          <img src="/icon-google.png" alt="" className="h-5 w-5" />
          <span>Thử lại Google</span>
        </button>
      )}
    </div>
  )
}

ButtonGoogle.propTypes = {
  text: PropTypes.string,
  onLoginSuccess: PropTypes.func,
  className: PropTypes.string,
}

export default withErrorBoundary(ButtonGoogle, {
  FallbackComponent: ErrorComponent,
})
