import React, { useMemo, useState } from 'react';
import {
  Users,
  UserPlus,
  Copy,
  Check,
  ShieldCheck,
  Trash2,
  Ban,
  RotateCcw,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Building2,
  Link2,
  Share2,
  Pencil,
  PauseCircle,
  PlayCircle,
  Globe,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';
import {
  ACCESS_ROLE_ORDER,
  ROLE_META,
  formatRolesLabel,
  isAdminRoles,
  normalizeRoles,
  primaryRoleFromRoles,
  type AccessRole,
} from '../lib/accessControl';
import {
  approveJoinRequest,
  buildInviteUrl,
  createSchoolInvite,
  deleteJoinRequest,
  deleteSchoolInvite,
  ensureSharedSchoolSetup,
  getInviteBaseUrl,
  isPreviewHost,
  normalizeJoinCode,
  rejectJoinRequest,
  removeSchoolMember,
  setInviteBaseUrl,
  submitJoinRequestByCode,
  toggleSchoolInviteActive,
  updateSharedSchoolCode,
  upsertSchoolMember,
  type SchoolInvite,
  type SchoolJoinRequest,
  type SchoolMember,
  type SelfRequestRole,
} from '../lib/schoolMembership';

const JOIN_ROLE_OPTIONS: readonly SelfRequestRole[] = [
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'PARENT_STUDENT',
];

function toggleArrayItem<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export const JoinSchoolCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { user, language, notify, refreshMembership, membership, isSchoolOwner } = useApp();
  const isSw = language === 'SW';

  const [joinCode, setJoinCode] = useState('');
  const [requestedRole, setRequestedRole] = useState<SelfRequestRole>('SUBJECT_TEACHER');
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [sentSchoolName, setSentSchoolName] = useState('');

  if (!isSchoolOwner && membership) return null;

  const handleRequestJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !user.email) return;
    const cleanCode = normalizeJoinCode(joinCode);
    if (cleanCode.length < 3) {
      notify(
        isSw
          ? 'Weka msimbo sahihi wa shule (angalau herufi 3).'
          : 'Enter a valid school join code (min 3 characters).',
        'error'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitJoinRequestByCode({
        joinCode: cleanCode,
        requesterUid: user.uid,
        email: user.email,
        displayName: user.displayName || user.email.split('@')[0] || 'User',
        requestedRole,
      });
      if (!res.ok) {
        notify(
          isSw
            ? 'Msimbo wa shule haujapatikana au umezimwa.'
            : 'School join code not found or inactive.',
          'error'
        );
        return;
      }
      setSentSchoolName(res.schoolName);
      setJoinCode('');
      notify(
        isSw
          ? `Ombi limetumwa kwenda ${res.schoolName}. Subiri Mkuu wa Shule akubali.`
          : `Request sent to ${res.schoolName}. Waiting for Head of School approval.`,
        'success'
      );
    } catch {
      notify(
        isSw ? 'Imeshindwa kutuma ombi la kujiunga.' : 'Could not send join request.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    try {
      await refreshMembership();
      notify(isSw ? 'Hali ya uanachama imekaguliwa.' : 'Membership status refreshed.', 'info');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      className={
        compact
          ? 'p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] space-y-3'
          : 'bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-4'
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#DBEAFE] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#142024]">
              {isSw ? 'Jiunge na Shule kwa Msimbo' : 'Join a School by Code'}
            </h3>
            <p className="text-xs text-[#526369] mt-0.5">
              {isSw
                ? 'Umepewa link au msimbo wa shule? Bonyeza link moja kwa moja au weka msimbo hapa.'
                : 'Got a direct invite link or school code? Open the link or enter the code here.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={checking}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#C7D4D8] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#142024] cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
          <span>{isSw ? 'Kagua' : 'Refresh'}</span>
        </button>
      </div>

      {sentSchoolName && (
        <div className="p-3 rounded-lg bg-[#DCFCE7] border border-[#86EFAC] text-xs font-semibold text-[#166534]">
          {isSw
            ? `Ombi lako la kujiunga na "${sentSchoolName}" limetumwa. Mkuu wa Shule akishakubali, bonyeza "Kagua".`
            : `Your request to join "${sentSchoolName}" was sent. Once approved, click "Refresh".`}
        </div>
      )}

      <form onSubmit={handleRequestJoin} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          type="text"
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          placeholder={isSw ? 'Msimbo (mf. USSTS)' : 'Code (e.g. USSTS)'}
          maxLength={24}
          className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm font-mono uppercase outline-none focus:border-[#0284C7]"
        />
        <select
          value={requestedRole}
          onChange={(e) => setRequestedRole(e.target.value as SelfRequestRole)}
          className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm outline-none focus:border-[#0284C7]"
        >
          {JOIN_ROLE_OPTIONS.map((role) => (
            <option key={role} value={role}>
              {isSw ? ROLE_META[role].sw : ROLE_META[role].en}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          <UserPlus className="w-4 h-4" />
          <span>{submitting ? (isSw ? 'Inatuma...' : 'Sending...') : isSw ? 'Tuma Ombi' : 'Send Request'}</span>
        </button>
      </form>
    </div>
  );
};

interface RoleScopePickerProps {
  isSw: boolean;
  assignableRoles: readonly AccessRole[];
  selectedRoles: AccessRole[];
  onChangeRoles: (roles: AccessRole[]) => void;
  selectedClassId: string;
  onChangeClassId: (id: string) => void;
  selectedStream: string;
  onChangeStream: (stream: string) => void;
  selectedSubjectCodes: string[];
  onChangeSubjectCodes: (codes: string[]) => void;
  classes: Array<{ id: string; name: string; stream?: string }>;
  subjects: Array<{ id: string; code: string; name: string }>;
  students: Array<{ classId: string; stream?: string }>;
}

const RoleScopePicker: React.FC<RoleScopePickerProps> = ({
  isSw,
  assignableRoles,
  selectedRoles,
  onChangeRoles,
  selectedClassId,
  onChangeClassId,
  selectedStream,
  onChangeStream,
  selectedSubjectCodes,
  onChangeSubjectCodes,
  classes,
  subjects,
  students,
}) => {
  const [customSubjectCode, setCustomSubjectCode] = useState('');
  const needsClass = selectedRoles.includes('CLASS_TEACHER');
  const needsSubject = selectedRoles.includes('SUBJECT_TEACHER');

  const availableStreams = useMemo(() => {
    const set = new Set<string>();
    const cls = classes.find((c) => c.id === selectedClassId);
    if (cls?.stream) set.add(cls.stream);
    for (const s of students) {
      if (s.classId === selectedClassId && s.stream) set.add(s.stream);
    }
    return Array.from(set).sort();
  }, [classes, students, selectedClassId]);

  const uniqueSubjectCodes = useMemo(() => {
    const map = new Map<string, string>();
    for (const sub of subjects) {
      const upper = sub.code.toUpperCase();
      if (!map.has(upper)) map.set(upper, sub.name);
    }
    return Array.from(map.entries()).map(([code, name]) => ({ code, name }));
  }, [subjects]);

  const handleToggleRole = (role: AccessRole) => {
    const next = toggleArrayItem(selectedRoles, role);
    if (next.length === 0) return; // keep at least one role
    onChangeRoles(next);
  };

  const handleAddCustomCode = () => {
    const clean = customSubjectCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);
    if (!clean) return;
    if (!selectedSubjectCodes.includes(clean)) {
      onChangeSubjectCodes([...selectedSubjectCodes, clean]);
    }
    setCustomSubjectCode('');
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#475569] mb-1.5">
          {isSw ? 'Chagua Wajibu (Unaweza kuchagua zaidi ya mmoja)' : 'Select Role(s) (Multi-role supported)'}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {assignableRoles.map((role) => {
            const active = selectedRoles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => handleToggleRole(role)}
                className={`min-h-[34px] px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                    : 'bg-white border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]'
                }`}
              >
                {active ? '✓ ' : ''}
                {isSw ? ROLE_META[role].sw : ROLE_META[role].en}
              </button>
            );
          })}
        </div>
      </div>

      {needsClass && (
        <div className="p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-[#1E40AF] mb-1">
              {isSw ? 'Darasa analosimamia (Mwalimu wa Darasa)' : 'Assigned Class (Class Teacher)'}
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => {
                onChangeClassId(e.target.value);
                onChangeStream('');
              }}
              className="w-full min-h-[38px] px-2.5 rounded-lg border border-[#93C5FD] bg-white text-xs font-semibold"
            >
              <option value="">{isSw ? '— Chagua darasa —' : '— Select class —'}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.stream ? ` ${c.stream}` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#1E40AF] mb-1">
              {isSw ? 'Mkondo (hiari)' : 'Stream (optional)'}
            </label>
            <select
              value={selectedStream}
              onChange={(e) => onChangeStream(e.target.value)}
              disabled={!selectedClassId}
              className="w-full min-h-[38px] px-2.5 rounded-lg border border-[#93C5FD] bg-white text-xs font-semibold disabled:opacity-60"
            >
              <option value="">{isSw ? 'Mikondo yote ya darasa' : 'All streams in class'}</option>
              {availableStreams.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {needsSubject && (
        <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] space-y-2">
          <div className="text-[11px] font-bold text-[#166534]">
            {isSw
              ? 'Somo / Masomo anayofundisha (Mwalimu wa Somo)'
              : 'Assigned Subject(s) (Subject Teacher)'}
          </div>
          {uniqueSubjectCodes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {uniqueSubjectCodes.map((sub) => {
                const active = selectedSubjectCodes.includes(sub.code);
                return (
                  <button
                    key={sub.code}
                    type="button"
                    onClick={() =>
                      onChangeSubjectCodes(toggleArrayItem(selectedSubjectCodes, sub.code))
                    }
                    className={`min-h-[30px] px-2.5 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      active
                        ? 'bg-[#15803D] border-[#15803D] text-white'
                        : 'bg-white border-[#86EFAC] text-[#14532D] hover:bg-[#DCFCE7]'
                    }`}
                  >
                    <span className="font-mono">{sub.code}</span> · {sub.name}
                  </button>
                );
              })}
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customSubjectCode}
              onChange={(e) => setCustomSubjectCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomCode();
                }
              }}
              placeholder={isSw ? 'Ongeza kodi ya somo (mf. MATH)' : 'Add subject code (e.g. MATH)'}
              maxLength={12}
              className="flex-1 min-h-[34px] px-2.5 rounded-md border border-[#86EFAC] bg-white text-xs font-mono uppercase"
            />
            <button
              type="button"
              onClick={handleAddCustomCode}
              className="min-h-[34px] px-3 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
            >
              {isSw ? 'Ongeza' : 'Add'}
            </button>
          </div>
          {selectedSubjectCodes.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {selectedSubjectCodes.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() =>
                    onChangeSubjectCodes(selectedSubjectCodes.filter((c) => c !== code))
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] text-[11px] font-mono font-bold cursor-pointer hover:bg-[#BBF7D0]"
                >
                  {code} ×
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const SchoolMembersSettingsCard: React.FC = () => {
  const {
    user,
    schoolId,
    isSchoolOwner,
    membership,
    serverRoles,
    sharedSchool,
    schoolMembers,
    schoolInvites,
    joinRequests,
    classes,
    subjects,
    students,
    profile,
    language,
    notify,
  } = useApp();
  const isSw = language === 'SW';
  const schoolName = profile?.schoolName || 'EMA School';
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const isHead = isSchoolOwner || serverRoles.includes('HEAD_OF_SCHOOL');

  const [enabling, setEnabling] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');
  const [savingCode, setSavingCode] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  // Direct Invite Link Builder state
  const [inviteLabel, setInviteLabel] = useState('');
  const [inviteRoles, setInviteRoles] = useState<AccessRole[]>(['SUBJECT_TEACHER']);
  const [inviteClassId, setInviteClassId] = useState('');
  const [inviteStream, setInviteStream] = useState('');
  const [inviteSubjectCodes, setInviteSubjectCodes] = useState<string[]>([]);
  const [inviteMaxUses, setInviteMaxUses] = useState(1);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [lastCreatedToken, setLastCreatedToken] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState<string>(() => getInviteBaseUrl());
  const [baseUrlDraft, setBaseUrlDraft] = useState<string>(() => getInviteBaseUrl());
  const [baseUrlError, setBaseUrlError] = useState('');

  const activeBaseUrl = useMemo(() => {
    if (customBaseUrl) return customBaseUrl;
    if (typeof window !== 'undefined') return window.location.origin;
    return '';
  }, [customBaseUrl]);
  const usingPreviewLink = isPreviewHost(activeBaseUrl);
  const lastCreatedUrl = useMemo(() => {
    if (!lastCreatedToken || !schoolId) return '';
    return buildInviteUrl(schoolId, lastCreatedToken, customBaseUrl);
  }, [lastCreatedToken, schoolId, customBaseUrl]);

  // Add Member by Email state
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRoles, setMemberRoles] = useState<AccessRole[]>(['SUBJECT_TEACHER']);
  const [memberClassId, setMemberClassId] = useState('');
  const [memberStream, setMemberStream] = useState('');
  const [memberSubjectCodes, setMemberSubjectCodes] = useState<string[]>([]);
  const [savingMember, setSavingMember] = useState(false);

  // Edit Existing Member modal state
  const [editingMember, setEditingMember] = useState<SchoolMember | null>(null);
  const [editRoles, setEditRoles] = useState<AccessRole[]>(['SUBJECT_TEACHER']);
  const [editClassId, setEditClassId] = useState('');
  const [editStream, setEditStream] = useState('');
  const [editSubjectCodes, setEditSubjectCodes] = useState<string[]>([]);
  const [updatingMember, setUpdatingMember] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SchoolMember | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [requestRoleMap, setRequestRoleMap] = useState<Record<string, AccessRole>>({});

  const pendingRequests = useMemo(
    () => joinRequests.filter((r) => r.status === 'PENDING'),
    [joinRequests]
  );

  const assignableRoles: readonly AccessRole[] = useMemo(
    () =>
      isHead ? ACCESS_ROLE_ORDER : ACCESS_ROLE_ORDER.filter((r) => r !== 'HEAD_OF_SCHOOL'),
    [isHead]
  );

  const classNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of classes) {
      map.set(c.id, `${c.name}${c.stream ? ` ${c.stream}` : ''}`);
    }
    return map;
  }, [classes]);

  if (!isAdmin && membership) {
    return (
      <section className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-bold text-emerald-950">
            {isSw
              ? 'Umeunganishwa kwenye Mfumo wa Pamoja wa Shule'
              : 'Connected to Shared School Workspace'}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-800 mt-1">
            {isSw
              ? `Shule: ${membership.schoolName || schoolName} · Wajibu wako: ${formatRolesLabel(serverRoles, language)}`
              : `School: ${membership.schoolName || schoolName} · Your role(s): ${formatRolesLabel(serverRoles, language)}`}
          </p>
        </div>
      </section>
    );
  }

  const copyText = async (text: string, key: string, msgSw: string, msgEn: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(''), 1800);
      notify(isSw ? msgSw : msgEn, 'success');
    } catch {
      notify(isSw ? 'Imeshindwa kunakili.' : 'Failed to copy.', 'error');
    }
  };

  const shareInviteLink = async (url: string, label: string) => {
    const shareText = isSw
      ? `${schoolName} — Mfumo wa Usimamizi wa Shule (${label}).\nFungua link hii na uingie moja kwa moja kwa Gmail yako:\n${url}`
      : `${schoolName} — School Management System (${label}).\nOpen this link to join directly with your Gmail:\n${url}`;

    const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
    if (typeof nav.share === 'function') {
      try {
        await nav.share({ title: `${schoolName} (${label})`, text: shareText, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    await copyText(shareText, `share-${url}`, 'Ujumbe wa mwaliko umenakiliwa!', 'Invite message copied!');
  };

  const handleSaveBaseUrl = () => {
    const res = setInviteBaseUrl(baseUrlDraft);
    if (!res.ok) {
      const msg = isSw
        ? 'Anwani lazima iwe tovuti kamili yenye nukta (mf. https://emaussts.co.tz). Jina pekee kama "EMA USSTS" haliwezi kufungua mfumo kwenye simu ya mwalimu.'
        : 'Enter a real website address with a domain (e.g. https://emaussts.co.tz). A plain name like "EMA USSTS" cannot open the app on a teacher phone.';
      setBaseUrlError(msg);
      notify(
        isSw
          ? 'Weka anwani sahihi ya tovuti (mf. https://emaussts.co.tz).'
          : 'Enter a valid website address (e.g. https://emaussts.co.tz).',
        'error'
      );
      return;
    }
    setBaseUrlError('');
    setCustomBaseUrl(res.baseUrl);
    setBaseUrlDraft(res.baseUrl);
    notify(
      res.baseUrl
        ? isSw
          ? `Anwani ya mfumo imehifadhiwa: ${res.baseUrl}`
          : `System URL saved: ${res.baseUrl}`
        : isSw
          ? 'Link zitarudi kutumia anwani ya sasa ya mfumo.'
          : 'Links will use the current browser address.',
      'success'
    );
  };

  const handleResetBaseUrl = () => {
    setInviteBaseUrl('');
    setBaseUrlError('');
    setCustomBaseUrl('');
    setBaseUrlDraft('');
    notify(
      isSw
        ? 'Link zimerudi kutumia anwani ya sasa ya mfumo.'
        : 'Links reset to the current browser address.',
      'info'
    );
  };

  const handleEnableShared = async () => {
    if (!user?.uid || !user.email) return;
    setEnabling(true);
    try {
      const created = await ensureSharedSchoolSetup({
        ownerUid: user.uid,
        ownerEmail: user.email,
        schoolName,
        preferredJoinCode: profile?.schoolShortName || 'USSTS',
      });
      setCodeDraft(created.joinCode);
      notify(
        isSw
          ? `Mfumo wa pamoja umewashwa! Msimbo wa shule ni: ${created.joinCode}`
          : `Shared school enabled! Your join code is: ${created.joinCode}`,
        'success'
      );
    } catch {
      notify(
        isSw ? 'Imeshindwa kuwasha mfumo wa pamoja.' : 'Failed to enable shared school system.',
        'error'
      );
    } finally {
      setEnabling(false);
    }
  };

  const handleUpdateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId || !sharedSchool) return;
    setSavingCode(true);
    try {
      const res = await updateSharedSchoolCode({
        schoolId,
        oldCode: sharedSchool.joinCode,
        newCode: codeDraft,
        schoolName,
      });
      if (!res.ok) {
        notify(
          res.reason === 'taken'
            ? isSw
              ? 'Msimbo huu tayari unatumiwa na shule nyingine.'
              : 'That join code is already used by another school.'
            : isSw
              ? 'Msimbo uwe na herufi/namba 3 hadi 24.'
              : 'Join code must be 3 to 24 characters.',
          'error'
        );
        return;
      }
      setCodeDraft('');
      notify(
        isSw ? `Msimbo mpya ni: ${res.joinCode}` : `Updated join code to: ${res.joinCode}`,
        'success'
      );
    } catch {
      notify(isSw ? 'Imeshindwa kubadili msimbo.' : 'Failed to update join code.', 'error');
    } finally {
      setSavingCode(false);
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !schoolId) return;
    if (inviteRoles.length === 0) {
      notify(isSw ? 'Chagua angalau wajibu mmoja.' : 'Pick at least one role.', 'error');
      return;
    }
    setCreatingInvite(true);
    try {
      const { invite } = await createSchoolInvite({
        schoolId,
        schoolName,
        createdByUid: user.uid,
        label: inviteLabel.trim() || formatRolesLabel(inviteRoles, language),
        roles: inviteRoles,
        assignedClassId: inviteRoles.includes('CLASS_TEACHER') ? inviteClassId : '',
        assignedStream: inviteRoles.includes('CLASS_TEACHER') ? inviteStream : '',
        assignedSubjectCodes: inviteRoles.includes('SUBJECT_TEACHER') ? inviteSubjectCodes : [],
        maxUses: inviteMaxUses,
      });
      setLastCreatedToken(invite.token);
      setInviteLabel('');
      notify(
        isSw
          ? 'Link ya kujiunga imetengenezwa! Unaweza kuinakili au kuituma kwa mwalimu.'
          : 'Invite link created! Copy or share it directly with the teacher.',
        'success'
      );
    } catch (error) {
      console.error('createSchoolInvite error:', error);
      notify(isSw ? 'Imeshindwa kutengeneza link.' : 'Failed to create invite link.', 'error');
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleToggleInvite = async (inv: SchoolInvite) => {
    if (!schoolId) return;
    try {
      await toggleSchoolInviteActive({ schoolId, token: inv.token, active: !inv.active });
      notify(
        !inv.active
          ? isSw
            ? 'Link imewashwa tena.'
            : 'Invite link reactivated.'
          : isSw
            ? 'Link imezimwa.'
            : 'Invite link paused.',
        'info'
      );
    } catch {
      notify(isSw ? 'Imeshindwa kubadili hali ya link.' : 'Failed to update invite link.', 'error');
    }
  };

  const handleDeleteInvite = async (inv: SchoolInvite) => {
    if (!schoolId) return;
    try {
      await deleteSchoolInvite({ schoolId, token: inv.token });
      notify(isSw ? 'Link imefutwa.' : 'Invite link deleted.', 'info');
    } catch {
      notify(isSw ? 'Imeshindwa kufuta link.' : 'Failed to delete invite link.', 'error');
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !schoolId) return;
    const cleanEmail = memberEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      notify(isSw ? 'Weka anwani sahihi ya Gmail.' : 'Enter a valid Gmail address.', 'error');
      return;
    }
    setSavingMember(true);
    try {
      const existing = schoolMembers.find((m) => m.email === cleanEmail);
      const roles = normalizeRoles(primaryRoleFromRoles(memberRoles), memberRoles);
      await upsertSchoolMember({
        schoolId,
        schoolName,
        addedByUid: user.uid,
        email: cleanEmail,
        displayName: memberName.trim() || cleanEmail.split('@')[0],
        role: primaryRoleFromRoles(roles),
        roles,
        status: 'ACTIVE',
        assignedClassId: roles.includes('CLASS_TEACHER') ? memberClassId : '',
        assignedStream: roles.includes('CLASS_TEACHER') ? memberStream : '',
        assignedSubjectCodes: roles.includes('SUBJECT_TEACHER') ? memberSubjectCodes : [],
        isExisting: Boolean(existing),
      });
      setMemberEmail('');
      setMemberName('');
      setMemberClassId('');
      setMemberStream('');
      setMemberSubjectCodes([]);
      notify(
        isSw
          ? `Imeongezwa: ${cleanEmail} (${formatRolesLabel(roles, language)})`
          : `Saved: ${cleanEmail} (${formatRolesLabel(roles, language)})`,
        'success'
      );
    } catch {
      notify(isSw ? 'Imeshindwa kuhifadhi mwanachama.' : 'Failed to save member.', 'error');
    } finally {
      setSavingMember(false);
    }
  };

  const openEditMember = (member: SchoolMember) => {
    const roles = normalizeRoles(member.role, member.roles);
    setEditingMember(member);
    setEditRoles(roles);
    setEditClassId(member.assignedClassId || '');
    setEditStream(member.assignedStream || '');
    setEditSubjectCodes(member.assignedSubjectCodes || []);
  };

  const handleSaveEditMember = async () => {
    if (!user?.uid || !schoolId || !editingMember) return;
    setUpdatingMember(true);
    try {
      const roles = normalizeRoles(primaryRoleFromRoles(editRoles), editRoles);
      await upsertSchoolMember({
        schoolId,
        schoolName,
        addedByUid: user.uid,
        email: editingMember.email,
        displayName: editingMember.displayName,
        role: primaryRoleFromRoles(roles),
        roles,
        status: editingMember.status,
        assignedClassId: roles.includes('CLASS_TEACHER') ? editClassId : '',
        assignedStream: roles.includes('CLASS_TEACHER') ? editStream : '',
        assignedSubjectCodes: roles.includes('SUBJECT_TEACHER') ? editSubjectCodes : [],
        isExisting: true,
      });
      setEditingMember(null);
      notify(
        isSw
          ? `Wajibu wa ${editingMember.displayName} umesasishwa.`
          : `Updated role & scope for ${editingMember.displayName}.`,
        'success'
      );
    } catch {
      notify(isSw ? 'Imeshindwa kubadili wajibu.' : 'Failed to update role.', 'error');
    } finally {
      setUpdatingMember(false);
    }
  };

  const handleToggleStatus = async (member: SchoolMember) => {
    if (!user?.uid || !schoolId) return;
    const nextStatus = member.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
    const roles = normalizeRoles(member.role, member.roles);
    try {
      await upsertSchoolMember({
        schoolId,
        schoolName,
        addedByUid: user.uid,
        email: member.email,
        displayName: member.displayName,
        role: primaryRoleFromRoles(roles),
        roles,
        status: nextStatus,
        assignedClassId: member.assignedClassId,
        assignedStream: member.assignedStream,
        assignedSubjectCodes: member.assignedSubjectCodes,
        isExisting: true,
      });
      notify(
        nextStatus === 'REVOKED'
          ? isSw
            ? `Ufikiaji wa ${member.displayName} umesitishwa.`
            : `Revoked access for ${member.displayName}.`
          : isSw
            ? `Ufikiaji wa ${member.displayName} umerejeshwa.`
            : `Restored access for ${member.displayName}.`,
        'info'
      );
    } catch {
      notify(isSw ? 'Imeshindwa kubadili hali.' : 'Failed to update member status.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!schoolId || !deleteTarget) return;
    setDeleting(true);
    try {
      await removeSchoolMember({ schoolId, email: deleteTarget.email });
      setDeleteTarget(null);
      notify(isSw ? 'Mwanachama amefutwa.' : 'Member removed.', 'info');
    } catch {
      notify(isSw ? 'Imeshindwa kufuta mwanachama.' : 'Failed to remove member.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleApproveRequest = async (req: SchoolJoinRequest) => {
    if (!user?.uid || !schoolId) return;
    const chosenRole = requestRoleMap[req.id] || req.requestedRole;
    const exists = schoolMembers.some((m) => m.email === req.email);
    try {
      await approveJoinRequest({
        schoolId,
        schoolName,
        adminUid: user.uid,
        request: req,
        assignedRole: chosenRole,
        assignedRoles: [chosenRole],
        existingMember: exists,
      });
      notify(
        isSw
          ? `${req.displayName} amekubaliwa kama ${ROLE_META[chosenRole].sw}.`
          : `Approved ${req.displayName} as ${ROLE_META[chosenRole].en}.`,
        'success'
      );
    } catch {
      notify(isSw ? 'Imeshindwa kukubali ombi.' : 'Failed to approve request.', 'error');
    }
  };

  const handleRejectRequest = async (req: SchoolJoinRequest) => {
    if (!schoolId) return;
    try {
      await rejectJoinRequest({ schoolId, email: req.email });
      notify(isSw ? 'Ombi limekataliwa.' : 'Request rejected.', 'info');
    } catch {
      notify(isSw ? 'Imeshindwa kukataa ombi.' : 'Failed to reject request.', 'error');
    }
  };

  const handleDeleteRequest = async (req: SchoolJoinRequest) => {
    if (!schoolId) return;
    try {
      await deleteJoinRequest({ schoolId, email: req.email });
    } catch {
      // ignore
    }
  };

  return (
    <section className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#34D399] to-[#059669] text-white flex items-center justify-center shrink-0 shadow-sm">
          <Users className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-[#142024]">
            {isSw
              ? 'Mfumo wa Pamoja wa Shule (Link, Email & Wajibu)'
              : 'Shared School Members (Invite Links, Email & Roles)'}
          </h2>
          <p className="text-xs sm:text-sm text-[#526369] mt-0.5">
            {isSw
              ? 'Tengeneza link ya mwalimu kuingia moja kwa moja na umpangie wajibu (Mwalimu wa Darasa, Somo au vyote). Mkuu wa Shule na Taaluma wanaweza kufuta au kubadili wajibu wakati wowote.'
              : 'Create direct invite links with assigned roles (Class Teacher, Subject Teacher, or both). Both Head of School and Academic can edit or remove teachers anytime.'}
          </p>
        </div>
      </div>

      {!sharedSchool ? (
        <div className="space-y-4">
          {isSchoolOwner && (
            <div className="p-4 rounded-xl border border-[#86EFAC] bg-[#F0FDF4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#166534] leading-relaxed">
                {isSw
                  ? 'Bonyeza hapa kuwasha ushirikiano wa pamoja wa shule ili uanze kutengeneza link za walimu.'
                  : 'Click here to activate shared school collaboration and start creating invite links.'}
              </div>
              <button
                type="button"
                onClick={handleEnableShared}
                disabled={enabling}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold cursor-pointer disabled:opacity-60 shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {enabling
                    ? isSw
                      ? 'Inawasha...'
                      : 'Activating...'
                    : isSw
                      ? 'Washa Mfumo wa Pamoja'
                      : 'Enable Shared School'}
                </span>
              </button>
            </div>
          )}
          <JoinSchoolCard compact />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Direct Invite Link Builder */}
          <form
            onSubmit={handleCreateInvite}
            className="p-4 sm:p-5 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] space-y-4"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                <Link2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#134E4A]">
                  {isSw
                    ? 'Tengeneza Link ya Kujiunga Moja kwa Moja'
                    : 'Generate Direct Join Invite Link'}
                </h3>
                <p className="text-xs text-[#115E59]">
                  {isSw
                    ? 'Mwalimu akifungua link hii na kuingia kwa Gmail yake, anaingia moja kwa moja na wajibu uliompangia.'
                    : 'When a teacher opens this link and signs in with Google, they join immediately with the exact role(s) you assign.'}
                </p>
              </div>
            </div>

            {/* System Domain / Base URL setting */}
            <div className="p-3 rounded-lg bg-white/90 border border-[#99F6E4] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#134E4A]">
                <Globe className="w-3.5 h-3.5 text-[#0D9488]" />
                <span>
                  {isSw
                    ? 'Anwani ya Mfumo (Domain / Link ya Tovuti ya Shule)'
                    : 'System Address (School Domain / Published URL)'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  inputMode="url"
                  value={baseUrlDraft}
                  onChange={(e) => {
                    setBaseUrlDraft(e.target.value);
                    if (baseUrlError) setBaseUrlError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveBaseUrl();
                    }
                  }}
                  placeholder={isSw ? 'mf. https://emaussts.co.tz (au link iliyochapishwa)' : 'e.g. https://emaussts.co.tz (or published URL)'}
                  className={`flex-1 min-h-[38px] px-3 rounded-lg border bg-white text-xs sm:text-sm outline-none ${
                    baseUrlError ? 'border-[#DC2626] focus:border-[#DC2626]' : 'border-[#CBD5E1] focus:border-[#0D9488]'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleSaveBaseUrl}
                  className="min-h-[38px] px-4 rounded-lg bg-[#142024] hover:bg-[#0F172A] text-white text-xs font-semibold cursor-pointer shrink-0"
                >
                  {isSw ? 'Hifadhi Anwani' : 'Save Address'}
                </button>
                {customBaseUrl && (
                  <button
                    type="button"
                    onClick={handleResetBaseUrl}
                    className="min-h-[38px] px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#334155] text-xs font-semibold cursor-pointer shrink-0"
                  >
                    {isSw ? 'Rudisha' : 'Reset'}
                  </button>
                )}
              </div>
              {baseUrlError && (
                <p className="text-[11px] text-[#991B1B] bg-[#FEE2E2] border border-[#FCA5A5] rounded-md px-2.5 py-1.5 leading-relaxed">
                  {baseUrlError}
                </p>
              )}
              {usingPreviewLink ? (
                <p className="text-[11px] text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] rounded-md px-2.5 py-1.5 leading-relaxed">
                  {isSw
                    ? 'Link za walimu zinabadilishwa kiotomatiki kwenda anwani ya kushiriki (ais-pre) ili zifunguke kwenye simu za walimu. Ili link ionyeshe jina la shule/mfumo wako pekee, chapisha mfumo au unganisha domain yako kisha uiweke hapa juu.'
                    : 'Teacher links automatically use the shareable URL (ais-pre) so they open on teacher phones. To show only your school/system name, publish the app or connect your custom domain and paste it above.'}
                </p>
              ) : (
                <p className="text-[11px] text-[#0F766E]">
                  {isSw
                    ? `Link zote za walimu zitatumia: ${activeBaseUrl}`
                    : `All teacher invite links will use: ${activeBaseUrl}`}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                value={inviteLabel}
                onChange={(e) => setInviteLabel(e.target.value)}
                placeholder={isSw ? 'Jina / Maelezo (mf. Mwalimu Juma - Form 1A)' : 'Label (e.g. Mr. Juma - Form 1A)'}
                maxLength={80}
                className="sm:col-span-2 min-h-[40px] px-3 rounded-lg border border-[#99F6E4] bg-white text-sm outline-none focus:border-[#0D9488]"
              />
              <select
                value={inviteMaxUses}
                onChange={(e) => setInviteMaxUses(Number(e.target.value))}
                className="min-h-[40px] px-3 rounded-lg border border-[#99F6E4] bg-white text-xs font-semibold outline-none focus:border-[#0D9488]"
              >
                <option value={1}>{isSw ? 'Matumizi: Mtu 1 tu (Salama zaidi)' : 'Limit: 1 person (Safest)'}</option>
                <option value={5}>{isSw ? 'Matumizi: Hadi watu 5' : 'Limit: Up to 5 people'}</option>
                <option value={10}>{isSw ? 'Matumizi: Hadi watu 10' : 'Limit: Up to 10 people'}</option>
                <option value={30}>{isSw ? 'Matumizi: Hadi watu 30' : 'Limit: Up to 30 people'}</option>
              </select>
            </div>

            <RoleScopePicker
              isSw={isSw}
              assignableRoles={assignableRoles}
              selectedRoles={inviteRoles}
              onChangeRoles={setInviteRoles}
              selectedClassId={inviteClassId}
              onChangeClassId={setInviteClassId}
              selectedStream={inviteStream}
              onChangeStream={setInviteStream}
              selectedSubjectCodes={inviteSubjectCodes}
              onChangeSubjectCodes={setInviteSubjectCodes}
              classes={classes}
              subjects={subjects}
              students={students}
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                disabled={creatingInvite}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <Link2 className="w-4 h-4" />
                <span>
                  {creatingInvite
                    ? isSw
                      ? 'Inatengeneza...'
                      : 'Creating...'
                    : isSw
                      ? 'Tengeneza Link'
                      : 'Create Invite Link'}
                </span>
              </button>

              {lastCreatedUrl && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        lastCreatedUrl,
                        'latest-url',
                        'Link imenakiliwa! Mtumie mwalimu.',
                        'Invite link copied!'
                      )
                    }
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#0D9488] bg-white hover:bg-[#CCFBF1] text-[#0F766E] text-xs font-semibold cursor-pointer"
                  >
                    {copiedKey === 'latest-url' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{isSw ? 'Nakili Link' : 'Copy Link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => shareInviteLink(lastCreatedUrl, formatRolesLabel(inviteRoles, language))}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>{isSw ? 'Tuma / Share' : 'Share Link'}</span>
                  </button>
                </>
              )}
            </div>

            {lastCreatedUrl && (
              <div className="p-2.5 rounded-lg bg-white border border-[#99F6E4] text-[11px] font-mono text-[#0F172A] break-all">
                {lastCreatedUrl}
              </div>
            )}
          </form>

          {/* Active & Past Invite Links */}
          {schoolInvites.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#526369]">
                {isSw
                  ? `Link Zilizotengenezwa (${schoolInvites.length})`
                  : `Generated Invite Links (${schoolInvites.length})`}
              </h3>
              <div className="divide-y divide-[#E7EFF1] rounded-xl border border-[#CBD5E1] overflow-hidden">
                {schoolInvites.map((inv) => {
                  const url = buildInviteUrl(inv.schoolId, inv.token, customBaseUrl);
                  const exhausted = inv.usedCount >= inv.maxUses;
                  const roles = normalizeRoles(inv.role, inv.roles);
                  const scopeParts: string[] = [];
                  if (inv.assignedClassId) {
                    const clsLabel = classNameById.get(inv.assignedClassId) || inv.assignedClassId;
                    scopeParts.push(`${clsLabel}${inv.assignedStream ? ` ${inv.assignedStream}` : ''}`);
                  }
                  if (inv.assignedSubjectCodes && inv.assignedSubjectCodes.length > 0) {
                    scopeParts.push(inv.assignedSubjectCodes.join(', '));
                  }
                  return (
                    <div
                      key={inv.token}
                      className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                        !inv.active || exhausted ? 'bg-[#F8FAFC]' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-bold text-[#142024] truncate">
                            {inv.label}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                              exhausted
                                ? 'bg-[#E2E8F0] text-[#475569]'
                                : inv.active
                                  ? 'bg-[#CCFBF1] text-[#0F766E]'
                                  : 'bg-[#FEE2E2] text-[#991B1B]'
                            }`}
                          >
                            {exhausted
                              ? isSw
                                ? `Imetumika (${inv.usedCount}/${inv.maxUses})`
                                : `Used (${inv.usedCount}/${inv.maxUses})`
                              : inv.active
                                ? `${inv.usedCount}/${inv.maxUses}`
                                : isSw
                                  ? 'Imezimwa'
                                  : 'Paused'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#526369] mt-0.5">
                          {formatRolesLabel(roles, language)}
                          {scopeParts.length > 0 ? ` · ${scopeParts.join(' · ')}` : ''}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {inv.active && !exhausted && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                copyText(url, inv.token, 'Link imenakiliwa.', 'Link copied.')
                              }
                              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold cursor-pointer"
                            >
                              {copiedKey === inv.token ? (
                                <Check className="w-3.5 h-3.5 text-[#059669]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{isSw ? 'Nakili' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => shareInviteLink(url, inv.label)}
                              className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#166534] text-xs font-semibold cursor-pointer"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>{isSw ? 'Share' : 'Share'}</span>
                            </button>
                          </>
                        )}
                        {!exhausted && (
                          <button
                            type="button"
                            onClick={() => handleToggleInvite(inv)}
                            title={inv.active ? 'Pause' : 'Resume'}
                            className="min-w-[32px] min-h-[32px] rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] flex items-center justify-center cursor-pointer"
                          >
                            {inv.active ? (
                              <PauseCircle className="w-3.5 h-3.5 text-[#B45309]" />
                            ) : (
                              <PlayCircle className="w-3.5 h-3.5 text-[#059669]" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteInvite(inv)}
                          aria-label="Delete invite"
                          className="min-w-[32px] min-h-[32px] rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* School Join Code bar */}
          <div className="p-4 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <KeyRound className="w-5 h-5 text-[#0284C7] shrink-0" />
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0369A1]">
                  {isSw ? 'Msimbo wa Kuomba Kujiunga (Hiari)' : 'School Join Request Code (Optional)'}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-lg font-black font-mono tracking-widest text-[#0F172A]">
                    {sharedSchool.joinCode}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(sharedSchool.joinCode, 'code', 'Msimbo umenakiliwa.', 'Join code copied.')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#7DD3FC] bg-white hover:bg-[#E0F2FE] text-[#0369A1] text-xs font-semibold cursor-pointer"
                  >
                    {copiedKey === 'code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isSw ? 'Nakili' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>

            {isHead && (
              <form onSubmit={handleUpdateCode} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={codeDraft}
                  onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                  placeholder={isSw ? 'Msimbo mpya' : 'New code'}
                  maxLength={24}
                  className="min-h-[38px] w-40 px-3 rounded-lg border border-[#7DD3FC] bg-white text-xs font-mono uppercase outline-none focus:border-[#0284C7]"
                />
                <button
                  type="submit"
                  disabled={savingCode || codeDraft.trim().length < 3}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {isSw ? 'Badili' : 'Update'}
                </button>
              </form>
            )}
          </div>

          {/* Pending Join Requests */}
          {pendingRequests.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                {isSw
                  ? `Maombi Yanayosubiri Idhini (${pendingRequests.length})`
                  : `Pending Join Requests (${pendingRequests.length})`}
              </h3>
              <div className="space-y-2">
                {pendingRequests.map((req) => {
                  const chosen = requestRoleMap[req.id] || req.requestedRole;
                  return (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#142024] truncate">
                          {req.displayName}
                        </div>
                        <div className="text-xs text-[#526369] truncate font-mono">{req.email}</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={chosen}
                          onChange={(e) =>
                            setRequestRoleMap((prev) => ({
                              ...prev,
                              [req.id]: e.target.value as AccessRole,
                            }))
                          }
                          className="min-h-[36px] px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold"
                        >
                          {assignableRoles.map((r) => (
                            <option key={r} value={r}>
                              {isSw ? ROLE_META[r].sw : ROLE_META[r].en}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleApproveRequest(req)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isSw ? 'Kubali' : 'Approve'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectRequest(req)}
                          className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] text-xs font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{isSw ? 'Kataa' : 'Reject'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRequest(req)}
                          aria-label="Delete request"
                          className="min-w-[32px] min-h-[36px] rounded-lg text-[#64748B] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pre-Approve Member by Gmail Form */}
          <form
            onSubmit={handleAddMember}
            className="p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#334155]">
              <UserPlus className="w-4 h-4 text-[#0F4C5C]" />
              <span>
                {isSw
                  ? 'Au Ongeza Mwalimu Moja kwa Moja kwa Gmail'
                  : 'Or Pre-Approve Teacher Directly by Gmail'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="email"
                required
                value={memberEmail}
                onChange={(e) => setMemberEmail(e.target.value)}
                placeholder="mwalimu@gmail.com"
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm outline-none focus:border-[#0284C7]"
              />
              <input
                type="text"
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder={isSw ? 'Jina kamili' : 'Full name'}
                maxLength={80}
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm outline-none focus:border-[#0284C7]"
              />
            </div>

            <RoleScopePicker
              isSw={isSw}
              assignableRoles={assignableRoles}
              selectedRoles={memberRoles}
              onChangeRoles={setMemberRoles}
              selectedClassId={memberClassId}
              onChangeClassId={setMemberClassId}
              selectedStream={memberStream}
              onChangeStream={setMemberStream}
              selectedSubjectCodes={memberSubjectCodes}
              onChangeSubjectCodes={setMemberSubjectCodes}
              classes={classes}
              subjects={subjects}
              students={students}
            />

            <button
              type="submit"
              disabled={savingMember}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>{savingMember ? (isSw ? 'Inahifadhi...' : 'Saving...') : isSw ? 'Ongeza Mwalimu' : 'Add Member'}</span>
            </button>
          </form>

          {/* Approved Members List */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#526369]">
              {isSw
                ? `Walimu & Wanachama Walioidhinishwa (${schoolMembers.length})`
                : `Approved Teachers & Members (${schoolMembers.length})`}
            </h3>
            {schoolMembers.length === 0 ? (
              <div className="p-5 rounded-xl border border-dashed border-[#CBD5E1] text-center text-xs sm:text-sm text-[#526369]">
                {isSw
                  ? 'Bado hakuna mwalimu mwingine aliyejiunga. Tengeneza link hapo juu umtumie.'
                  : 'No additional members yet. Generate an invite link above to invite a teacher.'}
              </div>
            ) : (
              <div className="divide-y divide-[#E7EFF1] rounded-xl border border-[#CBD5E1] overflow-hidden">
                {schoolMembers.map((member) => {
                  const memberRoleList = normalizeRoles(member.role, member.roles);
                  const isMemberHead = memberRoleList.includes('HEAD_OF_SCHOOL');
                  const lockedHead = !isHead && isMemberHead;
                  const isSelf = member.email === user?.email?.toLowerCase();
                  const scopeDetails: string[] = [];
                  if (member.assignedClassId) {
                    const clsLabel = classNameById.get(member.assignedClassId) || member.assignedClassId;
                    scopeDetails.push(
                      `${isSw ? 'Darasa' : 'Class'}: ${clsLabel}${member.assignedStream ? ` ${member.assignedStream}` : ''}`
                    );
                  }
                  if (member.assignedSubjectCodes && member.assignedSubjectCodes.length > 0) {
                    scopeDetails.push(
                      `${isSw ? 'Somo' : 'Subject'}: ${member.assignedSubjectCodes.join(', ')}`
                    );
                  }

                  return (
                    <div
                      key={member.id}
                      className={`p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                        member.status === 'REVOKED' ? 'bg-[#FEF2F2]/60' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-bold text-[#142024] truncate">
                            {member.displayName}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                              member.status === 'ACTIVE'
                                ? 'bg-[#DCFCE7] text-[#166534]'
                                : 'bg-[#FEE2E2] text-[#991B1B]'
                            }`}
                          >
                            {member.status === 'ACTIVE'
                              ? isSw
                                ? 'Hai'
                                : 'Active'
                              : isSw
                                ? 'Imesitishwa'
                                : 'Revoked'}
                          </span>
                        </div>
                        <div className="text-xs text-[#526369] font-mono truncate mt-0.5">
                          {member.email}
                        </div>
                        <div className="text-xs font-semibold text-[#0F4C5C] mt-1">
                          {formatRolesLabel(memberRoleList, language)}
                          {scopeDetails.length > 0 && (
                            <span className="text-[#475569] font-normal">
                              {' '}
                              · {scopeDetails.join(' · ')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {!lockedHead && (
                          <button
                            type="button"
                            onClick={() => openEditMember(member)}
                            className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#0F4C5C] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{isSw ? 'Badili Wajibu' : 'Edit Role'}</span>
                          </button>
                        )}

                        {!lockedHead && !isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(member)}
                            className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-xs font-semibold text-[#142024] cursor-pointer"
                          >
                            {member.status === 'ACTIVE' ? (
                              <>
                                <Ban className="w-3.5 h-3.5 text-[#B45309]" />
                                <span>{isSw ? 'Sitisha' : 'Revoke'}</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw className="w-3.5 h-3.5 text-[#059669]" />
                                <span>{isSw ? 'Rejesha' : 'Restore'}</span>
                              </>
                            )}
                          </button>
                        )}

                        {!lockedHead && !isSelf && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(member)}
                            aria-label="Remove member"
                            className="min-w-[36px] min-h-[36px] rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Member Roles & Scope Modal */}
      <Modal
        open={Boolean(editingMember)}
        onClose={() => setEditingMember(null)}
        title={
          editingMember
            ? isSw
              ? `Badili Wajibu: ${editingMember.displayName}`
              : `Edit Role: ${editingMember.displayName}`
            : ''
        }
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              className="min-h-[40px] px-4 rounded-lg border border-[#CBD5E1] bg-white text-sm font-medium cursor-pointer"
            >
              {isSw ? 'Ghairi' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleSaveEditMember}
              disabled={updatingMember}
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {updatingMember ? (isSw ? 'Inahifadhi...' : 'Saving...') : isSw ? 'Hifadhi Mabadiliko' : 'Save Changes'}
            </button>
          </>
        }
      >
        <div className="space-y-3">
          {editingMember && (
            <div className="text-xs font-mono text-[#526369]">{editingMember.email}</div>
          )}
          <RoleScopePicker
            isSw={isSw}
            assignableRoles={assignableRoles}
            selectedRoles={editRoles}
            onChangeRoles={setEditRoles}
            selectedClassId={editClassId}
            onChangeClassId={setEditClassId}
            selectedStream={editStream}
            onChangeStream={setEditStream}
            selectedSubjectCodes={editSubjectCodes}
            onChangeSubjectCodes={setEditSubjectCodes}
            classes={classes}
            subjects={subjects}
            students={students}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={isSw ? 'Futa Mwalimu?' : 'Remove Teacher?'}
        message={
          deleteTarget
            ? isSw
              ? `Je, una uhakika unataka kumfuta ${deleteTarget.displayName} (${deleteTarget.email})? Atapoteza ufikiaji mara moja.`
              : `Remove ${deleteTarget.displayName} (${deleteTarget.email})? They will lose access immediately.`
            : ''
        }
        confirmLabel={isSw ? 'Futa' : 'Remove'}
        loading={deleting}
      />
    </section>
  );
};
