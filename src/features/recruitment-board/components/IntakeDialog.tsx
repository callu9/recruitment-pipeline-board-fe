import { Button } from '@/components/ui/button'
import { useEffect, useRef, type ReactNode } from 'react'
import styles from '../../../App.module.css'

export function IntakeDialog({
  open,
  children,
  onClose,
}: {
  open: boolean
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const dialog = ref.current!
    if (!open) {
      if (dialog.open) dialog.close()
      return
    }
    const closed = () => closeRef.current()
    dialog.showModal()
    dialog.addEventListener('close', closed)
    const intake = dialog.querySelector<HTMLDetailsElement>('details')
    if (intake) intake.open = true
    dialog.querySelector<HTMLInputElement>('input')?.focus()
    return () => dialog.removeEventListener('close', closed)
  }, [open])
  function close() {
    if (
      !ref.current?.querySelector('[data-draft-error="true"]') ||
      window.confirm('작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?')
    )
      ref.current?.close()
  }
  return (
    <dialog
      ref={ref}
      data-intake-open={open}
      className={styles.intakeDialog}
      aria-labelledby="intake-heading"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          close()
        }
      }}
    >
      <header className={styles.detailHeader}>
        <h2 id="intake-heading">지원 접수 및 가져오기</h2>
        <Button variant="outline" type="button" onClick={close} aria-label="접수 창 닫기">
          닫기
        </Button>
      </header>
      {children}
    </dialog>
  )
}
