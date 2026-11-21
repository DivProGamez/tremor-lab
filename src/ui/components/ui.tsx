/** Shared UI primitives (Opus). Native elements first; every control is keyboard operable. */

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X, OctagonAlert } from 'lucide-react'
import { useLab } from '../state/LabContext.js'

export function Card(props: { className?: string; children: ReactNode; tint?: 'violet' | 'coral' | 'teal'; as?: 'section' | 'div'; label?: string; id?: string }) {
  const Tag = props.as ?? 'section'
  return (
    <Tag id={props.id} className={`card${props.tint ? ` tint-${props.tint}` : ''} ${props.className ?? ''}`} aria-label={props.label}>
      {props.children}
    </Tag>
  )
}

export function CardHead(props: { icon?: ReactNode; iconTone?: 'violet' | 'coral' | 'blue'; title: ReactNode; sub?: ReactNode; actions?: ReactNode; level?: 2 | 3 }) {
  const H = props.level === 3 ? 'h3' : 'h2'
  return (
    <div className="card-head">
      {props.icon && <span className={`card-icon ${props.iconTone ?? ''}`}>{props.icon}</span>}
      <div style={{ minWidth: 0 }}>
        <H>{props.title}</H>
        {props.sub && <div className="sub">{props.sub}</div>}
      </div>
      {props.actions && <div className="actions">{props.actions}</div>}
    </div>
  )
}

export function Switch(props: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; disabled?: boolean; id?: string }) {
  const auto = useId()
  const id = props.id ?? auto
  return (
    <div className="setting-row">
      <div>
        <label htmlFor={id} className="label">
          {props.label}
        </label>
        {props.hint && <div className="hint">{props.hint}</div>}
      </div>
      <label className="switch">
        <input id={id} type="checkbox" role="switch" checked={props.checked} disabled={props.disabled} onChange={e => props.onChange(e.target.checked)} />
        <span className="track" aria-hidden="true" />
      </label>
    </div>
  )
}

export function Segmented<T extends string>(props: {
  value: T
  options: readonly { value: T; label: ReactNode; disabled?: boolean; title?: string; icon?: ReactNode }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div className="segmented" role="group" aria-label={props.label}>
      {props.options.map(o => (
        <button key={o.value} type="button" aria-pressed={o.value === props.value} disabled={o.disabled} title={o.title} onClick={() => props.onChange(o.value)}>
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Chip(props: { tone?: 'accent' | 'warn' | 'danger' | 'violet' | 'ok'; children: ReactNode; icon?: ReactNode; onClick?: () => void; title?: string }) {
  const cls = `chip${props.tone ? ` ${props.tone}` : ''}`
  if (props.onClick)
    return (
      <button type="button" className={cls} onClick={props.onClick} title={props.title}>
        {props.icon}
        {props.children}
      </button>
    )
  return (
    <span className={cls} title={props.title}>
      {props.icon}
      {props.children}
    </span>
  )
}

export function Badge(props: { tone?: 'ok' | 'warn' | 'danger' | 'muted' | 'accent' | 'violet'; children: ReactNode; title?: string }) {
  return (
    <span className={`badge ${props.tone ?? 'muted'}`} title={props.title}>
      {props.children}
    </span>
  )
}

export function Notice(props: { tone?: 'info' | 'warn' | 'danger' | 'ok'; children: ReactNode; title?: string }) {
  const tone = props.tone ?? 'info'
  const Icon = tone === 'warn' ? AlertTriangle : tone === 'danger' ? OctagonAlert : tone === 'ok' ? CheckCircle2 : Info
  return (
    <div className={`notice ${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      <Icon size={16} aria-hidden="true" />
      <div>
        {props.title && <strong style={{ color: 'var(--text)', display: 'block' }}>{props.title}</strong>}
        {props.children}
      </div>
    </div>
  )
}

export function Empty(props: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      {props.icon}
      <h3>{props.title}</h3>
      {props.children && <p style={{ maxWidth: 420 }}>{props.children}</p>}
      {props.action}
    </div>
  )
}

/** Outcome markers: hit = cyan dot, wrong-target = orange cross, miss = grey ring. */
export function OutcomeGlyph({ kind, size = 12 }: { kind: 'hit' | 'wrong' | 'miss'; size?: number }) {
  const s = size
  return (
    <svg width={s} height={s} viewBox="0 0 12 12" aria-hidden="true" className={`outcome-${kind}`}>
      {kind === 'hit' && <circle cx="6" cy="6" r="3.6" fill="var(--hit)" />}
      {kind === 'wrong' && <path d="M2.2 2.2 L9.8 9.8 M9.8 2.2 L2.2 9.8" stroke="var(--wrong)" strokeWidth="2.2" strokeLinecap="round" />}
      {kind === 'miss' && <circle cx="6" cy="6" r="3.8" fill="none" stroke="var(--miss)" strokeWidth="1.6" />}
    </svg>
  )
}

export function OutcomeLegend() {
  return (
    <div className="legend" aria-label="Outcome legend">
      <span>
        <OutcomeGlyph kind="hit" /> Hit (intended control)
      </span>
      <span>
        <OutcomeGlyph kind="wrong" /> Wrong target (another control)
      </span>
      <span>
        <OutcomeGlyph kind="miss" /> Miss (no control)
      </span>
    </div>
  )
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Modal(props: { open: boolean; onClose: () => void; title: string; children: ReactNode; actions?: ReactNode; danger?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (props.open && !d.open) {
      if (typeof d.showModal === 'function') d.showModal()
      else d.setAttribute('open', '')
    } else if (!props.open && d.open) d.close()
  }, [props.open])
  return (
    <dialog ref={ref} className="modal" onClose={props.onClose} onCancel={props.onClose} aria-labelledby={titleId}>
      <div className="modal-body">
        <h2 id={titleId} style={{ fontSize: '1.125rem', display: 'flex', gap: 10, alignItems: 'center' }}>
          {props.danger && <AlertTriangle size={18} color="var(--danger)" aria-hidden="true" />}
          {props.title}
        </h2>
        {props.children}
      </div>
      <div className="modal-actions">{props.actions}</div>
    </dialog>
  )
}

export function ConfirmDialog(props: { open: boolean; title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal
      open={props.open}
      onClose={props.onCancel}
      title={props.title}
      danger
      actions={
        <>
          <button type="button" className="btn" onClick={props.onCancel} autoFocus>
            Cancel
          </button>
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              props.onConfirm()
              props.onCancel()
            }}
          >
            {props.confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-2">{props.body}</div>
    </Modal>
  )
}

export function Drawer(props: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!props.open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose()
    }
    addEventListener('keydown', onKey)
    return () => {
      removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [props.open, props.onClose])
  if (!props.open) return null
  return (
    <>
      <div className="drawer-backdrop" onClick={props.onClose} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label={props.title} tabIndex={-1} ref={ref}>
        <div className="row">
          <h2>{props.title}</h2>
          <span className="spacer" />
          <button type="button" className="btn icon ghost" onClick={props.onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {props.children}
      </div>
    </>
  )
}

export function Toasts() {
  const { toasts, dismissToast, announce } = useLab()
  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </div>
      <div className="toasts" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.kind}`} role="status">
            {t.kind === 'ok' ? <CheckCircle2 size={16} color="var(--success)" /> : t.kind === 'danger' ? <OctagonAlert size={16} color="var(--danger)" /> : t.kind === 'warn' ? <AlertTriangle size={16} color="var(--wrong)" /> : <Info size={16} color="var(--accent)" />}
            <span>{t.text}</span>
            <button type="button" className="btn icon ghost small" onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </>
  )
}

export function Skeleton({ h = 16, w = '100%' }: { h?: number; w?: number | string }) {
  return <div className="skeleton" style={{ height: h, width: w }} aria-hidden="true" />
}

export function useFilePicker(onText: (text: string, name: string) => void) {
  return () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.onchange = async () => {
      const f = input.files?.[0]
      if (!f) return
      if (f.size > 5_000_000) {
        onText('', f.name)
        return
      }
      onText(await f.text(), f.name)
    }
    input.click() // opens the app's own file chooser; not a specimen control
  }
}
