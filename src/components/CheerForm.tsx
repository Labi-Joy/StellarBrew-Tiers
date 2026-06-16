import { useState, type FormEvent } from 'react'

interface Props {
  disabled: boolean
  sending: boolean
  onSend: (message: string) => void
}

const MAX_LEN = 140

export default function CheerForm({ disabled, sending, onSend }: Props) {
  const [message, setMessage] = useState('')
  const trimmed = message.trim()

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!trimmed || sending || disabled) return
    onSend(trimmed)
    setMessage('')
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block">
        <span className="flex items-center justify-between text-xs sm:text-sm text-brew-muted mb-1.5">
          <span>Your cheer</span>
          <span>{trimmed.length}/{MAX_LEN}</span>
        </span>
        <input
          className="input"
          placeholder={disabled ? 'Connect a wallet to cheer' : 'Stay caffeinated…'}
          value={message}
          maxLength={MAX_LEN}
          onChange={(e) => setMessage(e.target.value)}
          disabled={disabled || sending}
          autoComplete="off"
        />
      </label>
      <button
        type="submit"
        disabled={disabled || sending || trimmed.length === 0}
        className="btn-primary w-full"
      >
        {sending ? 'Submitting on-chain…' : 'Cheer me on 🎖️'}
      </button>
    </form>
  )
}
