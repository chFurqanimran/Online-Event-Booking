import React, { HTMLAttributes } from 'react'
import { cn } from './Button'

const Skeleton: React.FC<HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-zinc-800/50', className)}
      {...props}
    />
  )
}

export { Skeleton }
