import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Toaster } from '@/components/ui/sonner'

export function MutationToaster({ id, modalKey }: { id: string; modalKey: string }) {
  const [host] = useState(() => document.createElement('div'))
  useLayoutEffect(() => {
    // Native dialog's top layer covers body portals; move the same host without remounting Sonner.
    const dialogs = document.querySelectorAll('dialog:not([data-intake-open="false"])')
    ;(dialogs.item(dialogs.length - 1) ?? document.body).append(host)
    return () => host.remove()
  }, [host, modalKey])
  return createPortal(
    <Toaster
      id={id}
      position="bottom-right"
      duration={4000}
      expand
      closeButton
      toastOptions={{ closeButtonAriaLabel: '알림 닫기' }}
      containerAriaLabel="작업 알림"
      mobileOffset={16}
    />,
    host,
  )
}
