import React, { useState } from 'react';
import { Download, Share, SquarePlus, WifiOff, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useApp } from '../contexts/AppContext';
import { Modal } from './Modal';
import { AppIconBadge, EXTRA_ICON_GRADIENTS } from './AppIconBadge';

export const PWAInstallButton: React.FC<{ variant?: 'sidebar' | 'card' | 'compact' }> = ({
  variant = 'sidebar',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useApp();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="inline-flex items-center gap-2 text-sm text-[#0F4C5C] font-medium">
          <CheckCircle2 className="w-4 h-4" />
          <span>{t.settings.pwaAlreadyInstalled}</span>
        </div>
      );
    }
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (!isInstallable && !isIOS) {
    return null;
  }

  const label = isInstallable ? t.app.installApp : t.app.installIOS;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'compact'
            ? 'inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#CBE7F0] text-[#0F4C5C] text-xs font-semibold hover:bg-[#b5dce8] transition-colors whitespace-nowrap shrink-0 cursor-pointer'
            : variant === 'card'
              ? 'inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0F4C5C] text-white text-sm font-medium hover:bg-[#0B3A46] transition-colors whitespace-nowrap cursor-pointer'
              : 'w-full flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 rounded-lg bg-[#CBE7F0]/60 text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0] transition-colors whitespace-nowrap cursor-pointer'
        }
      >
        {isInstallable ? <Download className="w-4 h-4 shrink-0" /> : <Share className="w-4 h-4 shrink-0" />}
        <span>{label}</span>
      </button>

      <Modal
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title={t.app.iosGuideTitle}
        size="sm"
        footer={
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F4C5C] text-white text-sm font-medium hover:bg-[#0B3A46] transition-colors cursor-pointer"
          >
            {t.common.close}
          </button>
        }
      >
        <ol className="space-y-3 text-sm text-[#142024]">
          <li className="flex items-start gap-3">
            <AppIconBadge
              icon={Share}
              gradient={EXTRA_ICON_GRADIENTS.iosShare}
              size="md"
              className="mt-0.5"
            />
            <span className="leading-snug pt-1">
              <span className="font-semibold mr-1">1.</span>
              {t.app.iosGuideStep1}
            </span>
          </li>
          <li className="flex items-start gap-3">
            <AppIconBadge
              icon={SquarePlus}
              gradient={EXTRA_ICON_GRADIENTS.iosAdd}
              size="md"
              className="mt-0.5"
            />
            <span className="leading-snug pt-1">
              <span className="font-semibold mr-1">2.</span>
              {t.app.iosGuideStep2}
            </span>
          </li>
        </ol>
      </Modal>
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useApp();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 right-4 md:right-auto z-50 flex items-center gap-2 rounded-lg bg-[#B87014] px-3.5 py-2.5 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{t.app.offlineBanner}</span>
    </div>
  );
};

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((toast) => {
        const style =
          toast.tone === 'error'
            ? 'bg-[#9E2A2B] text-white'
            : toast.tone === 'info'
              ? 'bg-[#0F4C5C] text-white'
              : 'bg-[#142024] text-white';
        const Icon =
          toast.tone === 'error'
            ? AlertCircle
            : toast.tone === 'info'
              ? Info
              : CheckCircle2;

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-center gap-2.5 px-4 py-3 rounded-lg shadow-lg text-sm ${style}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Close"
              className="p-1 rounded hover:bg-white/15 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
