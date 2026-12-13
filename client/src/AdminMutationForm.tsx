import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { errorMessage } from './api'
import { useAuth } from './auth-context'

export function AdminMutationForm({
  title,
  path,
  prepare,
  submitLabel,
  children,
  onCancel,
  onSuccess,
  destructive = false,
}: {
  title: string
  path: string
  prepare: (form: FormData) => RequestInit
  submitLabel: string
  children: ReactNode | ((feedback: { message: string; id: string }) => ReactNode)
  onCancel?: () => void
  onSuccess: () => void
  destructive?: boolean
}) {
  const { api } = useAuth()
  const id = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const active = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const modal = dialog.current
    modal?.showModal()
    if (destructive) cancel.current?.focus()
    else if (modal) heading.current?.focus()
    return () => {
      modal?.close()
      active.current?.abort()
    }
  }, [destructive])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (active.current) return
    let init: RequestInit
    try {
      init = prepare(new FormData(event.currentTarget))
    } catch (error) {
      setError(errorMessage(error))
      return
    }

    const controller = new AbortController()
    active.current = controller
    setPending(true)
    setError('')
    try {
      await api(path, { ...init, signal: controller.signal })
      if (!controller.signal.aborted) onSuccess()
    } catch (error) {
      if (!controller.signal.aborted) setError(errorMessage(error))
    } finally {
      active.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  const form = (
    <form
      className="panel admin-form"
      aria-labelledby={id}
      onSubmit={submit}
      noValidate
    >
      <h2 id={id} ref={heading} tabIndex={-1}>
        {title}
      </h2>
      <fieldset disabled={pending}>
        {typeof children === 'function' ? children({ message: error, id: `${id}-error` }) : children}
        {error && (
          <p id={`${id}-error`} role="alert" className="error">
            {error}
          </p>
        )}
        <div className="admin-actions">
          {onCancel && <button
            className="button"
            type="button"
            ref={cancel}
            onClick={onCancel}
          >
            Cancel
          </button>}
          <button
            className={destructive ? 'button danger' : 'button primary'}
            type="submit"
          >
            {pending ? 'Saving…' : submitLabel}
          </button>
        </div>
      </fieldset>
      {pending && (
        <p className="field-help" role="status">
          Saving changes…
        </p>
      )}
    </form>
  )
  if (!onCancel) return form
  return (
    <dialog ref={dialog} className="admin-dialog" aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        if (!active.current) onCancel()
      }}
    >
      {form}
    </dialog>
  )
}
