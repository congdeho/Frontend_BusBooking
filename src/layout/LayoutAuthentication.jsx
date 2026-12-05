import { Link } from 'react-router-dom'
import PropTypes from 'prop-types'
import { withErrorBoundary } from 'react-error-boundary'
import ErrorComponent from '../components/common/ErrorComponent'

const LayoutAuthentication = props => {
  const { children, heading = '' } = props
  return (
    <div className="relative isolate flex min-h-[calc(100vh-128px)] w-full items-start justify-center overflow-hidden bg-slate-50 px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10 lg:pt-12">
      <div className="absolute -left-24 top-20 h-72 w-72 rounded-full bg-primary-200/40 blur-3xl" />
      <div className="absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-cyan-200/40 blur-3xl" />
      <div className="relative mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white px-5 py-8 shadow-lift sm:px-10 sm:py-10">
        <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-primary-600 text-xl font-black text-white shadow-md">B</div>
        <h1 className="mb-2 text-center text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
          {heading}
        </h1>
        <p className="text-center text-sm text-slate-500">Chào mừng bạn trở lại với BusBooking</p>
        {children}
      </div>
    </div>
  )
}

LayoutAuthentication.propTypes = {
  heading: PropTypes.string,
  children: PropTypes.node,
}

export default withErrorBoundary(LayoutAuthentication, {
  FallbackComponent: ErrorComponent,
})
