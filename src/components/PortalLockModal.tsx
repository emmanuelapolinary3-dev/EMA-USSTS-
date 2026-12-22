import React, { useEffect, useRef, useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, Check } from 'lucide-react';
import { Modal } from './Modal';
import { useApp } from '../contexts/AppContext';
import {
  ACCESS_ROLE_ORDER,
  ROLE_META,
  isPortalUnlocked,
  unlockPortal,
  verifyPortalKey,
  type AccessRole,
  type LockedPortal,
} from '../lib/accessControl';

interface PortalLockModalProps {
  open: boolean;
  portal: LockedPortal | null;
  onClose: () => void;
  onUnlocked: (portal: LockedPortal) => void;
}

export const PortalLockModal: React.FC<PortalLockModalProps> = ({
  open,
  portal,
  onClose,
  onUnlocked,
}) => {
  const { language, t } = useApp();
  const isSw = language === 'SW';
  const inputRef = useRef<HTMLInputElement>(null);

  const [value, setValue] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (open) {
      setValue('');
      setShowKey(false);
      setError('');
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [open, portal]);

  if (!portal) return null;

  const portalLabel =
    portal === 'head-portal'
      ? isSw
        ? 'Portal ya Mkuu wa Shule'
        : 'Head of School Portal'
      : isSw
        ? 'Academic Portal (Taaluma)'
        : 'Academic Portal';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) {
      setError(isSw ? 'Weka ufunguo wa siri kwanza.' : 'Please enter the secret key.');
      return;
    }
    setChecking(true);
    setError('');
    try {
      const ok = await verifyPortalKey(portal, value);
      if (!ok) {
        setError(
          isSw
            ? 'Ufunguo wa siri si sahihi. Jaribu tena.'
            : 'Incorrect secret key. Please try again.'
        );
        return;
      }
      unlockPortal(portal);
      onUnlocked(portal);
    } finally {
      setChecking(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isSw ? 'Ufunguo wa Siri Unahitajika' : 'Secret Key Required'}
      subtitle={portalLabel}
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            form="portal-lock-form"
            disabled={checking}
            className="inline-flex items-center gap-2 min-h-[40px] px-5 rounded-lg bg-gradient-to-r from-[#0F4C5C] to-[#0284C7] text-white text-sm font-semibold hover:brightness-110 cursor-pointer disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            <span>{isSw ? 'Fungua' : 'Unlock'}</span>
          </button>
        </>
      }
    >
      <form id="portal-lock-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F0F9FF] border border-[#BAE6FD]">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-[#1D4ED8] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <p className="text-xs sm:text-sm text-[#0F172A] leading-relaxed">
            {isSw
              ? `Ingiza ufunguo wa siri ili kufungua ${portalLabel}. Unaweza kuubadilisha wakati wowote kwenye Mipangilio.`
              : `Enter the secret key to unlock ${portalLabel}. You can change this key anytime in Settings.`}
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#334155] mb-1.5">
            {isSw ? 'Ufunguo wa Siri' : 'Secret Key'}
          </label>
          <div className="relative">
            <input
              ref={inputRef}
              type={showKey ? 'text' : 'password'}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError('');
              }}
              placeholder={isSw ? 'Andika ufunguo...' : 'Enter secret key...'}
              autoComplete="off"
              className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-[#CBD5E1] bg-white text-sm font-mono tracking-wider text-[#142024] focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              aria-label={showKey ? 'Hide key' : 'Show key'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#64748B] hover:bg-[#E7EFF1] cursor-pointer"
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-1.5 text-xs font-semibold text-[#B91C1C]">
              {error}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
};

interface RoleSwitcherModalProps {
  open: boolean;
  activeRole: AccessRole;
  onClose: () => void;
  onSelectRole: (role: AccessRole) => void;
}

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({
  open,
  activeRole,
  onClose,
  onSelectRole,
}) => {
  const { language, t } = useApp();
  const isSw = language === 'SW';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isSw ? 'Chagua Wajibu wa Mtumiaji' : 'Switch User Role'}
      subtitle={
        isSw
          ? 'Kila wajibu unaona icon zinazomhusu tu; Mkuu wa Shule na Taaluma wanaona vyote.'
          : 'Each role sees only its relevant icons; Head of School & Academic see everything.'
      }
      size="md"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] cursor-pointer"
        >
          {t.common.close}
        </button>
      }
    >
      <div className="space-y-2.5">
        {ACCESS_ROLE_ORDER.map((role) => {
          const meta = ROLE_META[role];
          const selected = activeRole === role;
          const needsLock = meta.requiresKey && !isPortalUnlocked(meta.requiresKey) && !selected;
          return (
            <button
              key={role}
              type="button"
              onClick={() => onSelectRole(role)}
              className={`w-full flex items-start justify-between gap-3 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                selected
                  ? 'border-[#0284C7] bg-[#E0F2FE]/60'
                  : 'border-[#CBD5E1] bg-white hover:border-[#0284C7]/50 hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#142024]">
                    {isSw ? meta.sw : meta.en}
                  </span>
                  {needsLock && (
                    <Lock className="w-3.5 h-3.5 text-[#B87014] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[#526369] mt-0.5 leading-snug">
                  {isSw ? meta.descSw : meta.descEn}
                </p>
              </div>
              {selected && (
                <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Modal>
  );
};
