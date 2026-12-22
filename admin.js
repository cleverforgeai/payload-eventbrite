'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { createElement, useState } from 'react'

const buttonStyle = {
  background: 'var(--theme-elevation-100)',
  border: '1px solid var(--theme-elevation-300)',
  borderRadius: '4px',
  color: 'inherit',
  cursor: 'pointer',
  font: 'inherit',
  padding: '8px 10px',
}

const buttonLoadingStyle = {
  ...buttonStyle,
  cursor: 'not-allowed',
  opacity: 0.6,
}

export function EventbriteEventActions({ inboundAllowed = true, outboundAllowed = true }) {
  const { id } = useDocumentInfo()
  const [loading, setLoading] = useState(null)
  const [status, setStatus] = useState(null)

  const run = async (action, method = 'POST', confirmMessage) => {
    if (!id || loading) return
    if (confirmMessage && typeof window !== 'undefined' && !window.confirm(confirmMessage)) return

    setLoading(action)
    setStatus(null)
    try {
      const response = await fetch(`/api/eventbrite/${action}/${id}`, {
        method,
        credentials: 'include',
        headers: { Accept: 'application/json' },
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok || body?.ok === false) {
        throw new Error(body?.error || body?.message || `Eventbrite request failed (${response.status})`)
      }
      const message = body?.message || (
        action === 'readiness'
          ? body?.ready ? 'Event is ready to publish.' : `Missing: ${(body?.missing || []).join(', ')}`
          : `Eventbrite ${action} completed.`
      )
      setStatus({ type: 'success', text: message })
    } catch (error) {
      setStatus({ type: 'error', text: error instanceof Error ? error.message : String(error) })
    } finally {
      setLoading(null)
    }
  }

  if (!id) return null

  const renderButton = (key, label, action, method = 'POST', confirmMessage) =>
    createElement(
      'button',
      {
        key,
        type: 'button',
        disabled: Boolean(loading),
        style: loading ? buttonLoadingStyle : buttonStyle,
        onClick: () => void run(action, method, confirmMessage),
      },
      loading === key ? `${label}…` : label,
    )

  const buttons = []
  if (inboundAllowed) {
    buttons.push(renderButton('sync', 'Sync Now', 'sync'))
  }
  if (outboundAllowed) {
    buttons.push(renderButton('push', 'Push to Eventbrite', 'push'))
    buttons.push(renderButton('readiness', 'Check Readiness', 'readiness', 'GET'))
    buttons.push(renderButton('publish', 'Publish', 'publish'))
    buttons.push(renderButton(
      'unpublish',
      'Unpublish',
      'unpublish',
      'POST',
      'Unpublish this event on Eventbrite? The public listing will be taken offline.',
    ))
  }

  return createElement(
    'div',
    { style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } },
    ...buttons,
    status
      ? createElement(
          'span',
          {
            role: status.type === 'error' ? 'alert' : 'status',
            style: {
              color: status.type === 'error' ? 'var(--theme-error-500)' : 'var(--theme-success-500)',
              fontSize: '12px',
            },
          },
          status.text,
        )
      : null,
  )
}
