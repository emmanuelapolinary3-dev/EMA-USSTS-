import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, KeyRound, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  ACCESS_ROLE_ORDER,
  ROLE_META,
  getActiveRole,
  isUsingDefaultKey,
  lockAllPortals,
  setActiveRole,
  subscribeAccessChange,
  updatePortalKey,
  type AccessRole,
  type LockedPortal,
} from '../lib/accessControl';

interface KeyEditorProps {
  portal: LockedPortal;
  label: string;
}

const PortalKeyEditor: React.FC<KeyEditorProps> = ({ portal, label }) => {
  const { language, notify } = useApp();
  const isSw = language === 'SW';
  const [currentKey, setCurrentKey] = useState('');
  const [newKey, setNewKey] = useState('');
  const [confirmKey, setConfirmKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [isDefault, setIsDefault] = useState(true);

  useEffect(() => {
    void isUsingDefaultKey(portal).then(setIsDefault);
  }, [portal]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentKey.trim() || !newKey.trim()) {
      notify(
        isSw ? 'Jaza ufunguo wa sasa na mpya.' : 'Fill in both current and new secret keys.',
        'error'
      );
      return;
    }
    if (newKey.trim() !== confirmKey.trim()) {
      notify(
        isSw ? 'Ufunguo mpya haujalingana.' : 'New secret keys do not match.',
        'error'
      );
      return;
    }

    setSaving(true);
    try {
      const res = await updatePortalKey(portal, currentKey, newKey);
      if (!res.ok) {
        if (res.reason === 'wrong_current') {
          notify(
            isSw ? 'Ufunguo wa sasa si sahihi.' : 'Current secret key is incorrect.',
            'error'
          );
        } else {
          notify(
            isSw ? 'Ufunguo mpya uwe na herufi/namba angalau 4.' : 'New key must be at least 4 characters.',
            'error'
          );
        }
        return;
      }
      setCurrentKey('');
      setNewKey('');
      setConfirmKey('');
      setIsDefault(false);
      lockAllPortals();
      notify(
        isSw
          ? `Ufunguo wa ${label} umebadilishwa.`
          : `${label} secret key updated.`,
        'success'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <KeyRound className="w-4 h-4 text-[#0F4C5C] shrink-0" />
          <h4 className="text-sm font-bold text-[#142024] truncate">{label}</h4>
        </div>
        {isDefault && (
          <span className="text-[11px] font-semibold text-[#B87014] shrink-0">
            {isSw ? 'Bado ni chaguo-msingi (USSTS)' : 'Still default (USSTS)'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          type="password"
          value={currentKey}
          onChange={(e) => setCurrentKey(e.target.value)}
          placeholder={isSw ? 'Ufunguo wa sasa' : 'Current key'}
          autoComplete="off"
          className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono outline-none focus:border-[#0284C7]"
        />
        <input
          type="password"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          placeholder={isSw ? 'Ufunguo mpya (4+)' : 'New key (4+)'}
          autoComplete="new-password"
          className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono outline-none focus:border-[#0284C7]"
        />
        <input
          type="password"
          value={confirmKey}
          onChange={(e) => setConfirmKey(e.target.value)}
          placeholder={isSw ? 'Thibitisha mpya' : 'Confirm new'}
          autoComplete="new-password"
          className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono outline-none focus:border-[#0284C7]"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
      >
        <Lock className="w-3.5 h-3.5" />
        <span>{isSw ? 'Badilisha Ufunguo' : 'Update Secret Key'}</span>
      </button>
    </form>
  );
};

export const AccessControlSettingsCard: React.FC = () => {
  const { language, notify, isSchoolOwner, serverRole } = useApp();
  const isSw = language === 'SW';
  const [role, setRole] = useState<AccessRole>(() => getActiveRole());

  const isAdmin = isSchoolOwner || serverRole === 'HEAD_OF_SCHOOL' || serverRole === 'ACADEMIC';

  useEffect(() => {
    return subscribeAccessChange(() => setRole(getActiveRole()));
  }, []);

  if (!isAdmin) return null;

  const handleRoleChange = (nextRole: AccessRole) => {
    setActiveRole(nextRole);
    setRole(nextRole);
    notify(
      isSw
        ? `Wajibu umebadilishwa kuwa: ${ROLE_META[nextRole].sw}`
        : `Role switched to: ${ROLE_META[nextRole].en}`,
      'success'
    );
  };

  const handleLockAll = () => {
    lockAllPortals();
    notify(
      isSw ? 'Portal zote za siri zimefungwa.' : 'Protected portals have been locked.',
      'info'
    );
  };

  return (
    <section className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#CBE7F0] text-[#0F4C5C] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#142024]">
              {isSw ? 'Wajibu wa Watumiaji na Funguo za Siri' : 'User Roles & Portal Secret Keys'}
            </h2>
            <p className="text-xs sm:text-sm text-[#526369] mt-0.5">
              {isSw
                ? 'Badilisha ufunguo wa siri wa Mkuu wa Shule na Academic Portal (chaguo-msingi la mwanzo ni USSTS).'
                : 'Manage secret keys for Head of School & Academic Portals (initial default key is USSTS).'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLockAll}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[#C7D4D8] bg-[#F8FAFC] hover:bg-[#E7EFF1] text-[#142024] text-xs font-semibold cursor-pointer self-start sm:self-auto"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{isSw ? 'Funga Portal Sasa' : 'Lock Portals Now'}</span>
        </button>
      </div>

      {/* Role Picker */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold text-[#334155] mb-2">
          <Users className="w-3.5 h-3.5 text-[#0F4C5C]" />
          <span>{isSw ? 'Wajibu wa Sasa Kwenye Kifaa Hiki' : 'Active Role Mode on This Device'}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {ACCESS_ROLE_ORDER.map((item) => {
            const meta = ROLE_META[item];
            const active = role === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => handleRoleChange(item)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#0F4C5C] bg-[#CBE7F0]/45 text-[#0F4C5C]'
                    : 'border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#142024]'
                }`}
              >
                <div className="text-sm font-bold">{isSw ? meta.sw : meta.en}</div>
                <div className="text-[11px] text-[#526369] mt-0.5 leading-snug">
                  {isSw ? meta.descSw : meta.descEn}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Independent Secret Key Editors */}
      <div className="space-y-3">
        <PortalKeyEditor
          portal="head-portal"
          label={isSw ? 'Portal ya Mkuu wa Shule' : 'Head of School Portal'}
        />
        <PortalKeyEditor
          portal="academic-portal"
          label={isSw ? 'Academic Portal (Taaluma)' : 'Academic Portal'}
        />
      </div>
    </section>
  );
};
