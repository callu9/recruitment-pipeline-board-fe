import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Button } from '@/components/ui/button'
import { useEffect, useRef, useState } from 'react'
import styles from '../../../App.module.css'
import { type ApplicantStage } from '../model/applicant.types'
import { isTerminalStage, STAGES } from '../model/stages'
import {
  stageLabel,
  stageWithDirection,
  type MoveDetails,
  type PendingConfirmation,
} from '../model/viewLabels'

export function StageConfirmationDialog({
  confirmation,
  onCancel,
  onConfirm,
}: {
  confirmation: PendingConfirmation
  onCancel: () => void
  onConfirm: (targetStage: ApplicantStage, details: MoveDetails) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCancelRef = useRef(onCancel)
  const onConfirmRef = useRef(onConfirm)
  const finalizedRef = useRef(false)
  const [targetStage, setTargetStage] = useState<ApplicantStage>(confirmation.targetStage)
  const [rejectionReason, setRejectionReason] = useState('')
  const [rejectionMemo, setRejectionMemo] = useState('')
  const [overrideReason, setOverrideReason] = useState('')
  const [validationError, setValidationError] = useState('')
  const titleId = `confirm-stage-${confirmation.applicant.id}`
  onCancelRef.current = onCancel
  onConfirmRef.current = onConfirm

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const close = () => {
      if (!finalizedRef.current) {
        finalizedRef.current = true
        onCancelRef.current()
      }
    }
    if (!dialog.open) dialog.showModal()
    dialog.addEventListener('close', close)
    dialog.querySelector<HTMLButtonElement>('button')?.focus()
    return () => dialog.removeEventListener('close', close)
  }, [])

  const isRejection = targetStage === 'REJECTED'
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isRejection && !rejectionReason.trim()) {
      setValidationError('불합격 사유를 입력해 주세요.')
      return
    }
    if (confirmation.warnings?.length && !overrideReason.trim()) {
      setValidationError('미완료 업무를 확인한 진행 사유를 입력해 주세요.')
      return
    }
    finalizedRef.current = true
    onConfirmRef.current(targetStage, {
      correction: confirmation.correction,
      overrideReason: overrideReason.trim() || undefined,
      rejectionReason: rejectionReason.trim() || undefined,
      rejectionMemo: rejectionMemo.trim() || undefined,
    })
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.confirmationDialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        dialogRef.current?.close()
      }}
    >
      <form onSubmit={submit} noValidate>
        <h2 id={titleId}>{confirmation.correction ? '단계 정정 확인' : '단계 변경 확인'}</h2>
        <p>
          <strong>{confirmation.applicant.name}</strong>님을{' '}
          {stageLabel(confirmation.applicant.stage)}에서 {stageWithDirection(targetStage)}{' '}
          {confirmation.correction ? '정정' : '변경'}할까요?
        </p>
        {confirmation.correction && (
          <label>
            변경할 단계
            <NativeSelect
              aria-label="변경할 단계"
              value={targetStage}
              onChange={(event) => {
                setTargetStage(event.target.value as ApplicantStage)
                setValidationError('')
              }}
            >
              {STAGES.filter(({ code }) => code !== confirmation.applicant.stage).map(
                ({ code, label }) => (
                  <NativeSelectOption value={code} key={code}>
                    {label}
                  </NativeSelectOption>
                ),
              )}
            </NativeSelect>
          </label>
        )}
        {isRejection && (
          <>
            <label>
              불합격 사유
              <Input
                aria-label="불합격 사유"
                value={rejectionReason}
                required
                onChange={(event) => {
                  setRejectionReason(event.target.value)
                  setValidationError('')
                }}
              />
            </label>
            <label>
              추가 메모 (선택)
              <textarea
                aria-label="추가 메모 (선택)"
                value={rejectionMemo}
                onChange={(event) => setRejectionMemo(event.target.value)}
              />
            </label>
          </>
        )}
        {confirmation.warnings?.length ? (
          <>
            <ul>
              {confirmation.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
            <label>
              미완료 업무 확인 및 진행 사유
              <Input
                required
                value={overrideReason}
                onChange={(event) => setOverrideReason(event.target.value)}
              />
            </label>
          </>
        ) : null}
        {validationError && (
          <p className={styles.dialogError} role="alert">
            {validationError}
          </p>
        )}
        {confirmation.correction ? (
          <p className={styles.muted}>정정 내역은 기록에 남습니다.</p>
        ) : (
          // Only an end is hard to take back: the other moves can simply be made again.
          isTerminalStage(targetStage) && (
            <p className={styles.muted}>최종합격·불합격은 단계 정정으로만 되돌릴 수 있습니다.</p>
          )
        )}
        <div className={styles.dialogActions}>
          <Button type="button" variant="outline" onClick={() => dialogRef.current?.close()}>
            취소
          </Button>
          <Button type="submit" variant={isRejection ? 'destructive' : 'default'}>
            확인
          </Button>
        </div>
      </form>
    </dialog>
  )
}
