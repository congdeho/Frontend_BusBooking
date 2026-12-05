import React, { createContext, useContext, useEffect, useState } from 'react'
import axios from 'axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('user')
      return raw ? JSON.parse(raw) : null
    } catch (e) {
      console.warn('[AuthProvider] failed to parse user from localStorage', e)
      return null
    }
  })

  const [token, setToken] = useState(() => localStorage.getItem('authToken') || null)

  useEffect(() => {
    // keep axios header in sync
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [token])

  useEffect(() => {
    // listen for external authChanged events (e.g. googleIdentity, other windows)
    const handleAuthChanged = () => {
      const nextToken = localStorage.getItem('authToken')
      let nextUser = null
      try {
        const raw = localStorage.getItem('user')
        nextUser = raw ? JSON.parse(raw) : null
      } catch (e) {
        console.warn('[AuthProvider] failed to parse user on authChanged', e)
      }
      setToken(nextToken)
      setUser(nextUser)
    }

    window.addEventListener('authChanged', handleAuthChanged)
    return () => window.removeEventListener('authChanged', handleAuthChanged)
  }, [])

  const loginLocal = (newToken, newUser) => {
    if (newToken) localStorage.setItem('authToken', newToken)
    if (newUser) localStorage.setItem('user', JSON.stringify(newUser))
    setToken(newToken)
    setUser(newUser)
    window.dispatchEvent(new Event('authChanged'))
  }

  const logout = () => {
    localStorage.removeItem('authToken')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
    window.dispatchEvent(new Event('authChanged'))
  }

  const value = {
    user,
    token,
    isAuthenticated: !!token,
    loginLocal,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === null) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}

export default AuthProvider
