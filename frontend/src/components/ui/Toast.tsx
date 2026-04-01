import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react'
import { cn } from './Button'

type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastProps {
  message: string
  type?: ToastType
  duration?: number
  onClose: () => void
}

const Toast: React.FC<ToastProps> = ({
  message,
  type = 'info',
  duration = 5000,
  onClose,
}) => {
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true)
      setTimeout(onClose, 300)
    }, duration)
    return () => clearTimeout(timer)
  }, [duration, onClose])

  const icons = {
    success: <CheckCircle className="text-emerald-400" size={20} />,
    error: <AlertCircle className="text-rose-400" size={20} />,
    info: <Info className="text-sky-400" size={20} />,
    warning: <AlertTriangle className="text-amber-400" size={20} />,
  }

  const variants = {
    success: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100',
    error: 'border-rose-500/50 bg-rose-500/10 text-rose-100',
    info: 'border-sky-500/50 bg-sky-500/10 text-sky-100',
    warning: 'border-amber-500/50 bg-amber-500/10 text-amber-100',
  }

  return createPortal(
    <div
      className={cn(
        'fixed bottom-4 right-4 z-[100] flex w-full max-w-sm items-center space-x-3 rounded-lg border p-4 shadow-lg backdrop-blur-md transition-all duration-300 ease-in-out animate-in slide-in-from-right-10',
        variants[type],
        isExiting && 'translate-x-full opacity-0'
      )}
    >
      <div className="flex-shrink-0">{icons[type]}</div>
      <div className="flex-grow text-sm font-medium">{message}</div>
      <button
        onClick={() => {
          setIsExiting(true)
          setTimeout(onClose, 300)
        }}
        className="flex-shrink-0 rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
      >
        <X size={16} />
      </button>
    </div>,
    document.body
  )
}

export { Toast }
