import React, { useEffect, useMemo, useState } from 'react';
import {
  Printer,
  Save,
  Trash2,
  CheckCheck,
  MessageSquare,
  Copy,
  Send,
  CalendarCheck,
  FolderOpen,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isAdminRoles } from '../lib/accessControl';
import { PHASE_B_TRANSLATIONS } from '../i18n/phaseBTranslations';
import {
  createAttendanceRecord,
  updateAttendanceRecord,
  deleteAttendanceRecord,
  createSmsLog,
} from '../lib/firestoreService';
import {
  loadLocalSmsConfig,
  openNativeSms,
  sendEhubSms,
  copyTextToClipboard,
} from '../lib/smsUtils';
import {
  ATTENDANCE_STATUSES,
  ATTENDANCE_TYPES,
  FIELD_LIMITS,
  type AttendanceRecord,
  type AttendanceStatus,
  type AttendanceType,
} from '../types/models';
import { PrintHeader } from '../components/PrintHeader';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

const todayKey = () => new Date().toISOString().slice(0, 10);

export const AttendancePage: React.FC = () => {
  const {
    schoolId,
    isSchoolOwner,
    serverRoles,
    assignedClassId,
    assignedStream,
    profile,
    language,
    classes,
    students,
    attendanceRecords,
    notify,
  } = useApp();
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const classLocked = !isAdmin && Boolean(assignedClassId);
  const streamLocked = !isAdmin && Boolean(assignedStream);
  const visibleClasses = useMemo(
    () => (classLocked ? classes.filter((c) => c.id === assignedClassId) : classes),
    [classes, classLocked, assignedClassId]
  );
  const visibleHistoryRecords = useMemo(
    () =>
      classLocked
        ? attendanceRecords.filter(
            (r) =>
              r.classId === assignedClassId &&
              (!streamLocked || (r.stream || '') === assignedStream)
          )
        : attendanceRecords,
    [attendanceRecords, classLocked, assignedClassId, streamLocked, assignedStream]
  );
  const pt = PHASE_B_TRANSLATIONS[language].attendance;
  const ptSms = PHASE_B_TRANSLATIONS[language].sms;

  const [tab, setTab] = useState<'take' | 'history'>('take');
  const [dateKey, setDateKey] = useState<string>(todayKey);
  const [classId, setClassId] = useState<string>(() =>
    classLocked ? assignedClassId : classes[0]?.id || ''
  );
  const [stream, setStream] = useState<string>(() => (streamLocked ? assignedStream : ''));
  const [attendanceType, setAttendanceType] = useState<AttendanceType>('CLASS_MORNING');
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AttendanceRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Absentee SMS modal
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    if (classLocked && classId !== assignedClassId) {
      setClassId(assignedClassId);
    } else if (!classId && visibleClasses.length > 0) {
      setClassId(visibleClasses[0].id);
    }
  }, [visibleClasses, classId, classLocked, assignedClassId]);

  useEffect(() => {
    if (streamLocked && stream !== assignedStream) {
      setStream(assignedStream);
    }
  }, [streamLocked, assignedStream, stream]);

  const selectedClass = useMemo(
    () => visibleClasses.find((c) => c.id === classId) || null,
    [visibleClasses, classId]
  );

  const classStreams = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.classId === classId && s.stream) set.add(s.stream);
    }
    if (selectedClass?.stream) set.add(selectedClass.stream);
    return Array.from(set).sort();
  }, [students, classId, selectedClass]);

  const classStudents = useMemo(() => {
    return students
      .filter((s) => s.classId === classId && (!stream || (s.stream || '') === stream))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [students, classId, stream]);

  // Ensure every student in the class defaults to PRESENT unless explicitly marked
  useEffect(() => {
    if (editingRecordId) return;
    setStatuses((prev) => {
      const next: Record<string, AttendanceStatus> = {};
      for (const st of classStudents) {
        next[st.id] = prev[st.id] || 'PRESENT';
      }
      return next;
    });
  }, [classStudents, editingRecordId]);

  const counts = useMemo(() => {
    let present = 0;
    let excused = 0;
    let absent = 0;
    let late = 0;
    for (const st of classStudents) {
      const val = statuses[st.id] || 'PRESENT';
      if (val === 'PRESENT') present++;
      else if (val === 'EXCUSED') excused++;
      else if (val === 'ABSENT') absent++;
      else if (val === 'LATE') late++;
    }
    return { present, excused, absent, late, total: classStudents.length };
  }, [classStudents, statuses]);

  const absentStudents = useMemo(
    () => classStudents.filter((st) => (statuses[st.id] || 'PRESENT') === 'ABSENT'),
    [classStudents, statuses]
  );

  const handleSetStatus = (studentId: string, status: AttendanceStatus) => {
    setStatuses((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const st of classStudents) {
      next[st.id] = 'PRESENT';
    }
    setStatuses(next);
  };

  const handleSave = async () => {
    if (!schoolId || !selectedClass || classStudents.length === 0) return;
    setSaving(true);
    try {
      const finalStatuses: Record<string, AttendanceStatus> = {};
      for (const st of classStudents) {
        finalStatuses[st.id] = statuses[st.id] || 'PRESENT';
      }
      const payload = {
        dateKey,
        classId: selectedClass.id,
        className: selectedClass.name,
        stream: stream || selectedClass.stream || undefined,
        attendanceType,
        statuses: finalStatuses,
        notes,
      };
      if (editingRecordId) {
        await updateAttendanceRecord(schoolId, editingRecordId, payload);
      } else {
        const newId = await createAttendanceRecord(schoolId, payload);
        setEditingRecordId(newId);
      }
      notify(pt.savedMsg);
    } catch (error) {
      console.error(error);
      notify(language === 'SW' ? 'Imeshindwa kuhifadhi mahudhurio.' : 'Failed to save attendance.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadRecord = (rec: AttendanceRecord) => {
    if (classLocked && rec.classId !== assignedClassId) return;
    if (streamLocked && (rec.stream || '') !== assignedStream) return;
    setEditingRecordId(rec.id);
    setDateKey(rec.dateKey);
    setClassId(rec.classId);
    setStream(rec.stream || '');
    setAttendanceType(rec.attendanceType || 'CLASS_MORNING');
    setStatuses(rec.statuses || {});
    setNotes(rec.notes || {});
    setTab('take');
  };

  const handleConfirmDelete = async () => {
    if (!schoolId || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAttendanceRecord(schoolId, deleteTarget.id);
      if (editingRecordId === deleteTarget.id) {
        setEditingRecordId(null);
      }
      setDeleteTarget(null);
      notify(pt.deletedMsg);
    } catch (error) {
      console.error(error);
      notify(language === 'SW' ? 'Imeshindwa kufuta rekodi.' : 'Failed to delete record.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const buildAbsenteeMessage = (studentName: string) => {
    const school = profile?.schoolShortName || profile?.schoolName || 'EMA';
    const cls = selectedClass
      ? `${selectedClass.name}${stream || selectedClass.stream ? ` ${stream || selectedClass.stream}` : ''}`
      : '';
    if (language === 'SW') {
      return `${school}: Mzazi wa ${studentName} (${cls}), mwanao hakuonekana shuleni tarehe ${dateKey} (${pt.types[attendanceType]}). Tafadhali wasiliana na shule.`;
    }
    return `${school}: Parent of ${studentName} (${cls}), your child was marked absent on ${dateKey} (${pt.types[attendanceType]}). Please contact the school.`;
  };

  const handleAbsenteeSimSms = async (studentId: string, name: string, phone: string) => {
    if (!schoolId) return;
    const msg = buildAbsenteeMessage(name);
    if (!openNativeSms(phone, msg)) {
      notify(pt.noPhone, 'error');
      return;
    }
    try {
      await createSmsLog(schoolId, {
        recipientName: name,
        recipientPhone: phone,
        message: msg,
        smsType: 'GENERAL',
        studentId,
      });
      notify(ptSms.loggedMsg, 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAbsenteeEhub = async (studentId: string, name: string, phone: string) => {
    if (!schoolId) return;
    const cfg = loadLocalSmsConfig();
    if (!cfg.apiUrl || !cfg.apiKey) {
      notify(ptSms.ehubMissingConfig, 'error');
      return;
    }
    setSendingId(studentId);
    const msg = buildAbsenteeMessage(name);
    try {
      const res = await sendEhubSms({
        apiUrl: cfg.apiUrl,
        apiKey: cfg.apiKey,
        senderId: cfg.senderId || profile?.schoolShortName || 'EMA',
        phone,
        message: msg,
      });
      if (!res.ok) {
        notify(res.error || 'SMS failed', 'error');
        return;
      }
      await createSmsLog(schoolId, {
        recipientName: name,
        recipientPhone: phone,
        message: msg,
        smsType: 'GENERAL',
        studentId,
      });
      notify(ptSms.loggedMsg);
    } finally {
      setSendingId(null);
    }
  };

  const handleCopyMsg = async (name: string) => {
    const ok = await copyTextToClipboard(buildAbsenteeMessage(name));
    if (ok) notify(pt.copied, 'info');
  };

  const statusPillClass = (status: AttendanceStatus, active: boolean) => {
    if (!active) return 'bg-white border-[#C7D4D8] text-[#526369] hover:bg-[#F5F8F9]';
    switch (status) {
      case 'PRESENT':
        return 'bg-[#0F4C5C] border-[#0F4C5C] text-white';
      case 'EXCUSED':
        return 'bg-[#CBE7F0] border-[#0F4C5C] text-[#0F4C5C]';
      case 'LATE':
        return 'bg-[#B87014] border-[#B87014] text-white';
      case 'ABSENT':
        return 'bg-[#9E2A2B] border-[#9E2A2B] text-white';
    }
  };

  const classLabel = selectedClass
    ? `${selectedClass.name}${stream || selectedClass.stream ? ` ${stream || selectedClass.stream}` : ''}`
    : '';

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#E7EFF1] border border-[#C7D4D8] self-start">
          <button
            type="button"
            onClick={() => setTab('take')}
            className={`min-h-[36px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
              tab === 'take' ? 'bg-white text-[#0F4C5C] shadow-xs' : 'text-[#526369] hover:text-[#142024]'
            }`}
          >
            {pt.tabTake}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`min-h-[36px] px-4 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
              tab === 'history' ? 'bg-white text-[#0F4C5C] shadow-xs' : 'text-[#526369] hover:text-[#142024]'
            }`}
          >
            {pt.tabHistory} ({visibleHistoryRecords.length})
          </button>
        </div>

        {tab === 'take' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSmsModalOpen(true)}
              disabled={absentStudents.length === 0}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[#B87014] bg-white text-[#B87014] text-xs font-semibold hover:bg-[#FDE7C6]/45 disabled:opacity-45 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>
                {pt.smsAbsentees} ({absentStudents.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              disabled={classStudents.length === 0}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-[#142024] text-xs font-semibold hover:bg-[#E7EFF1] disabled:opacity-45 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{pt.printReport}</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || classStudents.length === 0}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs sm:text-sm font-semibold hover:bg-[#0B3A46] disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? '...' : editingRecordId ? pt.updateBtn : pt.saveBtn}</span>
            </button>
          </div>
        )}
      </div>

      {tab === 'take' ? (
        <>
          {/* Controls */}
          <div className="no-print bg-white border border-[#C7D4D8] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">{pt.dateLabel}</label>
              <input
                type="date"
                value={dateKey}
                onChange={(e) => {
                  setDateKey(e.target.value);
                  setEditingRecordId(null);
                }}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">{pt.classLabel}</label>
              <select
                value={classId}
                disabled={classLocked}
                onChange={(e) => {
                  setClassId(e.target.value);
                  setStream('');
                  setEditingRecordId(null);
                  setStatuses({});
                  setNotes({});
                }}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm disabled:bg-[#F1F5F9] disabled:text-[#334155]"
              >
                {visibleClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.stream ? ` ${c.stream}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">{pt.streamLabel}</label>
              <select
                value={stream}
                disabled={streamLocked}
                onChange={(e) => {
                  setStream(e.target.value);
                  setEditingRecordId(null);
                }}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-mono disabled:bg-[#F1F5F9] disabled:text-[#334155]"
              >
                {!streamLocked && <option value="">{language === 'SW' ? 'Yote' : 'All'}</option>}
                {(streamLocked ? [assignedStream] : classStreams).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">{pt.typeLabel}</label>
              <select
                value={attendanceType}
                onChange={(e) => setAttendanceType(e.target.value as AttendanceType)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
              >
                {ATTENDANCE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {pt.types[type]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Summary Row */}
          <div className="no-print grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3.5">
              <div className="text-xs text-[#526369]">{pt.total}</div>
              <div className="text-xl font-bold text-[#142024] tabular-nums font-mono">{counts.total}</div>
            </div>
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3.5">
              <div className="text-xs text-[#0F4C5C] font-medium">{pt.present}</div>
              <div className="text-xl font-bold text-[#0F4C5C] tabular-nums font-mono">{counts.present}</div>
            </div>
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3.5">
              <div className="text-xs text-[#526369] font-medium">{pt.excused}</div>
              <div className="text-xl font-bold text-[#142024] tabular-nums font-mono">{counts.excused}</div>
            </div>
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3.5">
              <div className="text-xs text-[#B87014] font-medium">{pt.late}</div>
              <div className="text-xl font-bold text-[#B87014] tabular-nums font-mono">{counts.late}</div>
            </div>
            <div className="bg-white border border-[#C7D4D8] rounded-xl p-3.5 col-span-2 sm:col-span-1">
              <div className="text-xs text-[#9E2A2B] font-medium">{pt.absent}</div>
              <div className="text-xl font-bold text-[#9E2A2B] tabular-nums font-mono">{counts.absent}</div>
            </div>
          </div>

          {/* Printable Sheet Wrapper */}
          <div className="print-sheet bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
            {/* Print-only Header */}
            <div className="print-only p-4">
              <PrintHeader
                title={pt.reportTitle}
                subtitle={`${pt.classLabel}: ${classLabel}`}
                metaLine={`${pt.dateLabel}: ${dateKey} · ${pt.types[attendanceType]} · ${pt.present}: ${counts.present} · ${pt.excused}: ${counts.excused} · ${pt.late}: ${counts.late} · ${pt.absent}: ${counts.absent}`}
              />
            </div>

            {classStudents.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <CalendarCheck className="w-8 h-8 text-[#526369] mx-auto mb-2" />
                <p className="text-sm text-[#526369]">{pt.noStudentsInClass}</p>
              </div>
            ) : (
              <>
                <div className="no-print px-4 py-2.5 border-b border-[#E7EFF1] flex items-center justify-between gap-2 bg-[#F5F8F9]">
                  <span className="text-xs font-semibold text-[#526369]">
                    {classLabel} · {dateKey}
                  </span>
                  <button
                    type="button"
                    onClick={handleMarkAllPresent}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F4C5C] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-4 h-4" />
                    <span>{pt.markAllPresent}</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="print-table w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-xs font-semibold text-[#526369]">
                        <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                        <th className="py-2.5 px-2 whitespace-nowrap">{language === 'SW' ? 'Usajili' : 'Adm No'}</th>
                        <th className="py-2.5 px-2 whitespace-nowrap">{language === 'SW' ? 'Jina Kamili' : 'Full Name'}</th>
                        <th className="py-2.5 px-2 text-center w-10">G</th>
                        <th className="py-2.5 px-2 whitespace-nowrap">{language === 'SW' ? 'Hali' : 'Status'}</th>
                        <th className="py-2.5 pl-2 pr-4">{language === 'SW' ? 'Maoni' : 'Note'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EFF1]">
                      {classStudents.map((st, idx) => {
                        const current = statuses[st.id] || 'PRESENT';
                        return (
                          <tr key={st.id} className="hover:bg-[#F5F8F9]">
                            <td className="py-2 pl-4 pr-2 text-xs text-[#526369] tabular-nums font-mono">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-2 text-xs text-[#526369] font-mono tabular-nums whitespace-nowrap">
                              {st.admissionNo}
                            </td>
                            <td className="py-2 px-2 font-medium text-[#142024] whitespace-nowrap">
                              {st.fullName}
                            </td>
                            <td className="py-2 px-2 text-center text-xs font-semibold">
                              {st.gender}
                            </td>
                            <td className="py-2 px-2 whitespace-nowrap">
                              <div className="no-print inline-flex items-center gap-1">
                                {ATTENDANCE_STATUSES.map((s) => (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() => handleSetStatus(st.id, s)}
                                    title={pt.statuses[s]}
                                    className={`min-h-[32px] px-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${statusPillClass(
                                      s,
                                      current === s
                                    )}`}
                                  >
                                    <span className="sm:hidden">{pt.statusShort[s]}</span>
                                    <span className="hidden sm:inline">{pt.statuses[s]}</span>
                                  </button>
                                ))}
                              </div>
                              <span className="print-only text-xs font-semibold">
                                {pt.statuses[current]}
                              </span>
                            </td>
                            <td className="py-2 pl-2 pr-4 min-w-[140px]">
                              <input
                                type="text"
                                value={notes[st.id] || ''}
                                onChange={(e) =>
                                  setNotes((prev) => ({ ...prev, [st.id]: e.target.value }))
                                }
                                maxLength={FIELD_LIMITS.attendanceNote}
                                placeholder={pt.notePlaceholder}
                                className="no-print w-full min-h-[32px] px-2 rounded border border-[#C7D4D8] text-xs bg-white focus:border-[#0F4C5C]"
                              />
                              <span className="print-only text-xs">{notes[st.id] || ''}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Print Signatures */}
                <div className="print-only px-4 pt-10 pb-2">
                  <div className="grid grid-cols-2 gap-12 text-xs text-[#142024]">
                    <div>
                      <div className="border-b border-[#142024] mb-1.5 h-8" />
                      <div className="font-semibold">{pt.signatureTeacher}</div>
                    </div>
                    <div>
                      <div className="border-b border-[#142024] mb-1.5 h-8" />
                      <div className="font-semibold">{pt.signatureHead}</div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        /* History Tab */
        <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
          {visibleHistoryRecords.length === 0 ? (
            <div className="py-12 px-6 text-center text-sm text-[#526369]">{pt.historyEmpty}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-xs font-semibold text-[#526369]">
                    <th className="py-3 pl-4 pr-3">{pt.dateLabel}</th>
                    <th className="py-3 px-3">{pt.classLabel}</th>
                    <th className="py-3 px-3">{pt.typeLabel}</th>
                    <th className="py-3 px-3 text-right">{pt.present}</th>
                    <th className="py-3 px-3 text-right">{pt.excused}</th>
                    <th className="py-3 px-3 text-right">{pt.late}</th>
                    <th className="py-3 px-3 text-right">{pt.absent}</th>
                    <th className="py-3 pl-3 pr-4 text-right">{language === 'SW' ? 'Vitendo' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EFF1]">
                  {visibleHistoryRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#F5F8F9]">
                      <td className="py-2.5 pl-4 pr-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {rec.dateKey}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-[#142024] whitespace-nowrap">
                        {rec.className}
                        {rec.stream ? ` ${rec.stream}` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-[#526369] whitespace-nowrap">
                        {rec.attendanceType ? pt.types[rec.attendanceType] : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-[#0F4C5C] tabular-nums">
                        {rec.presentCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-[#526369] tabular-nums">
                        {rec.excusedCount ?? 0}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-[#B87014] tabular-nums">
                        {rec.lateCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-[#9E2A2B] tabular-nums">
                        {rec.absentCount}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleLoadRecord(rec)}
                            className="inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg bg-[#CBE7F0]/55 text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0] cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>{pt.loadRecord}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            aria-label="Delete"
                            className="min-w-[32px] min-h-[32px] rounded-lg inline-flex items-center justify-center text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Absentee SMS Modal */}
      <Modal
        open={smsModalOpen}
        onClose={() => setSmsModalOpen(false)}
        title={pt.absenteeModalTitle}
        subtitle={pt.absenteeModalSubtitle}
        size="lg"
      >
        {absentStudents.length === 0 ? (
          <p className="text-sm text-[#526369] text-center py-6">{pt.noAbsentees}</p>
        ) : (
          <div className="divide-y divide-[#E7EFF1]">
            {absentStudents.map((st) => (
              <div
                key={st.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#142024]">{st.fullName}</div>
                  <div className="text-xs text-[#526369] font-mono">
                    {st.parentPhone || pt.noPhone}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyMsg(st.fullName)}
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg border border-[#C7D4D8] text-xs font-medium hover:bg-[#E7EFF1] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{pt.copyMsg}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!st.parentPhone}
                    onClick={() =>
                      st.parentPhone && handleAbsenteeSimSms(st.id, st.fullName, st.parentPhone)
                    }
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A46] disabled:opacity-45 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{pt.openSms}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!st.parentPhone || sendingId === st.id}
                    onClick={() =>
                      st.parentPhone && handleAbsenteeEhub(st.id, st.fullName, st.parentPhone)
                    }
                    className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg bg-[#B87014] text-white text-xs font-semibold hover:bg-[#965A0E] disabled:opacity-45 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sendingId === st.id ? '...' : pt.sendEhub}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        message={pt.deleteConfirm}
        loading={deleting}
      />
    </div>
  );
};
