import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Send,
  Copy,
  Lock,
  Search,
  Trash2,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PHASE_B_TRANSLATIONS } from '../i18n/phaseBTranslations';
import { createSmsLog, deleteSmsLog } from '../lib/firestoreService';
import {
  loadLocalSmsConfig,
  saveLocalSmsConfig,
  clearLocalSmsConfig,
  openNativeSms,
  sendEhubSms,
  copyTextToClipboard,
} from '../lib/smsUtils';
import { rankResults, remarkForGrade } from '../lib/necta';
import { FIELD_LIMITS, type SmsLog } from '../types/models';
import { ConfirmDialog } from '../components/ConfirmDialog';

type SmsTab = 'results' | 'general' | 'settings' | 'history';

export const ParentSmsPage: React.FC = () => {
  const { user, profile, language, classes, students, exams, examResults, smsLogs, notify } =
    useApp();
  const pt = PHASE_B_TRANSLATIONS[language].sms;

  const [tab, setTab] = useState<SmsTab>('results');

  // Result reports tab state
  const [selectedExamId, setSelectedExamId] = useState<string>(() => exams[0]?.id || '');

  // General announcement tab state
  const [classFilter, setClassFilter] = useState<string>('');
  const [generalMessage, setGeneralMessage] = useState<string>('');

  // Local eHub config (STRICTLY localStorage — never Firestore!)
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [senderId, setSenderId] = useState('');

  // Sending state
  const [sendingKey, setSendingKey] = useState<string | null>(null);
  const [bulkSending, setBulkSending] = useState(false);

  // History search & delete
  const [historySearch, setHistorySearch] = useState('');
  const [deleteLogTarget, setDeleteLogTarget] = useState<SmsLog | null>(null);
  const [deletingLog, setDeletingLog] = useState(false);

  useEffect(() => {
    const cfg = loadLocalSmsConfig();
    setApiUrl(cfg.apiUrl);
    setApiKey(cfg.apiKey);
    setSenderId(cfg.senderId);
  }, []);

  useEffect(() => {
    if (!selectedExamId && exams.length > 0) setSelectedExamId(exams[0].id);
  }, [exams, selectedExamId]);

  const effectiveSenderId = (senderId || profile?.schoolShortName || 'EMA').trim().slice(0, 15);
  const ehubReady = apiUrl.trim().length > 0 && apiKey.trim().length > 0;

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  const studentById = useMemo(() => {
    const map = new Map<string, (typeof students)[number]>();
    for (const s of students) map.set(s.id, s);
    return map;
  }, [students]);

  const rankedResults = useMemo(() => {
    if (!selectedExam) return [];
    return rankResults(examResults.filter((r) => r.examId === selectedExam.id));
  }, [examResults, selectedExam]);

  const buildResultMessage = (r: (typeof rankedResults)[number]) => {
    if (!selectedExam) return '';
    const school = profile?.schoolShortName || profile?.schoolName || 'EMA';
    const subjectsStr = Object.entries(r.scores || {})
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(', ');
    const remark = remarkForGrade(r.grade, language);

    if (language === 'SW') {
      return `${school} - ${selectedExam.title}: ${pt.templateResultIntro} ${r.studentName} (${selectedExam.className}). Alama: ${subjectsStr}. Jumla: ${r.totalMarks}, Wastani: ${r.average.toFixed(1)}%, Daraja: ${r.grade}, ${r.division} (${r.points}pt), Nafasi: ${r.position}/${rankedResults.length}. Maoni: ${remark}.`.slice(
        0,
        FIELD_LIMITS.smsMessage
      );
    }
    return `${school} - ${selectedExam.title}: ${pt.templateResultIntro} ${r.studentName} (${selectedExam.className}). Marks: ${subjectsStr}. Total: ${r.totalMarks}, Avg: ${r.average.toFixed(1)}%, Grade: ${r.grade}, ${r.division} (${r.points}pt), Pos: ${r.position}/${rankedResults.length}. Remark: ${remark}.`.slice(
      0,
      FIELD_LIMITS.smsMessage
    );
  };

  const targetStudents = useMemo(() => {
    return students
      .filter((s) => (!classFilter || s.classId === classFilter) && Boolean(s.parentPhone?.trim()))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  }, [students, classFilter]);

  const filteredLogs = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return smsLogs.filter((l) => {
      if (!q) return true;
      return `${l.recipientName} ${l.recipientPhone} ${l.message} ${l.smsType}`
        .toLowerCase()
        .includes(q);
    });
  }, [smsLogs, historySearch]);

  const handleOpenSimSms = async (params: {
    studentId?: string;
    name: string;
    phone: string;
    message: string;
    smsType: 'RESULT_REPORT' | 'GENERAL';
  }) => {
    if (!user?.uid) return;
    if (!openNativeSms(params.phone, params.message)) {
      notify(pt.noPhoneWarning, 'error');
      return;
    }
    try {
      await createSmsLog(user.uid, {
        recipientName: params.name,
        recipientPhone: params.phone,
        message: params.message,
        smsType: params.smsType,
        studentId: params.studentId,
      });
      notify(pt.loggedMsg, 'info');
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopy = async (message: string) => {
    const ok = await copyTextToClipboard(message);
    if (ok) notify(pt.copiedMsg, 'info');
  };

  const handleSendSingleEhub = async (params: {
    key: string;
    studentId?: string;
    name: string;
    phone: string;
    message: string;
    smsType: 'RESULT_REPORT' | 'GENERAL';
  }) => {
    if (!user?.uid) return;
    if (!ehubReady) {
      notify(pt.ehubMissingConfig, 'error');
      setTab('settings');
      return;
    }
    setSendingKey(params.key);
    try {
      const res = await sendEhubSms({
        apiUrl,
        apiKey,
        senderId: effectiveSenderId,
        phone: params.phone,
        message: params.message,
      });
      if (!res.ok) {
        notify(res.error || 'SMS failed', 'error');
        return;
      }
      await createSmsLog(user.uid, {
        recipientName: params.name,
        recipientPhone: params.phone,
        message: params.message,
        smsType: params.smsType,
        studentId: params.studentId,
      });
      notify(pt.loggedMsg);
    } finally {
      setSendingKey(null);
    }
  };

  const handleBulkSendResults = async () => {
    if (!user?.uid || !selectedExam) return;
    if (!ehubReady) {
      notify(pt.ehubMissingConfig, 'error');
      setTab('settings');
      return;
    }
    const recipients = rankedResults
      .map((r) => ({ r, phone: studentById.get(r.studentId)?.parentPhone?.trim() || '' }))
      .filter((x) => Boolean(x.phone));
    if (recipients.length === 0) return;

    setBulkSending(true);
    let sent = 0;
    let failed = 0;
    try {
      for (const { r, phone } of recipients) {
        const message = buildResultMessage(r);
        const res = await sendEhubSms({
          apiUrl,
          apiKey,
          senderId: effectiveSenderId,
          phone,
          message,
        });
        if (res.ok) {
          sent++;
          await createSmsLog(user.uid, {
            recipientName: r.studentName,
            recipientPhone: phone,
            message,
            smsType: 'RESULT_REPORT',
            studentId: r.studentId,
          });
        } else {
          failed++;
        }
      }
      notify(
        `${pt.ehubSuccessCount} ${sent}${failed > 0 ? ` · ${pt.ehubFailCount} ${failed}` : ''}`,
        failed > 0 && sent === 0 ? 'error' : 'success'
      );
    } finally {
      setBulkSending(false);
    }
  };

  const handleBulkSendGeneral = async () => {
    if (!user?.uid || !generalMessage.trim()) return;
    if (!ehubReady) {
      notify(pt.ehubMissingConfig, 'error');
      setTab('settings');
      return;
    }
    if (targetStudents.length === 0) return;

    setBulkSending(true);
    let sent = 0;
    let failed = 0;
    const msg = generalMessage.trim().slice(0, FIELD_LIMITS.smsMessage);
    try {
      for (const st of targetStudents) {
        const phone = st.parentPhone?.trim() || '';
        const res = await sendEhubSms({
          apiUrl,
          apiKey,
          senderId: effectiveSenderId,
          phone,
          message: msg,
        });
        if (res.ok) {
          sent++;
          await createSmsLog(user.uid, {
            recipientName: st.fullName,
            recipientPhone: phone,
            message: msg,
            smsType: 'GENERAL',
            studentId: st.id,
          });
        } else {
          failed++;
        }
      }
      notify(
        `${pt.ehubSuccessCount} ${sent}${failed > 0 ? ` · ${pt.ehubFailCount} ${failed}` : ''}`,
        failed > 0 && sent === 0 ? 'error' : 'success'
      );
    } finally {
      setBulkSending(false);
    }
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      saveLocalSmsConfig({ apiUrl, apiKey, senderId });
      notify(pt.settingsSaved);
    } catch {
      notify('Failed to save to localStorage', 'error');
    }
  };

  const handleClearSettings = () => {
    try {
      clearLocalSmsConfig();
      setApiUrl('');
      setApiKey('');
      setSenderId('');
      notify(language === 'SW' ? 'Mipangilio imefutwa.' : 'Settings cleared.', 'info');
    } catch {
      notify('Failed to clear settings', 'error');
    }
  };

  const handleDeleteLog = async () => {
    if (!user?.uid || !deleteLogTarget) return;
    setDeletingLog(true);
    try {
      await deleteSmsLog(user.uid, deleteLogTarget.id);
      setDeleteLogTarget(null);
      notify(language === 'SW' ? 'Imefutwa.' : 'Deleted.');
    } catch (error) {
      console.error(error);
      notify(language === 'SW' ? 'Imeshindwa kufuta.' : 'Failed to delete.', 'error');
    } finally {
      setDeletingLog(false);
    }
  };

  const formatDate = (log: SmsLog) => {
    try {
      const ts = log.createdAt?.toDate?.();
      if (!ts) return '—';
      return ts.toLocaleString(language === 'SW' ? 'sw-TZ' : 'en-GB', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '—';
    }
  };

  const tabs: Array<{ key: SmsTab; label: string }> = [
    { key: 'results', label: pt.tabResults },
    { key: 'general', label: pt.tabGeneral },
    { key: 'settings', label: pt.tabSettings },
    { key: 'history', label: `${pt.tabHistory} (${smsLogs.length})` },
  ];

  return (
    <div className="space-y-5">
      {/* Mode Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#CBE7F0] text-[#0F4C5C] flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-semibold text-[#142024]">{pt.modeRegular}</div>
            <div className="text-xs text-[#526369] mt-0.5 leading-relaxed">{pt.modeRegularDesc}</div>
          </div>
        </div>
        <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#FDE7C6] text-[#B87014] flex items-center justify-center shrink-0">
            <Send className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-[#142024]">{pt.modeEhub}</span>
              {ehubReady && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F4C5C]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Sender: {effectiveSenderId}
                </span>
              )}
            </div>
            <div className="text-xs text-[#526369] mt-0.5 leading-relaxed">{pt.modeEhubDesc}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-[#E7EFF1] border border-[#C7D4D8] w-fit max-w-full">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              tab === item.key
                ? 'bg-white text-[#0F4C5C] shadow-xs'
                : 'text-[#526369] hover:text-[#142024]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Result Reports */}
      {tab === 'results' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              aria-label={pt.selectExam}
              className="min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-semibold min-w-[220px]"
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} — {ex.className}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleBulkSendResults}
              disabled={bulkSending || rankedResults.length === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#B87014] text-white text-xs sm:text-sm font-semibold hover:bg-[#965A0E] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{bulkSending ? pt.sendingProgress : pt.sendBulkBtn}</span>
            </button>
          </div>

          {rankedResults.length === 0 ? (
            <div className="bg-white border border-[#C7D4D8] rounded-xl py-12 px-6 text-center text-sm text-[#526369]">
              {pt.resultNoExam}
            </div>
          ) : (
            <div className="space-y-3">
              {rankedResults.map((r) => {
                const phone = studentById.get(r.studentId)?.parentPhone?.trim() || '';
                const message = buildResultMessage(r);
                return (
                  <div
                    key={r.id}
                    className="bg-white border border-[#C7D4D8] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-mono text-xs font-bold text-[#0F4C5C]">
                          #{r.position}
                        </span>
                        <span className="font-semibold text-[#142024]">{r.studentName}</span>
                        <span className="text-xs text-[#526369] font-mono">
                          {phone || pt.noPhoneWarning}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#526369] leading-relaxed break-words">
                        {message}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(message)}
                        className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg border border-[#C7D4D8] bg-white text-xs font-medium hover:bg-[#E7EFF1] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{pt.copyMessage}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!phone}
                        onClick={() =>
                          handleOpenSimSms({
                            studentId: r.studentId,
                            name: r.studentName,
                            phone,
                            message,
                            smsType: 'RESULT_REPORT',
                          })
                        }
                        className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A46] disabled:opacity-45 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{pt.openSimSms}</span>
                      </button>
                      <button
                        type="button"
                        disabled={!phone || sendingKey === `res-${r.id}`}
                        onClick={() =>
                          handleSendSingleEhub({
                            key: `res-${r.id}`,
                            studentId: r.studentId,
                            name: r.studentName,
                            phone,
                            message,
                            smsType: 'RESULT_REPORT',
                          })
                        }
                        className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg bg-[#B87014] text-white text-xs font-semibold hover:bg-[#965A0E] disabled:opacity-45 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{sendingKey === `res-${r.id}` ? '...' : 'eHub'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: General SMS */}
      {tab === 'general' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#526369] mb-1">
                  {pt.selectClass}
                </label>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm"
                >
                  <option value="">{pt.allClasses}</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.stream ? ` ${c.stream}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <div className="text-sm text-[#526369]">
                  {pt.recipientCount}:{' '}
                  <strong className="text-[#0F4C5C] font-mono tabular-nums">
                    {targetStudents.length}
                  </strong>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-[#526369]">
                  {pt.customMessageLabel}
                </label>
                <span className="text-[11px] text-[#526369] font-mono tabular-nums">
                  {generalMessage.length}/{FIELD_LIMITS.smsMessage} {pt.charsCount}
                </span>
              </div>
              <textarea
                value={generalMessage}
                onChange={(e) => setGeneralMessage(e.target.value)}
                maxLength={FIELD_LIMITS.smsMessage}
                rows={4}
                placeholder={pt.customMessagePlaceholder}
                className="w-full p-3 rounded-lg border border-[#C7D4D8] bg-white text-sm focus:border-[#0F4C5C]"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={!generalMessage.trim()}
                onClick={() => handleCopy(generalMessage)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-xs font-medium hover:bg-[#E7EFF1] disabled:opacity-45 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>{pt.copyMessage}</span>
              </button>
              <button
                type="button"
                disabled={bulkSending || !generalMessage.trim() || targetStudents.length === 0}
                onClick={handleBulkSendGeneral}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-[#B87014] text-white text-xs sm:text-sm font-semibold hover:bg-[#965A0E] disabled:opacity-45 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{bulkSending ? pt.sendingProgress : pt.sendBulkBtn}</span>
              </button>
            </div>
          </div>

          {/* Individual Recipient List for SIM SMS */}
          {generalMessage.trim() && targetStudents.length > 0 && (
            <div className="bg-white border border-[#C7D4D8] rounded-xl divide-y divide-[#E7EFF1]">
              {targetStudents.map((st) => (
                <div
                  key={st.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#142024] truncate">{st.fullName}</div>
                    <div className="text-xs text-[#526369] font-mono">{st.parentPhone}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenSimSms({
                        studentId: st.id,
                        name: st.fullName,
                        phone: st.parentPhone || '',
                        message: generalMessage.trim(),
                        smsType: 'GENERAL',
                      })
                    }
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A46] cursor-pointer shrink-0"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{pt.openSimSms}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: eHub Local Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 max-w-2xl space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FDE7C6] text-[#B87014] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#142024]">{pt.settingsTitle}</h2>
              <p className="text-xs text-[#526369] mt-0.5 leading-relaxed">{pt.settingsHint}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.apiUrlLabel} *
            </label>
            <input
              type="url"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              placeholder={pt.apiUrlPlaceholder}
              autoComplete="off"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] text-sm font-mono focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.apiKeyLabel} *
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="••••••••••••"
              autoComplete="off"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] text-sm font-mono focus:border-[#0F4C5C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {pt.senderIdLabel}
            </label>
            <input
              type="text"
              value={senderId}
              onChange={(e) => setSenderId(e.target.value)}
              maxLength={15}
              placeholder={profile?.schoolShortName || 'EMA'}
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] text-sm font-mono focus:border-[#0F4C5C]"
            />
            <p className="mt-1 text-[11px] text-[#526369]">
              {pt.senderIdHint} <strong className="font-mono text-[#0F4C5C]">{effectiveSenderId}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            {(apiUrl || apiKey || senderId) && (
              <button
                type="button"
                onClick={handleClearSettings}
                className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] text-xs font-semibold text-[#9E2A2B] hover:bg-[#FCDAD9]/50 cursor-pointer"
              >
                {pt.clearSettings}
              </button>
            )}
            <button
              type="submit"
              className="min-h-[40px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer"
            >
              {pt.saveSettings}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: SMS History */}
      {tab === 'history' && (
        <div className="space-y-3">
          <div className="bg-white border border-[#C7D4D8] rounded-xl p-3">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#526369] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder={pt.historySearch}
                className="w-full min-h-[38px] pl-9 pr-3 rounded-lg border border-[#C7D4D8] bg-[#F5F8F9] text-sm focus:bg-white focus:border-[#0F4C5C]"
              />
            </div>
          </div>

          <div className="bg-white border border-[#C7D4D8] rounded-xl overflow-hidden">
            {filteredLogs.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#526369]">{pt.historyEmpty}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#E7EFF1] border-b border-[#C7D4D8] text-[#526369] font-semibold">
                      <th className="py-2.5 pl-4 pr-2 whitespace-nowrap">{pt.recipientHeader}</th>
                      <th className="py-2.5 px-2 whitespace-nowrap">{pt.phoneHeader}</th>
                      <th className="py-2.5 px-2 whitespace-nowrap">{pt.typeHeader}</th>
                      <th className="py-2.5 px-2 min-w-[240px]">{pt.messageHeader}</th>
                      <th className="py-2.5 px-2 whitespace-nowrap">{pt.dateHeader}</th>
                      <th className="py-2.5 pl-2 pr-4 text-right w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EFF1]">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F5F8F9]">
                        <td className="py-2.5 pl-4 pr-2 font-medium text-[#142024] whitespace-nowrap">
                          {log.recipientName}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[#526369] tabular-nums whitespace-nowrap">
                          {log.recipientPhone}
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${
                              log.smsType === 'RESULT_REPORT'
                                ? 'bg-[#CBE7F0] text-[#0F4C5C]'
                                : 'bg-[#E7EFF1] text-[#142024]'
                            }`}
                          >
                            {pt.historyTypes[log.smsType]}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-[#526369] break-words">{log.message}</td>
                        <td className="py-2.5 px-2 font-mono text-[#526369] whitespace-nowrap">
                          {formatDate(log)}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteLogTarget(log)}
                            aria-label="Delete"
                            className="min-w-[30px] min-h-[30px] rounded inline-flex items-center justify-center text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteLogTarget}
        onClose={() => setDeleteLogTarget(null)}
        onConfirm={handleDeleteLog}
        message={pt.deleteLogConfirm}
        loading={deletingLog}
      />
    </div>
  );
};
