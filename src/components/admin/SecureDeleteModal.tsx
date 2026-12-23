import { useState, useEffect } from 'react'
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { auth } from '../../lib/firebase'
import { secureDeleteRecord } from '../../lib/r2Client'
import { useAuth } from '../../contexts/AuthContext'
import { ShieldAlert, Lock, Trash2, X, Loader, CheckCircle2 } from 'lucide-react'
import { showToast } from '../../lib/toast'

interface SecureDeleteModalProps {
  isOpen: boolean
  onClose: () => void
  onDeleted: (docId: string) => void
  collectionName: string
  docId: string
  recordTitle: string
  recordSubtitle?: string
  itemTypeLabel: string
}

export default function SecureDeleteModal({
  isOpen,
  onClose,
  onDeleted,
  collectionName,
  docId,
  recordTitle,
  recordSubtitle,
  itemTypeLabel,
}: SecureDeleteModalProps) {
  const { user, isAdmin } = useAuth()
  const [step, setStep] = useState<'reauth' | 'confirm'>('reauth')
  const [password, setPassword] = useState('')
  const [confirmText, setConfirmText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setStep('reauth')
      setPassword('')
      setConfirmText('')
      setError('')
      setBusy(false)
    }
  }, [isOpen, docId])

  if (!isOpen || !isAdmin || !user) return null

  const handleReauth = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const currentUser = auth.currentUser
    if (!currentUser || !currentUser.email) {
      setError('No authenticated admin email session found.')
      return
    }
    if (!password) {
      setError('Please enter your current Firebase admin password.')
      return
    }

    setBusy(true)
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, password)
      await reauthenticateWithCredential(currentUser, credential)
      await currentUser.getIdToken(true)
      setPassword('')
      setStep('confirm')
    } catch (err) {
      const code = (err as { code?: string } | null)?.code || ''
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setError('Incorrect password. Deletion access denied.')
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a few minutes and try again.')
      } else if (code === 'auth/multi-factor-auth-required') {
        setError('Multi-factor verification is required for this account before deletion.')
      } else {
        setError('Reauthentication failed. Please verify your password and try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  const handleFinalDelete = async (e: React.FormEvent) => {
    e.preventDefault()
    if (confirmText.trim() !== 'DELETE') {
      setError('Type DELETE exactly to enable permanent deletion.')
      return
    }

    setError('')
    setBusy(true)
    try {
      await secureDeleteRecord({
        collection: collectionName,
        docId,
        confirmationText: 'DELETE',
      })
      showToast(`${itemTypeLabel} permanently deleted (audit logged).`, 'success')
      onDeleted(docId)
      onClose()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not delete record.'
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Secure Delete Confirmation">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-red-200 dark:border-red-900/50">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close modal"
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 flex items-center justify-center flex-shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0B1736] dark:text-white font-['Poppins']">
              Secure Delete — {itemTypeLabel}
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-slate-400">
              {step === 'reauth'
                ? 'Step 1 of 2: Verify your admin password'
                : 'Step 2 of 2: Final permanent confirmation'}
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 text-xs mb-4">
          <div className="font-bold text-[#0B1736] dark:text-white truncate">{recordTitle}</div>
          {recordSubtitle && (
            <div className="text-gray-600 dark:text-slate-300 truncate mt-0.5">{recordSubtitle}</div>
          )}
          <div className="text-[10px] text-gray-400 mt-1">
            Collection: {collectionName} · ID: {docId}
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-medium">
            {error}
          </div>
        )}

        {step === 'reauth' ? (
          <form onSubmit={handleReauth} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-gray-700 dark:text-slate-300 mb-1">
                Admin Account
              </label>
              <input
                type="text"
                readOnly
                value={user.email || ''}
                className="input-field text-xs py-2 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="secure-delete-password"
                className="block font-semibold text-gray-700 dark:text-slate-300 mb-1"
              >
                Re-enter Current Password *
              </label>
              <div className="relative">
                <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="secure-delete-password"
                  type="password"
                  required
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your Firebase admin password"
                  className="input-field !pl-9 text-xs py-2 dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-1">
                A fresh login (under 5 minutes old) is verified on the server before deletion.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs px-4 py-2"
              >
                Cancel
              </button>
              <button type="submit" disabled={busy} className="btn btn-primary text-xs px-4 py-2 gap-1.5">
                {busy ? <Loader size={14} className="animate-spin" /> : <Lock size={14} />}
                {busy ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleFinalDelete} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 size={15} className="flex-shrink-0" />
              <span>Admin identity verified.</span>
            </div>

            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200">
              <strong>Permanent Action:</strong> This will permanently delete only this{' '}
              {itemTypeLabel.toLowerCase()} record and write an audit log entry. It cannot be undone.
            </div>

            <div>
              <label
                htmlFor="secure-delete-confirm-input"
                className="block font-semibold text-gray-700 dark:text-slate-300 mb-1"
              >
                Type <span className="font-mono font-black text-red-600">DELETE</span> to confirm *
              </label>
              <input
                id="secure-delete-confirm-input"
                type="text"
                autoFocus
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type DELETE"
                className="input-field text-xs py-2 font-mono dark:bg-slate-800 dark:border-slate-700 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="btn bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-300 text-xs px-4 py-2"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || confirmText.trim() !== 'DELETE'}
                className="btn bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs px-4 py-2 gap-1.5"
              >
                {busy ? <Loader size={14} className="animate-spin" /> : <Trash2 size={14} />}
                {busy ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
