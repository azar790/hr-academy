import { useEffect, useRef } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './button'

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={'card ' + className} {...props} />
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty"><strong>{title}</strong><div>{children}</div></div>
}

export function Input(props: ComponentProps<'input'>) {
  return <input className="control" {...props} />
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  return <progress className="progress" value={value} max={max} aria-label={label} />
}

export function Skeleton() {
  return <div className="skeleton" aria-hidden="true" />
}

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return <span className="tooltip" data-tooltip={label}>{children}</span>
}

export function Tabs({ items, value, onChange, children }: {
  items: string[]; value: string; onChange: (value: string) => void; children: ReactNode
}) {
  return (
    <fieldset className="tabs-field">
      <legend className="sr-only">Görünüşü seçin</legend>
      <div className="tabs">
        {items.map((item) => <label key={item}>
          <input type="radio" name="section-view" checked={value === item} onChange={() => onChange(item)} />
          <span>{item}</span>
        </label>)}
      </div>
      <div className="tab-content">{children}</div>
    </fieldset>
  )
}

export function Modal({ title, onClose, children, className }: {
  title: string; onClose: () => void; children: ReactNode; className?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return <dialog className={className} ref={dialog} aria-label={title} onCancel={(event) => {
    event.preventDefault()
    onClose()
  }}>
    <div className="section-heading"><h2>{title}</h2><Button aria-label="Bağla" onClick={onClose}><X size={18} /></Button></div>
    {children}
  </dialog>
}

export function PageHeading({ title, children }: { title: string; children: ReactNode }) {
  return <header className="page-heading"><h1>{title}</h1><p>{children}</p></header>
}
