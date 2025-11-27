import PropTypes from 'prop-types'
import { useEffect, useRef, useState } from 'react'
import { withErrorBoundary } from 'react-error-boundary'
import ErrorComponent from '../common/ErrorComponent'
import { ensureGoogleInitialized, renderGoogleButton, processGoogleCredential, promptGoogle, getGoogleInitState } from '../../services/googleIdentity'

const ButtonGoogle = ({ text = 'Tiếp tục với Google', onLoginSuccess, className = '' }) => {
  const mountRef = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let mounted = true
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

    const callback = (response) => {
      // reuse centralized processing
      processGoogleCredential(response, {
        onSuccess: (user) => onLoginSuccess && onLoginSuccess(user),
        onError: (err) => {
          // simple alert for now; parent can override via onLoginSuccess handling
          console.error('[ButtonGoogle] login error:', err)
          alert(err)
        },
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
          renderGoogleButton(mountRef.current.id, { text: 'continue_with' })
        }
        setReady(true)
      } else {
        console.warn('[ButtonGoogle] Google init not ok:', res.error)
        setReady(false)
      }
    })()

    return () => { mounted = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // fallback click: if official button couldn't render, call prompt
  const handleFallbackClick = () => {
    if (!ready) {
      promptGoogle()
    }
  }

  return (
    <div>
      <div ref={mountRef} className={className} />
      {/* invisible fallback button for accessibility / older browsers */}
      {!ready && (
        <button
          type="button"
          aria-label={text}
          onClick={handleFallbackClick}
          className={`flex items-center justify-center w-full px-6 py-3 mb-5 bg-white border border-strock rounded-xl gap-4 shadow-sm ${className}`}
        >
          <img src="/icon-google.png" alt="Google" className="w-6 h-6" />
          <span className="text-lg font-semibold text-primary-600 text-center">{text}</span>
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
