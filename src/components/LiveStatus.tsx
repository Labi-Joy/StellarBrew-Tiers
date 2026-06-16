interface Props {
  liveStatus: 'idle' | 'live' | 'error'
}

export default function LiveStatus({ liveStatus }: Props) {
  const dotClass =
    liveStatus === 'live'
      ? 'bg-brew-success animate-pulseDot'
      : liveStatus === 'error'
        ? 'bg-brew-error'
        : 'bg-brew-muted'
  const label =
    liveStatus === 'live'
      ? 'live'
      : liveStatus === 'error'
        ? 'reconnecting'
        : 'idle'
  return (
    <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs text-brew-muted">
      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
      {label}
    </span>
  )
}
