import { useEffect, useRef, useState, type MouseEventHandler, type ReactNode } from 'react'
import { ListFilterIcon, RotateCcwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import styles from '../../../App.module.css'

/** The filter button of a top bar and the box it opens. A press outside the box or Escape closes it, and Escape returns focus to the button. */
export function FilterBox({
  children,
  end,
}: {
  children: ReactNode
  /** At the right end of its bar, where the box opens leftwards. */
  end?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const close = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <div
      ref={box}
      className={styles.filter}
      data-end={end || undefined}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        setOpen(false)
        toggle.current?.focus()
      }}
    >
      <Button
        ref={toggle}
        type="button"
        variant="outline"
        size="icon"
        aria-label="필터"
        title="필터"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ListFilterIcon aria-hidden="true" />
      </Button>
      {open && <div className={styles.floating}>{children}</div>}
    </div>
  )
}

/** Clears the changed filters. It is shown only while one is changed, so the handler also says where focus goes next. */
export function FilterReset({ onClick }: { onClick: MouseEventHandler<HTMLButtonElement> }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="필터 초기화"
      title="필터 초기화"
      onClick={onClick}
    >
      <RotateCcwIcon aria-hidden="true" />
    </Button>
  )
}
