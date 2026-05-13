import axios from 'axios'
import type { TokenResponse } from '@/types'

const base = '/api/auth'

export const register = (email: string, password: string) =>
  axios.post<TokenResponse>(`${base}/register`, { email, password }).then((r) => r.data)

export const login = (email: string, password: string) =>
  axios.post<TokenResponse>(`${base}/login`, { email, password }).then((r) => r.data)
