import * as AlertDialog from '@radix-ui/react-alert-dialog'

export default function ConfirmDialog({ trigger, title, description, confirmLabel = 'Confirm', onConfirm, danger = false }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="dialog-overlay" />
        <AlertDialog.Content className="confirm-dialog">
          <AlertDialog.Title className="confirm-title">{title}</AlertDialog.Title>
          <AlertDialog.Description className="confirm-description">{description}</AlertDialog.Description>
          <div className="confirm-actions">
            <AlertDialog.Cancel asChild><button className="soft-button">Cancel</button></AlertDialog.Cancel>
            <AlertDialog.Action asChild><button className={`confirm-action ${danger ? 'danger' : ''}`} onClick={onConfirm}>{confirmLabel}</button></AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}