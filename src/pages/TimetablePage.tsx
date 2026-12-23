import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Printer, Wand2, Trash2, Pencil, AlertCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_B_TRANSLATIONS } from '../i18n/phaseBTranslations';
import {
  createTimetableSlot,
  updateTimetableSlot,
  deleteTimetableSlot,
  replaceClassTimetable,
  type TimetableSlotInput,
} from '../lib/firestoreService';
import {
  DAYS_OF_WEEK,
  STANDARD_PERIODS,
  FIELD_LIMITS,
  type DayOfWeek,
  type TimetableSlot,
} from '../types/models';
import { PrintHeader } from '../components/PrintHeader';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export const TimetablePage: React.FC = () => {
  const { schoolId, language, classes, subjects, teachers, timetableSlots, notify } = useApp();
  const pt = PHASE_B_TRANSLATIONS[language].timetable;

  const [classId, setClassId] = useState<string>(() => classes[0]?.id || '');
  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>('MON');
  const [periodNumber, setPeriodNumber] = useState<number>(1);
  const [subjectId, setSubjectId] = useState<string>('');
  const [teacherId, setTeacherId] = useState<string>('');
  const [room, setRoom] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [conflictMsg, setConflictMsg] = useState<string>('');

  const [deleteTarget, setDeleteTarget] = useState<TimetableSlot | null>(null);
  const [autoGenConfirm, setAutoGenConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!classId && classes.length > 0) setClassId(classes[0].id);
  }, [classes, classId]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === classId) || null,
    [classes, classId]
  );

  const classSlots = useMemo(
    () => timetableSlots.filter((s) => s.classId === classId),
    [timetableSlots, classId]
  );

  const slotMap = useMemo(() => {
    const map = new Map<string, TimetableSlot>();
    for (const slot of classSlots) {
      map.set(`${slot.dayOfWeek}-${slot.periodNumber}`, slot);
    }
    return map;
  }, [classSlots]);

  const applicableSubjects = useMemo(() => {
    if (!selectedClass) return subjects;
    const matched = subjects.filter(
      (s) => s.level === selectedClass.level || s.classId === selectedClass.id
    );
    return matched.length > 0 ? matched : subjects;
  }, [subjects, selectedClass]);

  const canBuild = classes.length > 0 && subjects.length > 0 && teachers.length > 0;

  const findTeacherConflict = (
    targetTeacherId: string,
    targetDay: DayOfWeek,
    targetPeriod: number,
    ignoreSlotId?: string
  ): TimetableSlot | null => {
    return (
      timetableSlots.find(
        (s) =>
          s.id !== ignoreSlotId &&
          s.teacherId === targetTeacherId &&
          s.dayOfWeek === targetDay &&
          s.periodNumber === targetPeriod
      ) || null
    );
  };

  const openCellModal = (day: DayOfWeek, period: number, existing?: TimetableSlot) => {
    setConflictMsg('');
    if (existing) {
      setEditingSlot(existing);
      setDayOfWeek(existing.dayOfWeek);
      setPeriodNumber(existing.periodNumber);
      setSubjectId(existing.subjectId);
      setTeacherId(existing.teacherId);
      setRoom(existing.room || '');
    } else {
      setEditingSlot(null);
      setDayOfWeek(day);
      setPeriodNumber(period);
      setSubjectId(applicableSubjects[0]?.id || subjects[0]?.id || '');
      setTeacherId(teachers[0]?.id || '');
      setRoom('');
    }
    setSlotModalOpen(true);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolId || !selectedClass) return;
    const sub = subjects.find((s) => s.id === subjectId);
    const tr = teachers.find((t) => t.id === teacherId);
    const periodMeta = STANDARD_PERIODS.find((p) => p.periodNumber === periodNumber) || STANDARD_PERIODS[0];
    if (!sub || !tr) return;

    // Check teacher double-booking conflict
    const conflict = findTeacherConflict(tr.id, dayOfWeek, periodNumber, editingSlot?.id);
    if (conflict) {
      setConflictMsg(`${pt.conflictError} ${conflict.className} (${conflict.subjectCode})`);
      return;
    }

    setSaving(true);
    try {
      const payload: TimetableSlotInput = {
        classId: selectedClass.id,
        className: `${selectedClass.name}${selectedClass.stream ? ` ${selectedClass.stream}` : ''}`,
        dayOfWeek,
        periodNumber,
        startTime: periodMeta.startTime,
        endTime: periodMeta.endTime,
        subjectId: sub.id,
        subjectCode: sub.code,
        subjectName: sub.name,
        teacherId: tr.id,
        teacherName: tr.fullName,
        room: room.trim() || undefined,
      };
      if (editingSlot) {
        await updateTimetableSlot(schoolId, editingSlot.id, payload);
      } else {
        await createTimetableSlot(schoolId, payload);
      }
      setSlotModalOpen(false);
      notify(language === 'SW' ? 'Kipindi kimehifadhiwa.' : 'Period saved.');
    } catch (error) {
      console.error(error);
      notify(language === 'SW' ? 'Imeshindwa kuhifadhi kipindi.' : 'Failed to save period.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeleteSlot = async () => {
    if (!schoolId || !deleteTarget) return;
    setBusy(true);
    try {
      await deleteTimetableSlot(schoolId, deleteTarget.id);
      setDeleteTarget(null);
      setSlotModalOpen(false);
      notify(language === 'SW' ? 'Kipindi kimefutwa.' : 'Period deleted.');
    } catch (error) {
      console.error(error);
      notify(language === 'SW' ? 'Imeshindwa kufuta.' : 'Failed to delete.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAutoGenerate = async () => {
    if (!schoolId || !selectedClass || !canBuild) return;
    setBusy(true);
    try {
      const existingIds = classSlots.map((s) => s.id);
      const otherClassSlots = timetableSlots.filter((s) => s.classId !== selectedClass.id);
      const isBusyElsewhere = (tid: string, day: DayOfWeek, p: number) =>
        otherClassSlots.some(
          (s) => s.teacherId === tid && s.dayOfWeek === day && s.periodNumber === p
        );

      const newSlots: TimetableSlotInput[] = [];
      const classLabel = `${selectedClass.name}${selectedClass.stream ? ` ${selectedClass.stream}` : ''}`;
      let subjectIdx = 0;

      for (const day of DAYS_OF_WEEK) {
        for (const period of STANDARD_PERIODS) {
          const sub = applicableSubjects[subjectIdx % applicableSubjects.length];
          subjectIdx++;

          // Match teacher whose subjectSummary mentions subject code/name, or fallback to available teacher
          const matchingTeacher = teachers.find(
            (tr) =>
              !isBusyElsewhere(tr.id, day, period.periodNumber) &&
              tr.subjectSummary &&
              (tr.subjectSummary.toUpperCase().includes(sub.code.toUpperCase()) ||
                tr.subjectSummary.toLowerCase().includes(sub.name.toLowerCase()))
          );
          const fallbackTeacher = teachers.find(
            (tr, idx) =>
              !isBusyElsewhere(tr.id, day, period.periodNumber) &&
              idx >= 0
          );
          const chosenTeacher =
            matchingTeacher ||
            teachers[(subjectIdx - 1) % teachers.length] ||
            fallbackTeacher;

          if (!chosenTeacher) continue;
          // Respect conflict check when another teacher is free
          const teacherToUse = isBusyElsewhere(chosenTeacher.id, day, period.periodNumber)
            ? fallbackTeacher
            : chosenTeacher;
          if (!teacherToUse) continue;

          newSlots.push({
            classId: selectedClass.id,
            className: classLabel,
            dayOfWeek: day,
            periodNumber: period.periodNumber,
            startTime: period.startTime,
            endTime: period.endTime,
            subjectId: sub.id,
            subjectCode: sub.code,
            subjectName: sub.name,
            teacherId: teacherToUse.id,
            teacherName: teacherToUse.fullName,
          });
        }
      }

      const count = await replaceClassTimetable(schoolId, existingIds, newSlots);
      setAutoGenConfirm(false);
      notify(`${pt.generatedSuccess} ${count}`);
    } catch (error) {
      console.error(error);
      notify(language === 'SW' ? 'Imeshindwa kutengeneza ratiba.' : 'Failed to generate timetable.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const classLabel = selectedClass
    ? `${selectedClass.name}${selectedClass.stream ? ` ${selectedClass.stream}` : ''}`
    : '';

  const usedLegend = useMemo(() => {
    const map = new Map<string, { code: string; name: string; teacher: string }>();
    for (const s of classSlots) {
      if (!map.has(s.subjectCode)) {
        map.set(s.subjectCode, { code: s.subjectCode, name: s.subjectName, teacher: s.teacherName });
      }
    }
    return Array.from(map.values());
  }, [classSlots]);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            aria-label={pt.classLabel}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium min-w-[180px]"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.stream ? ` ${c.stream}` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoGenConfirm(true)}
            disabled={!canBuild || busy}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg bg-[#B87014] text-white text-xs sm:text-sm font-semibold hover:bg-[#965A0E] disabled:opacity-45 cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>{pt.autoGenerate}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={classSlots.length === 0}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-[#142024] text-xs sm:text-sm font-semibold hover:bg-[#E7EFF1] disabled:opacity-45 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{pt.printTimetable}</span>
          </button>
        </div>
      </div>

      {!canBuild && (
        <div className="no-print bg-[#FDE7C6]/65 border border-[#B87014]/35 rounded-xl p-4 flex items-start gap-2.5 text-sm text-[#142024]">
          <AlertCircle className="w-5 h-5 text-[#B87014] shrink-0 mt-0.5" />
          <span>{pt.needDataWarning}</span>
        </div>
      )}

      {/* Printable Timetable Grid */}
      <div className="print-sheet bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
        <div className="print-only p-4">
          <PrintHeader title={pt.reportTitle} subtitle={`${pt.classLabel}: ${classLabel}`} />
        </div>

        <div className="overflow-x-auto">
          <table className="print-table w-full border-collapse text-left min-w-[760px]">
            <thead>
              <tr className="bg-[#0F4C5C] text-white text-xs">
                <th className="py-3 px-3 w-28 border-r border-white/15">{pt.period} / {pt.time}</th>
                {DAYS_OF_WEEK.map((day) => (
                  <th key={day} className="py-3 px-3 text-center border-r last:border-r-0 border-white/15">
                    {pt.days[day]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {STANDARD_PERIODS.map((p) => (
                <React.Fragment key={p.periodNumber}>
                  <tr className="border-t border-[#C7D4D8]">
                    <td className="p-2.5 bg-[#E7EFF1]/70 border-r border-[#C7D4D8] align-middle">
                      <div className="text-xs font-bold text-[#0F4C5C] font-mono">
                        P{p.periodNumber}
                      </div>
                      <div className="text-[11px] text-[#526369] font-mono tabular-nums">
                        {p.startTime}–{p.endTime}
                      </div>
                    </td>
                    {DAYS_OF_WEEK.map((day) => {
                      const slot = slotMap.get(`${day}-${p.periodNumber}`);
                      return (
                        <td
                          key={`${day}-${p.periodNumber}`}
                          className="p-1.5 border-r last:border-r-0 border-[#E7EFF1] align-top h-[74px]"
                        >
                          {slot ? (
                            <button
                              type="button"
                              onClick={() => openCellModal(day, p.periodNumber, slot)}
                              className="w-full h-full rounded-lg p-2 bg-[#CBE7F0]/40 hover:bg-[#CBE7F0]/75 border border-[#0F4C5C]/20 text-left transition-colors cursor-pointer group"
                            >
                              <div className="flex items-start justify-between gap-1">
                                <span className="font-mono text-xs font-bold text-[#0F4C5C]">
                                  {slot.subjectCode}
                                </span>
                                <Pencil className="no-print w-3 h-3 text-[#526369] opacity-0 group-hover:opacity-100 shrink-0" />
                              </div>
                              <div className="text-[11px] text-[#142024] truncate font-medium mt-0.5">
                                {slot.teacherName}
                              </div>
                              {slot.room && (
                                <div className="text-[10px] text-[#526369] font-mono truncate">
                                  {slot.room}
                                </div>
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canBuild}
                              onClick={() => openCellModal(day, p.periodNumber)}
                              className="no-print w-full h-full rounded-lg border border-dashed border-[#C7D4D8] hover:border-[#0F4C5C] hover:bg-[#F5F8F9] text-[#526369] hover:text-[#0F4C5C] flex items-center justify-center gap-1 text-[11px] transition-colors cursor-pointer disabled:opacity-40"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>{pt.emptySlot}</span>
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* Break Banner after Period 4 */}
                  {p.periodNumber === 4 && (
                    <tr className="bg-[#FDE7C6]/55 border-t border-[#C7D4D8]">
                      <td
                        colSpan={6}
                        className="py-2 text-center text-xs font-bold tracking-wider text-[#B87014]"
                      >
                        {pt.breakLabel}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend (visible on screen & print) */}
        {usedLegend.length > 0 && (
          <div className="p-4 border-t border-[#E7EFF1]">
            <div className="text-xs font-semibold text-[#526369] mb-2">{pt.legendTitle}</div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#142024]">
              {usedLegend.map((item) => (
                <span key={item.code}>
                  <strong className="font-mono text-[#0F4C5C]">{item.code}</strong>: {item.name} ({item.teacher})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Slot Modal */}
      <Modal
        open={slotModalOpen}
        onClose={() => setSlotModalOpen(false)}
        title={editingSlot ? pt.editSlot : pt.addSlot}
        subtitle={`${pt.days[dayOfWeek]} · P${periodNumber}`}
        size="sm"
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <div>
              {editingSlot && (
                <button
                  type="button"
                  onClick={() => setDeleteTarget(editingSlot)}
                  className="inline-flex items-center gap-1 min-h-[40px] px-3 rounded-lg text-[#9E2A2B] hover:bg-[#FCDAD9]/60 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{language === 'SW' ? 'Futa' : 'Delete'}</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlotModalOpen(false)}
                className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium cursor-pointer"
              >
                {language === 'SW' ? 'Ghairi' : 'Cancel'}
              </button>
              <button
                type="submit"
                form="timetable-slot-form"
                disabled={saving}
                className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
              >
                {saving ? '...' : language === 'SW' ? 'Hifadhi' : 'Save'}
              </button>
            </div>
          </div>
        }
      >
        <form id="timetable-slot-form" onSubmit={handleSaveSlot} className="space-y-4">
          {conflictMsg && (
            <div role="alert" className="p-3 rounded-lg bg-[#FCDAD9] text-[#9E2A2B] text-xs font-medium">
              {conflictMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">{pt.subject} *</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              required
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">{pt.teacher} *</label>
            <select
              value={teacherId}
              onChange={(e) => {
                setTeacherId(e.target.value);
                setConflictMsg('');
              }}
              required
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
            >
              {teachers.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.shortCode} — {tr.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">{pt.room}</label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              maxLength={FIELD_LIMITS.room}
              placeholder={pt.roomPlaceholder}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={autoGenConfirm}
        onClose={() => setAutoGenConfirm(false)}
        onConfirm={handleAutoGenerate}
        title={pt.autoGenerate}
        message={pt.autoGenerateConfirm}
        tone="secondary"
        loading={busy}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteSlot}
        message={pt.deleteConfirm}
        loading={busy}
      />
    </div>
  );
};
