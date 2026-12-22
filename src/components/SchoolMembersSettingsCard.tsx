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
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import { ACCESS_ROLE_ORDER, ROLE_META, type AccessRole } from '../lib/accessControl';
import {
  approveJoinRequest,
  deleteJoinRequest,
  ensureSharedSchoolSetup,
  normalizeJoinCode,
  rejectJoinRequest,
  removeSchoolMember,
  submitJoinRequestByCode,
  updateSharedSchoolCode,
  upsertSchoolMember,
  type SchoolJoinRequest,
  type SchoolMember,
  type SelfRequestRole,
} from '../lib/schoolMembership';

const JOIN_ROLE_OPTIONS: readonly SelfRequestRole[] = [
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'PARENT_STUDENT',
];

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
        isSw ? 'Weka msimbo sahihi wa shule (angalau herufi 3).' : 'Enter a valid school join code (min 3 characters).',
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
      notify(
        isSw ? 'Hali ya uanachama imekaguliwa.' : 'Membership status refreshed.',
        'info'
      );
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
                ? 'Umepewa msimbo wa shule na Mkuu wa Shule? Weka hapa utume ombi kwa Gmail yako.'
                : 'Received a school code from the Head of School? Enter it to request access with your Gmail.'}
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

export const SchoolMembersSettingsCard: React.FC = () => {
  const {
    user,
    schoolId,
    isSchoolOwner,
    membership,
    serverRole,
    sharedSchool,
    schoolMembers,
    joinRequests,
    profile,
    language,
    notify,
  } = useApp();
  const isSw = language === 'SW';
  const schoolName = profile?.schoolName || 'EMA School';
  const isAdmin = isSchoolOwner || serverRole === 'HEAD_OF_SCHOOL' || serverRole === 'ACADEMIC';
  const isHead = isSchoolOwner || serverRole === 'HEAD_OF_SCHOOL';

  const [enabling, setEnabling] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');
  const [savingCode, setSavingCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<AccessRole>('SUBJECT_TEACHER');
  const [savingMember, setSavingMember] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SchoolMember | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [requestRoleMap, setRequestRoleMap] = useState<Record<string, AccessRole>>({});

  const pendingRequests = useMemo(
    () => joinRequests.filter((r) => r.status === 'PENDING'),
    [joinRequests]
  );

  const assignableRoles: readonly AccessRole[] = useMemo(
    () =>
      isHead
        ? ACCESS_ROLE_ORDER
        : ACCESS_ROLE_ORDER.filter((r) => r !== 'HEAD_OF_SCHOOL'),
    [isHead]
  );

  // Linked non-admin member view
  if (!isAdmin && membership) {
    return (
      <section className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm sm:text-base font-bold text-emerald-950">
            {isSw ? 'Umeunganishwa kwenye Mfumo wa Pamoja wa Shule' : 'Connected to Shared School Workspace'}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-800 mt-1">
            {isSw
              ? `Shule: ${membership.schoolName || schoolName} · Wajibu wako: ${ROLE_META[membership.role].sw}`
              : `School: ${membership.schoolName || schoolName} · Your role: ${ROLE_META[membership.role].en}`}
          </p>
        </div>
      </section>
    );
  }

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

  const handleCopyCode = async () => {
    if (!sharedSchool?.joinCode) return;
    try {
      await navigator.clipboard.writeText(sharedSchool.joinCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
      notify(isSw ? 'Msimbo umenakiliwa.' : 'Join code copied.', 'success');
    } catch {
      // ignore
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

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !schoolId) return;
    const cleanEmail = memberEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      notify(
        isSw ? 'Weka anwani sahihi ya Gmail.' : 'Enter a valid Gmail address.',
        'error'
      );
      return;
    }
    setSavingMember(true);
    try {
      const existing = schoolMembers.find((m) => m.email === cleanEmail);
      await upsertSchoolMember({
        schoolId,
        schoolName,
        addedByUid: user.uid,
        email: cleanEmail,
        displayName: memberName.trim() || cleanEmail.split('@')[0],
        role: memberRole,
        status: 'ACTIVE',
        isExisting: Boolean(existing),
      });
      setMemberEmail('');
      setMemberName('');
      notify(
        isSw
          ? `Imeongezwa: ${cleanEmail} (${ROLE_META[memberRole].sw})`
          : `Saved: ${cleanEmail} (${ROLE_META[memberRole].en})`,
        'success'
      );
    } catch {
      notify(
        isSw ? 'Imeshindwa kuhifadhi mwanachama.' : 'Failed to save member.',
        'error'
      );
    } finally {
      setSavingMember(false);
    }
  };

  const handleChangeMemberRole = async (member: SchoolMember, nextRole: AccessRole) => {
    if (!user?.uid || !schoolId) return;
    try {
      await upsertSchoolMember({
        schoolId,
        schoolName,
        addedByUid: user.uid,
        email: member.email,
        displayName: member.displayName,
        role: nextRole,
        status: member.status,
        assignedClassId: member.assignedClassId,
        isExisting: true,
      });
      notify(
        isSw
          ? `Wajibu wa ${member.displayName} umebadilishwa.`
          : `Updated role for ${member.displayName}.`,
        'success'
      );
    } catch {
      notify(isSw ? 'Imeshindwa kubadili wajibu.' : 'Failed to update role.', 'error');
    }
  };

  const handleToggleStatus = async (member: SchoolMember) => {
    if (!user?.uid || !schoolId) return;
    const nextStatus = member.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
    try {
      await upsertSchoolMember({
        schoolId,
        schoolName,
        addedByUid: user.uid,
        email: member.email,
        displayName: member.displayName,
        role: member.role,
        status: nextStatus,
        assignedClassId: member.assignedClassId,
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#34D399] to-[#059669] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#142024]">
              {isSw ? 'Mfumo wa Pamoja wa Shule (Email & Wajibu)' : 'Shared School Members (Email & Roles)'}
            </h2>
            <p className="text-xs sm:text-sm text-[#526369] mt-0.5">
              {isSw
                ? 'Taarifa zako zilizopo hazitafutwa — zinabaki salama ndani ya Firebase yako huku walimu walioidhinishwa wakiingia kwa Gmail zao.'
                : 'Your existing data stays intact in your Firebase database while approved teachers sign in with their own Gmail accounts.'}
            </p>
          </div>
        </div>
      </div>

      {/* Activation state */}
      {!sharedSchool ? (
        <div className="space-y-4">
          {isSchoolOwner && (
            <div className="p-4 rounded-xl border border-[#86EFAC] bg-[#F0FDF4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#166534] leading-relaxed">
                {isSw
                  ? 'Bonyeza hapa kuwasha ushirikiano wa pamoja wa shule na kutengeneza Msimbo wa Kujiunga.'
                  : 'Click here to activate shared school collaboration and generate your school join code.'}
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

          {/* Also allow joining someone else's school if this user is actually a teacher */}
          <JoinSchoolCard compact />
        </div>
      ) : (
        <div className="space-y-5">
          {/* School Join Code bar */}
          <div className="p-4 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <KeyRound className="w-5 h-5 text-[#0284C7] shrink-0" />
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0369A1]">
                  {isSw ? 'Msimbo wa Kujiunga na Shule' : 'School Join Code'}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xl font-black font-mono tracking-widest text-[#0F172A]">
                    {sharedSchool.joinCode}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#7DD3FC] bg-white hover:bg-[#E0F2FE] text-[#0369A1] text-xs font-semibold cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? (isSw ? 'Imenakiliwa' : 'Copied') : isSw ? 'Nakili' : 'Copy'}</span>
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

          {/* Add / Pre-Approve Member Form */}
          <form
            onSubmit={handleAddMember}
            className="p-4 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] space-y-3"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#334155]">
              <UserPlus className="w-4 h-4 text-[#0F4C5C]" />
              <span>
                {isSw
                  ? 'Ongeza / Idhinisha Mwalimu au Mzazi kwa Gmail'
                  : 'Pre-Approve Teacher or Parent by Gmail'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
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
              <select
                value={memberRole}
                onChange={(e) => setMemberRole(e.target.value as AccessRole)}
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-sm outline-none focus:border-[#0284C7]"
              >
                {assignableRoles.map((r) => (
                  <option key={r} value={r}>
                    {isSw ? ROLE_META[r].sw : ROLE_META[r].en}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={savingMember}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] hover:bg-[#0B3A46] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <UserPlus className="w-4 h-4" />
                <span>{savingMember ? (isSw ? 'Inahifadhi...' : 'Saving...') : isSw ? 'Ongeza' : 'Add'}</span>
              </button>
            </div>
          </form>

          {/* Members List */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#526369]">
              {isSw
                ? `Wanachama Walioidhinishwa (${schoolMembers.length})`
                : `Approved Members (${schoolMembers.length})`}
            </h3>
            {schoolMembers.length === 0 ? (
              <div className="p-5 rounded-xl border border-dashed border-[#CBD5E1] text-center text-xs sm:text-sm text-[#526369]">
                {isSw
                  ? 'Bado hujaongeza email ya mwalimu mwingine. Tumia fomu hapo juu au wape Msimbo wa Shule.'
                  : 'No additional members approved yet. Use the form above or share your school join code.'}
              </div>
            ) : (
              <div className="divide-y divide-[#E7EFF1] rounded-xl border border-[#CBD5E1] overflow-hidden">
                {schoolMembers.map((member) => {
                  const lockedHead = !isHead && member.role === 'HEAD_OF_SCHOOL';
                  const isSelf = member.email === user?.email?.toLowerCase();
                  return (
                    <div
                      key={member.id}
                      className={`p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                        member.status === 'REVOKED' ? 'bg-[#FEF2F2]/60' : 'bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#142024] truncate">
                            {member.displayName}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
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
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={member.role}
                          disabled={lockedHead}
                          onChange={(e) => handleChangeMemberRole(member, e.target.value as AccessRole)}
                          className="min-h-[36px] px-2.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold disabled:opacity-60"
                        >
                          {assignableRoles.map((r) => (
                            <option key={r} value={r}>
                              {isSw ? ROLE_META[r].sw : ROLE_META[r].en}
                            </option>
                          ))}
                        </select>

                        {!lockedHead && !isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(member)}
                            title={member.status === 'ACTIVE' ? 'Revoke' : 'Restore'}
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

                        {isHead && !isSelf && (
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={isSw ? 'Futa Mwanachama?' : 'Remove Member?'}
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
