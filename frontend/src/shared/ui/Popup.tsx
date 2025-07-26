import type { ReactNode } from 'react';

type PopupButton = {
  label: string
  onClick: () => void
}

type PopupProps = {
  title: string
  message?: string
  onClose: () => void
  buttons?: PopupButton[]
  children?: ReactNode;
}

export function Popup({ title, message, onClose, buttons, children }: PopupProps) {
  return (
    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gray-200 p-4 shadow-lg rounded-md">
      <div className="flex justify-between items-center mb-4">
        <span className="font-bold">{title}</span>
        <button onClick={onClose} className="text-red-500 font-bold">✕</button>
      </div>

      {message && (
        <div className="mb-4">
          {message}
        </div>
      )}

      {children} {/* children をレンダリングする */}

      {buttons && buttons.length > 0 && (
        <div className="space-y-2">
          {buttons.map((btn, index) => (
            <button
              key={index}
              className="bg-gray-300 px-4 py-2 w-full hover:bg-gray-400"
              onClick={btn.onClick}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}


