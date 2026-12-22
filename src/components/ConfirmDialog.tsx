import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { useApp } from '../contexts/AppContext';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title?: string;
  message: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary' | 'secondary';
  loading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  tone = 'danger',
  loading = false,
}) => {
  const { t } = useApp();

  const btnClass =
    tone === 'danger'
      ? 'bg-[#9E2A2B] hover:bg-[#7E2122] text-white'
      : tone === 'secondary'
        ? 'bg-[#B87014] hover:bg-[#965A0E] text-white'
        : 'bg-[#0F4C5C] hover:bg-[#0B3A46] text-white';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title || t.common.confirmDeleteTitle}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#C7D4D8] bg-white text-[#142024] text-sm font-medium hover:bg-[#E7EFF1] transition-colors cursor-pointer disabled:opacity-50"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 ${btnClass}`}
          >
            {loading ? t.common.saving : confirmLabel || t.common.confirm}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center ${
            tone === 'danger'
              ? 'bg-[#FCDAD9] text-[#9E2A2B]'
              : tone === 'secondary'
                ? 'bg-[#FDE7C6] text-[#B87014]'
                : 'bg-[#CBE7F0] text-[#0F4C5C]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#142024] leading-relaxed pt-1.5">{message}</p>
      </div>
    </Modal>
  );
};
