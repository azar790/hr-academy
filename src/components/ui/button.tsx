import type { ComponentProps } from 'react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// shadcn/ui Button pattern, with the single appearance used by the shell.
export function Button({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type={type}
      data-slot="button"
      className={twMerge(clsx(
        'inline-flex min-h-11 items-center justify-center rounded-md border border-border bg-surface px-3 text-sm font-medium hover:bg-background disabled:pointer-events-none disabled:opacity-50',
        className,
      ))}
      {...props}
    />
  )
}
