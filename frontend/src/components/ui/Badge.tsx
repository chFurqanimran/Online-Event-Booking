import React, { HTMLAttributes, forwardRef } from 'react'
import { cn } from './Button'

interface BadgeProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'danger' | 'info'
}

const Badge = forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = 'default', ...props }, ref) => {
    const variants = {
      default: 'border-transparent bg-indigo-600/20 text-indigo-400',
      secondary: 'border-transparent bg-zinc-800 text-zinc-400',
      outline: 'border-zinc-800 bg-transparent text-zinc-400',
      success: 'border-transparent bg-emerald-600/20 text-emerald-400',
      warning: 'border-transparent bg-amber-600/20 text-amber-400',
      danger: 'border-transparent bg-rose-600/20 text-rose-400',
      info: 'border-transparent bg-sky-600/20 text-sky-400',
    }

    return (
      <div
        ref={ref}
        className={cn(
          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-2',
          variants[variant],
          className
        )}
        {...props}
      />
    )
  }
)
Badge.displayName = 'Badge'

export { Badge }
