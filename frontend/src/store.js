import { createContext, useContext } from 'react'
export const Store = createContext(null)
export const useShop = () => useContext(Store)
export const money = (value) => '₹' + Number(value).toLocaleString('en-IN')
export const discount = (p) => Math.round((100 * (p.mrp - p.price)) / p.mrp)
export const units = (items) => items.reduce((n, i) => n + i.quantity, 0)
export const amount = (items) => items.reduce((n, i) => n + i.price * i.quantity, 0)
export function read(key) {
  try {
    return JSON.parse(localStorage.getItem('volt.' + key)) || []
  } catch {
    return []
  }
}
export const write = (k, v) => localStorage.setItem('volt.' + k, JSON.stringify(v))
export async function api(
  route,
  method = 'GET',
  body,
  token = sessionStorage.getItem('volt.token'),
) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }
  const res = await fetch((import.meta.env.VITE_API_URL || '') + '/api/' + route, {
    method,
    body,
    headers,
    signal: AbortSignal.timeout(15000),
  })
  const data = await res
    .json()
    .catch(() => ({ message: 'The store is unavailable. Check the server.' }))
  if (!res.ok) {
    if (res.status === 401 && token && !['auth/login', 'auth/signup'].includes(route))
      window.dispatchEvent(new Event('expired'))
    throw new Error(data.message || 'Please try again.')
  }
  return data
}
