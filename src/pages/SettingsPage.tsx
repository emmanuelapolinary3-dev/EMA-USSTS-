import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Save,
  Upload,
  Trash2,
  Plus,
  Pencil,
  Link2,
  X,
  Lock,
  Layers,
  Image as ImageIcon,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  saveSchoolProfile,
  updateSchoolLogo,
  updateSavedAndUnitedStreams,
  createClass,
  updateClass,
  deleteClass,
} from '../lib/firestoreService';
import { resizeImageToBase64, resolveSchoolLogoSrc } from '../lib/imageUtils';
import {
  FIELD_LIMITS,
  PRESET_CLASSES,
  STREAM_LETTERS,
  ALEVEL_COMBINATIONS,
  type SchoolLevel,
  type AcademicTerm,
  type Language,
  type SchoolClass,
} from '../types/models';
import { Modal } from '../components/Modal';
import { AccessControlSettingsCard } from '../components/AccessControlSettingsCard';
import { SchoolMembersSettingsCard } from '../components/SchoolMembersSettingsCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PWAInstallButton } from '../components/PWAControls';
import {
  loadLocalSmsConfig,
  saveLocalSmsConfig,
  clearLocalSmsConfig,
} from '../lib/smsUtils';

export const SettingsPage: React.FC = () => {
  const { user, profile, classes, students, language, setLanguage, t, notify } = useApp();

  // School Profile Form State
  const [schoolName, setSchoolName] = useState('');
  const [schoolShortName, setSchoolShortName] = useState('');
  const [schoolLevel, setSchoolLevel] = useState<SchoolLevel>('O_LEVEL');
  const [region, setRegion] = useState('');
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());
  const [currentTerm, setCurrentTerm] = useState<AcademicTerm>('TERM_1');
  const [profileLang, setProfileLang] = useState<Language>(language);
  const [savingProfile, setSavingProfile] = useState(false);

  // Logo state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Class, Stream & Unite Builder State
  const [classNameInput, setClassNameInput] = useState('');
  const [classLevelInput, setClassLevelInput] = useState<SchoolLevel>('O_LEVEL');
  const [classTeacherInput, setClassTeacherInput] = useState('');
  const [selectedStreams, setSelectedStreams] = useState<string[]>([]);
  const [customStreamInput, setCustomStreamInput] = useState('');
  const [uniteSelection, setUniteSelection] = useState<string[]>([]);
  const [creatingClasses, setCreatingClasses] = useState(false);

  // Edit / Delete Class modals
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [editClassName, setEditClassName] = useState('');
  const [editClassLevel, setEditClassLevel] = useState<SchoolLevel>('O_LEVEL');
  const [editClassStream, setEditClassStream] = useState('');
  const [editClassTeacher, setEditClassTeacher] = useState('');
  const [savingClassEdit, setSavingClassEdit] = useState(false);
  const [deletingClass, setDeletingClass] = useState<SchoolClass | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Local-only SMS API config (NEVER persisted in Firestore)
  const [smsApiUrl, setSmsApiUrl] = useState('');
  const [smsApiKey, setSmsApiKey] = useState('');
  const [smsSenderId, setSmsSenderId] = useState('');

  useEffect(() => {
    const cfg = loadLocalSmsConfig();
    setSmsApiUrl(cfg.apiUrl);
    setSmsApiKey(cfg.apiKey);
    setSmsSenderId(cfg.senderId);
  }, []);

  useEffect(() => {
    if (profile) {
      setSchoolName(profile.schoolName || '');
      setSchoolShortName(profile.schoolShortName || '');
      setSchoolLevel(profile.schoolLevel || 'O_LEVEL');
      setRegion(profile.region || '');
      setAcademicYear(profile.academicYear || new Date().getFullYear());
      setCurrentTerm(profile.currentTerm || 'TERM_1');
      setProfileLang(profile.language || language);
    }
  }, [profile]);

  const savedStreams = useMemo(() => profile?.savedStreams || [], [profile?.savedStreams]);
  const unitedStreams = useMemo(() => profile?.unitedStreams || [], [profile?.unitedStreams]);

  const allAvailableStreams = useMemo(() => {
    const base = new Set<string>([...STREAM_LETTERS, ...ALEVEL_COMBINATIONS, ...savedStreams, ...unitedStreams]);
    return Array.from(base);
  }, [savedStreams, unitedStreams]);

  const customSavedStreams = useMemo(
    () =>
      savedStreams.filter(
        (s) => !STREAM_LETTERS.includes(s) && !ALEVEL_COMBINATIONS.includes(s) && !unitedStreams.includes(s)
      ),
    [savedStreams, unitedStreams]
  );

  // Group registered classes by class name
  const groupedClasses = useMemo(() => {
    const map = new Map<string, SchoolClass[]>();
    for (const cls of classes) {
      const existing = map.get(cls.name) || [];
      existing.push(cls);
      map.set(cls.name, existing);
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      items: [...items].sort((a, b) => (a.stream || '').localeCompare(b.stream || '')),
    }));
  }, [classes]);

  const studentCountByClass = useMemo(() => {
    const counts = new Map<string, number>();
    for (const st of students) {
      counts.set(st.classId, (counts.get(st.classId) || 0) + 1);
    }
    return counts;
  }, [students]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    const trimmedName = schoolName.trim();
    if (!trimmedName || trimmedName.length > FIELD_LIMITS.schoolName) {
      notify(t.settings.validationSchoolName, 'error');
      return;
    }
    if (academicYear < FIELD_LIMITS.academicYearMin || academicYear > FIELD_LIMITS.academicYearMax) {
      notify(t.settings.validationYear, 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await saveSchoolProfile(user.uid, profile, {
        schoolName: trimmedName,
        schoolShortName,
        schoolLevel,
        region,
        academicYear,
        currentTerm,
        language: profileLang,
      });
      if (profileLang !== language) {
        await setLanguage(profileLang);
      }
      notify(t.common.savedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user?.uid) return;
    setUploadingLogo(true);
    try {
      const base64 = await resizeImageToBase64(file, 200, FIELD_LIMITS.schoolLogoBase64);
      await updateSchoolLogo(user.uid, base64);
      notify(t.settings.logoSaved);
    } catch (error) {
      console.error(error);
      notify(t.settings.logoError, 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleResetLogo = async () => {
    if (!user?.uid) return;
    setUploadingLogo(true);
    try {
      await updateSchoolLogo(user.uid, '');
      notify(t.settings.logoReset);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const toggleSelectedStream = (stream: string) => {
    setSelectedStreams((prev) =>
      prev.includes(stream) ? prev.filter((s) => s !== stream) : [...prev, stream]
    );
  };

  const toggleUniteStream = (stream: string) => {
    setUniteSelection((prev) =>
      prev.includes(stream) ? prev.filter((s) => s !== stream) : [...prev, stream]
    );
  };

  const handleAddCustomStream = async () => {
    if (!user?.uid) return;
    const cleaned = customStreamInput.trim().toUpperCase().slice(0, FIELD_LIMITS.stream);
    if (!cleaned) return;
    if (allAvailableStreams.includes(cleaned)) {
      notify(t.settings.streamExists, 'info');
      setSelectedStreams((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
      setCustomStreamInput('');
      return;
    }
    const nextSaved = [...savedStreams, cleaned].slice(0, FIELD_LIMITS.savedStreamsMax);
    try {
      await updateSavedAndUnitedStreams(user.uid, nextSaved, unitedStreams);
      setSelectedStreams((prev) => [...prev, cleaned]);
      setCustomStreamInput('');
      notify(t.common.createdSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleRemoveCustomStream = async (stream: string) => {
    if (!user?.uid) return;
    const nextSaved = savedStreams.filter((s) => s !== stream);
    try {
      await updateSavedAndUnitedStreams(user.uid, nextSaved, unitedStreams);
      setSelectedStreams((prev) => prev.filter((s) => s !== stream));
      setUniteSelection((prev) => prev.filter((s) => s !== stream));
      notify(t.common.deletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleCreateUnitedStream = async () => {
    if (!user?.uid) return;
    if (uniteSelection.length < 2) {
      notify(t.settings.uniteNeedTwo, 'error');
      return;
    }
    const combined = uniteSelection.join('+').slice(0, FIELD_LIMITS.stream);
    const nextUnited = unitedStreams.includes(combined)
      ? unitedStreams
      : [...unitedStreams, combined].slice(0, FIELD_LIMITS.unitedStreamsMax);
    const nextSaved = savedStreams.includes(combined)
      ? savedStreams
      : [...savedStreams, combined].slice(0, FIELD_LIMITS.savedStreamsMax);

    try {
      await updateSavedAndUnitedStreams(user.uid, nextSaved, nextUnited);
      setSelectedStreams((prev) => (prev.includes(combined) ? prev : [...prev, combined]));
      setUniteSelection([]);
      notify(`${t.common.createdSuccess} ${combined}`);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleRemoveUnitedStream = async (stream: string) => {
    if (!user?.uid) return;
    const nextUnited = unitedStreams.filter((s) => s !== stream);
    const nextSaved = savedStreams.filter((s) => s !== stream);
    try {
      await updateSavedAndUnitedStreams(user.uid, nextSaved, nextUnited);
      setSelectedStreams((prev) => prev.filter((s) => s !== stream));
      notify(t.common.deletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleRegisterClasses = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    const cleanName = classNameInput.trim().toUpperCase().slice(0, FIELD_LIMITS.className);
    if (!cleanName) {
      notify(t.settings.validationClassName, 'error');
      return;
    }

    setCreatingClasses(true);
    try {
      const targets = selectedStreams.length > 0 ? selectedStreams : [''];
      let created = 0;
      for (const stream of targets) {
        const exists = classes.some(
          (c) => c.name.toUpperCase() === cleanName && (c.stream || '').toUpperCase() === stream.toUpperCase()
        );
        if (exists) continue;
        await createClass(user.uid, {
          name: cleanName,
          level: classLevelInput,
          stream: stream || undefined,
          classTeacher: classTeacherInput || undefined,
        });
        created++;
      }

      // Sync newly used streams into savedStreams
      const mergedSaved = Array.from(new Set([...savedStreams, ...selectedStreams])).slice(
        0,
        FIELD_LIMITS.savedStreamsMax
      );
      if (mergedSaved.length !== savedStreams.length) {
        await updateSavedAndUnitedStreams(user.uid, mergedSaved, unitedStreams);
      }

      setSelectedStreams([]);
      setClassTeacherInput('');
      notify(`${t.settings.classCreatedCount} ${created}`);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setCreatingClasses(false);
    }
  };

  const openEditClass = (cls: SchoolClass) => {
    setEditingClass(cls);
    setEditClassName(cls.name);
    setEditClassLevel(cls.level);
    setEditClassStream(cls.stream || '');
    setEditClassTeacher(cls.classTeacher || '');
  };

  const handleSaveClassEdit = async () => {
    if (!user?.uid || !editingClass) return;
    const cleanName = editClassName.trim().toUpperCase().slice(0, FIELD_LIMITS.className);
    if (!cleanName) {
      notify(t.settings.validationClassName, 'error');
      return;
    }
    setSavingClassEdit(true);
    try {
      await updateClass(user.uid, editingClass.id, {
        name: cleanName,
        level: editClassLevel,
        stream: editClassStream.trim().toUpperCase() || undefined,
        classTeacher: editClassTeacher.trim() || undefined,
      });
      setEditingClass(null);
      notify(t.common.updatedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setSavingClassEdit(false);
    }
  };

  const handleConfirmDeleteClass = async () => {
    if (!user?.uid || !deletingClass) return;
    const count = studentCountByClass.get(deletingClass.id) || 0;
    if (count > 0) {
      notify(t.settings.classDeleteHasStudents, 'error');
      setDeletingClass(null);
      return;
    }
    setDeletingBusy(true);
    try {
      await deleteClass(user.uid, deletingClass.id);
      setDeletingClass(null);
      notify(t.common.deletedSuccess);
    } catch (error) {
      console.error(error);
      notify(t.common.errorGeneric, 'error');
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleSaveLocalSms = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      saveLocalSmsConfig({ apiUrl: smsApiUrl, apiKey: smsApiKey, senderId: smsSenderId });
      notify(t.settings.localSmsSaved);
    } catch {
      notify(t.common.errorGeneric, 'error');
    }
  };

  const handleClearLocalSms = () => {
    try {
      clearLocalSmsConfig();
      setSmsApiUrl('');
      setSmsApiKey('');
      setSmsSenderId('');
      notify(t.common.deletedSuccess);
    } catch {
      notify(t.common.errorGeneric, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[#526369]">{t.settings.subtitle}</p>
      </div>

      {/* Section 1: School Profile + Custom School Logo */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#142024]">{t.settings.profileSection}</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.schoolName} *
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                maxLength={FIELD_LIMITS.schoolName}
                placeholder={t.settings.schoolNamePlaceholder}
                required
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.schoolShortName}
              </label>
              <input
                type="text"
                value={schoolShortName}
                onChange={(e) => setSchoolShortName(e.target.value)}
                maxLength={FIELD_LIMITS.schoolShortName}
                placeholder={t.settings.schoolShortNamePlaceholder}
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.schoolLevel} *
              </label>
              <select
                value={schoolLevel}
                onChange={(e) => setSchoolLevel(e.target.value as SchoolLevel)}
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] focus:border-[#0F4C5C]"
              >
                <option value="PRIMARY">{t.levels.PRIMARY}</option>
                <option value="O_LEVEL">{t.levels.O_LEVEL}</option>
                <option value="A_LEVEL">{t.levels.A_LEVEL}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.region}
              </label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                maxLength={FIELD_LIMITS.region}
                placeholder={t.settings.regionPlaceholder}
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.academicYear} *
              </label>
              <input
                type="number"
                value={academicYear}
                onChange={(e) => setAcademicYear(Number(e.target.value))}
                min={FIELD_LIMITS.academicYearMin}
                max={FIELD_LIMITS.academicYearMax}
                required
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] tabular-nums font-mono focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.currentTerm} *
              </label>
              <select
                value={currentTerm}
                onChange={(e) => setCurrentTerm(e.target.value as AcademicTerm)}
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] focus:border-[#0F4C5C]"
              >
                <option value="TERM_1">{t.terms.TERM_1}</option>
                <option value="TERM_2">{t.terms.TERM_2}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.language} *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['SW', 'EN'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setProfileLang(lang)}
                    className={`min-h-[42px] rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                      profileLang === lang
                        ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                        : 'bg-white border-[#C7D4D8] text-[#142024] hover:bg-[#E7EFF1]'
                    }`}
                  >
                    {lang === 'SW' ? 'Kiswahili (SW)' : 'English (EN)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2.5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{savingProfile ? t.common.saving : t.settings.saveProfile}</span>
            </button>
          </div>
        </form>

        {/* Custom Logo Panel */}
        <div className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#142024]">{t.settings.logoSection}</h2>
            <p className="mt-1 text-xs text-[#526369] leading-relaxed">{t.settings.logoHint}</p>

            <div className="mt-5 flex flex-col items-center justify-center py-5 rounded-xl bg-[#F5F8F9] border border-dashed border-[#C7D4D8]">
              {profile?.schoolLogoBase64 ? (
                <img
                  src={resolveSchoolLogoSrc(profile.schoolLogoBase64)}
                  alt={profile.schoolName}
                  className="w-24 h-24 rounded-xl object-contain bg-white border border-[#C7D4D8] p-1"
                />
              ) : (
                <div className="w-24 h-24 rounded-xl bg-[#E7EFF1] text-[#526369] flex items-center justify-center">
                  <ImageIcon className="w-9 h-9" />
                </div>
              )}
              {profile?.schoolLogoBase64 && (
                <span className="mt-2 text-[11px] text-[#526369] tabular-nums font-mono">
                  {Math.round(profile.schoolLogoBase64.length / 1024)} KB Base64
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingLogo}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-medium hover:bg-[#0B3A46] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-4 h-4" />
              <span>{uploadingLogo ? t.common.saving : t.settings.uploadLogo}</span>
            </button>
            {profile?.schoolLogoBase64 && (
              <button
                type="button"
                onClick={handleResetLogo}
                disabled={uploadingLogo}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-[#9E2A2B] text-sm font-medium hover:bg-[#FCDAD9]/50 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.settings.resetLogo}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Class, Stream & Unite Builder */}
      <section className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-6">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#142024] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#0F4C5C]" />
            <span>{t.settings.classBuilderSection}</span>
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#526369]">
            {t.settings.classBuilderSubtitle}
          </p>
        </div>

        {/* Preset Classes */}
        <div>
          <div className="text-xs font-medium text-[#526369] mb-2">
            {t.settings.presetClassesLabel}
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_CLASSES.map((preset) => {
              const active = classNameInput.toUpperCase() === preset.name;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setClassNameInput(preset.name);
                    setClassLevelInput(preset.level);
                  }}
                  className={`min-h-[38px] px-3.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                      : 'bg-[#F5F8F9] border-[#C7D4D8] text-[#142024] hover:bg-[#CBE7F0]/50'
                  }`}
                >
                  {preset.name} · {preset.level === 'O_LEVEL' ? 'O-Level' : 'A-Level'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Class Form + Streams */}
        <form onSubmit={handleRegisterClasses} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.customClassName} *
              </label>
              <input
                type="text"
                value={classNameInput}
                onChange={(e) => setClassNameInput(e.target.value)}
                maxLength={FIELD_LIMITS.className}
                placeholder={t.settings.customClassPlaceholder}
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] uppercase focus:border-[#0F4C5C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.classLevelLabel} *
              </label>
              <select
                value={classLevelInput}
                onChange={(e) => setClassLevelInput(e.target.value as SchoolLevel)}
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] focus:border-[#0F4C5C]"
              >
                <option value="PRIMARY">{t.levels.PRIMARY}</option>
                <option value="O_LEVEL">{t.levels.O_LEVEL}</option>
                <option value="A_LEVEL">{t.levels.A_LEVEL}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.classTeacherOptional}
              </label>
              <input
                type="text"
                value={classTeacherInput}
                onChange={(e) => setClassTeacherInput(e.target.value)}
                maxLength={FIELD_LIMITS.classTeacher}
                className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#C7D4D8] bg-white text-sm text-[#142024] focus:border-[#0F4C5C]"
              />
            </div>
          </div>

          {/* A-Z Stream Letters */}
          <div>
            <div className="text-xs font-medium text-[#526369] mb-2">
              {t.settings.streamLettersLabel}
            </div>
            <div className="grid grid-cols-7 sm:grid-cols-13 gap-1.5">
              {STREAM_LETTERS.map((letter) => {
                const selected = selectedStreams.includes(letter);
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => toggleSelectedStream(letter)}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold font-mono transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                        : 'bg-white border-[#C7D4D8] text-[#142024] hover:bg-[#CBE7F0]/40'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          </div>

          {/* A-Level Combinations */}
          <div>
            <div className="text-xs font-medium text-[#526369] mb-2">
              {t.settings.aLevelCombosLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALEVEL_COMBINATIONS.map((combo) => {
                const selected = selectedStreams.includes(combo);
                return (
                  <button
                    key={combo}
                    type="button"
                    onClick={() => toggleSelectedStream(combo)}
                    className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold font-mono transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#B87014] border-[#B87014] text-white'
                        : 'bg-white border-[#C7D4D8] text-[#142024] hover:bg-[#FDE7C6]/50'
                    }`}
                  >
                    {combo}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Streams */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E7EFF1]">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1.5">
                {t.settings.customStreamLabel}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customStreamInput}
                  onChange={(e) => setCustomStreamInput(e.target.value)}
                  maxLength={FIELD_LIMITS.stream}
                  placeholder={t.settings.customStreamPlaceholder}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomStream();
                    }
                  }}
                  className="flex-1 min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm uppercase focus:border-[#0F4C5C]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomStream}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-[#0F4C5C] text-[#0F4C5C] text-xs font-semibold hover:bg-[#CBE7F0]/50 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.common.add}</span>
                </button>
              </div>
              {customSavedStreams.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {customSavedStreams.map((stream) => {
                    const selected = selectedStreams.includes(stream);
                    return (
                      <div
                        key={stream}
                        className={`inline-flex items-center rounded-lg border overflow-hidden text-xs font-semibold font-mono ${
                          selected
                            ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white'
                            : 'bg-[#F5F8F9] border-[#C7D4D8] text-[#142024]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSelectedStream(stream)}
                          className="px-2.5 min-h-[32px] cursor-pointer"
                        >
                          {stream}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomStream(stream)}
                          aria-label={`Remove ${stream}`}
                          className="px-1.5 min-h-[32px] hover:bg-[#9E2A2B] hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Unite Streams Builder */}
            <div>
              <div className="text-xs font-medium text-[#526369] mb-1">
                {t.settings.uniteStreamsLabel}
              </div>
              <p className="text-[11px] text-[#526369] mb-2">{t.settings.uniteStreamsHint}</p>
              <div className="flex flex-wrap gap-1 mb-2.5 max-h-24 overflow-y-auto p-2 rounded-lg bg-[#F5F8F9] border border-[#E7EFF1]">
                {STREAM_LETTERS.slice(0, 12)
                  .concat(ALEVEL_COMBINATIONS, customSavedStreams)
                  .map((s) => {
                    const active = uniteSelection.includes(s);
                    return (
                      <button
                        key={`unite-${s}`}
                        type="button"
                        onClick={() => toggleUniteStream(s)}
                        className={`px-2 py-1 rounded text-[11px] font-semibold font-mono border cursor-pointer ${
                          active
                            ? 'bg-[#B87014] border-[#B87014] text-white'
                            : 'bg-white border-[#C7D4D8] text-[#142024] hover:bg-[#FDE7C6]/40'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#526369] font-mono">
                  {t.settings.selectedForUnite}:{' '}
                  <strong className="text-[#142024]">
                    {uniteSelection.length > 0 ? uniteSelection.join('+') : '—'}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={handleCreateUnitedStream}
                  disabled={uniteSelection.length < 2}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-[#B87014] text-white text-xs font-semibold hover:bg-[#965A0E] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{t.settings.createUnitedStream}</span>
                </button>
              </div>
              {unitedStreams.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {unitedStreams.map((u) => {
                    const selected = selectedStreams.includes(u);
                    return (
                      <div
                        key={u}
                        className={`inline-flex items-center rounded-lg border overflow-hidden text-xs font-semibold font-mono ${
                          selected
                            ? 'bg-[#B87014] border-[#B87014] text-white'
                            : 'bg-[#FDE7C6]/50 border-[#B87014]/40 text-[#B87014]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSelectedStream(u)}
                          className="px-2.5 min-h-[32px] cursor-pointer"
                        >
                          {u}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveUnitedStream(u)}
                          aria-label={`Remove ${u}`}
                          className="px-1.5 min-h-[32px] hover:bg-[#9E2A2B] hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7EFF1]">
            <div className="text-xs text-[#526369]">
              {selectedStreams.length > 0 ? (
                <span>
                  {t.common.selectedCount}:{' '}
                  <strong className="text-[#0F4C5C] font-mono">{selectedStreams.join(', ')}</strong>
                </span>
              ) : (
                <span>{t.settings.noStream}</span>
              )}
            </div>
            <button
              type="submit"
              disabled={creatingClasses}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>
                {creatingClasses
                  ? t.common.saving
                  : selectedStreams.length > 0
                    ? `${t.settings.registerClassWithStreams} (${selectedStreams.length})`
                    : t.settings.registerClassBtn}
              </span>
            </button>
          </div>
        </form>

        {/* Registered Classes Grouped by Name */}
        <div className="pt-5 border-t border-[#E7EFF1]">
          <h3 className="text-sm font-semibold text-[#142024] mb-3">
            {t.settings.registeredClassesTitle} ({classes.length})
          </h3>

          {groupedClasses.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F5F8F9] border border-dashed border-[#C7D4D8] text-center text-sm text-[#526369]">
              {t.settings.registeredClassesEmpty}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groupedClasses.map((group) => (
                <div
                  key={group.name}
                  className="border border-[#C7D4D8] rounded-xl overflow-hidden bg-[#F5F8F9]/60"
                >
                  <div className="px-4 py-2.5 bg-[#E7EFF1] border-b border-[#C7D4D8] flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0F4C5C]">{group.name}</span>
                    <span className="text-xs text-[#526369] tabular-nums font-mono">
                      {group.items.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#E7EFF1] bg-white">
                    {group.items.map((cls) => {
                      const sCount = studentCountByClass.get(cls.id) || 0;
                      return (
                        <div
                          key={cls.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-sm font-medium text-[#142024]">
                              <span className="font-mono">{cls.stream || t.settings.noStream}</span>
                              <span className="text-[#526369] text-xs font-normal">
                                · {t.levels[cls.level]}
                              </span>
                            </div>
                            <div className="text-xs text-[#526369] truncate">
                              {sCount} {t.dashboard.kpiStudents.toLowerCase()}
                              {cls.classTeacher ? ` · ${cls.classTeacher}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditClass(cls)}
                              aria-label={t.common.edit}
                              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#0F4C5C] hover:bg-[#CBE7F0]/50 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingClass(cls)}
                              aria-label={t.common.delete}
                              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#9E2A2B] hover:bg-[#FCDAD9]/60 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 3: Local-Only SMS API Key & PWA Install */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveLocalSms}
          className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#FDE7C6] text-[#B87014] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#142024]">
                {t.settings.localSmsSection}
              </h2>
              <p className="mt-0.5 text-xs text-[#526369] leading-relaxed">
                {t.settings.localSmsHint}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                eHub API URL
              </label>
              <input
                type="url"
                value={smsApiUrl}
                onChange={(e) => setSmsApiUrl(e.target.value)}
                autoComplete="off"
                placeholder="https://api.ehub.example/v1/sms"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-mono focus:border-[#0F4C5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.settings.localSmsKeyLabel}
              </label>
              <input
                type="password"
                value={smsApiKey}
                onChange={(e) => setSmsApiKey(e.target.value)}
                autoComplete="off"
                placeholder="••••••••••••"
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-mono focus:border-[#0F4C5C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#526369] mb-1">
                {t.settings.localSmsSenderLabel}
              </label>
              <input
                type="text"
                value={smsSenderId}
                onChange={(e) => setSmsSenderId(e.target.value)}
                maxLength={15}
                placeholder={profile?.schoolShortName || 'EMA_SCHOOL'}
                className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] bg-white text-sm font-mono focus:border-[#0F4C5C]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {(smsApiUrl || smsApiKey || smsSenderId) && (
              <button
                type="button"
                onClick={handleClearLocalSms}
                className="min-h-[38px] px-3.5 rounded-lg border border-[#C7D4D8] text-xs font-medium text-[#9E2A2B] hover:bg-[#FCDAD9]/50 cursor-pointer"
              >
                {t.settings.localSmsClear}
              </button>
            )}
            <button
              type="submit"
              className="min-h-[38px] px-4 rounded-lg bg-[#0F4C5C] text-white text-xs font-semibold hover:bg-[#0B3A46] cursor-pointer"
            >
              {t.settings.localSmsSave}
            </button>
          </div>
        </form>

        <div className="bg-white border border-[#C7D4D8] rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#CBE7F0] text-[#0F4C5C] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-[#142024]">
                {t.settings.pwaSection}
              </h2>
              <p className="mt-0.5 text-xs text-[#526369] leading-relaxed">{t.settings.pwaHint}</p>
            </div>
          </div>
          <div>
            <PWAInstallButton variant="card" />
          </div>
        </div>
      </div>

      {/* Edit Class Modal */}
      <Modal
        open={!!editingClass}
        onClose={() => setEditingClass(null)}
        title={t.settings.editClassTitle}
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingClass(null)}
              className="min-h-[40px] px-4 rounded-lg border border-[#C7D4D8] bg-white text-sm font-medium text-[#142024] hover:bg-[#E7EFF1] cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleSaveClassEdit}
              disabled={savingClassEdit}
              className="min-h-[40px] px-4 rounded-lg bg-[#0F4C5C] text-white text-sm font-semibold hover:bg-[#0B3A46] cursor-pointer disabled:opacity-60"
            >
              {savingClassEdit ? t.common.saving : t.common.save}
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.settings.customClassName} *
            </label>
            <input
              type="text"
              value={editClassName}
              onChange={(e) => setEditClassName(e.target.value)}
              maxLength={FIELD_LIMITS.className}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.settings.classLevelLabel}
            </label>
            <select
              value={editClassLevel}
              onChange={(e) => setEditClassLevel(e.target.value as SchoolLevel)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            >
              <option value="PRIMARY">{t.levels.PRIMARY}</option>
              <option value="O_LEVEL">{t.levels.O_LEVEL}</option>
              <option value="A_LEVEL">{t.levels.A_LEVEL}</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.common.stream}
            </label>
            <input
              type="text"
              value={editClassStream}
              onChange={(e) => setEditClassStream(e.target.value)}
              maxLength={FIELD_LIMITS.stream}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm uppercase font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#526369] mb-1">
              {t.settings.classTeacherOptional}
            </label>
            <input
              type="text"
              value={editClassTeacher}
              onChange={(e) => setEditClassTeacher(e.target.value)}
              maxLength={FIELD_LIMITS.classTeacher}
              className="w-full min-h-[40px] px-3 rounded-lg border border-[#C7D4D8] text-sm"
            />
          </div>
        </div>
      </Modal>

      {/* Delete Class Confirm */}
      <ConfirmDialog
        open={!!deletingClass}
        onClose={() => setDeletingClass(null)}
        onConfirm={handleConfirmDeleteClass}
        message={`${t.settings.deleteClassConfirm} ${
          deletingClass ? `(${deletingClass.name}${deletingClass.stream ? ` ${deletingClass.stream}` : ''})` : ''
        }`}
        confirmLabel={t.common.delete}
        loading={deletingBusy}
      />
      <SchoolMembersSettingsCard />
      <AccessControlSettingsCard />
    </div>
  );
};
