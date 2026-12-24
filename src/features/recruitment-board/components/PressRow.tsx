import type { ComponentProps } from 'react'
import styles from '../../../App.module.css'

/** A table row that opens what its name opens: a press anywhere on it presses its first button. A press on a button of the row is that button's own, and one that ends a text selection is none. */
export function PressRow(props: ComponentProps<'tr'>) {
  return (
    <tr
      {...props}
      className={styles.pressRow}
      onClick={(event) => {
        if (
          !(event.target as HTMLElement).closest('button') &&
          !window.getSelection()?.toString().trim()
        )
          event.currentTarget.querySelector('button')?.click()
      }}
    />
  )
}
