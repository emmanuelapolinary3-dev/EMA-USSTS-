import React, { useEffect, useRef, useState } from 'react';
import {
  Megaphone,
  Upload,
  Trash2,
  Share2,
  Download,
  Image as ImageIcon,
  Save,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import {
  compressAnnouncementImage,
  deleteSharedAnnouncement,
  downloadAnnouncementImage,
  getAnnouncement,
  saveSharedAnnouncement,
  shareAnnouncement,
  subscribeAnnouncement,
  type AnnouncementCategory,
  type SchoolAnnouncement,
} from '../lib/announcementStore';

const CATEGORY_OPTIONS: Array<{
  value: AnnouncementCategory;
  sw: string;
  en: string;
}> = [
  { value: 'ANNOUNCEMENT', sw: 'Tangazo la Kawaida', en: 'General Announcement' },
  { value: 'URGENT', sw: 'Muhimu Sana', en: 'Urgent Notice' },
  { value: 'EVENT', sw: 'Tukio la Shule', en: 'School Event' },
  { value: 'EXAM', sw: 'Taarifa ya Mtihani', en: 'Exam Notice' },
];

export const AnnouncementManagerCard: React.FC = () => {
  const { user, schoolId, sharedAnnouncement, profile, language, notify, t } = useApp();
  const isSw = language === 'SW';
  const schoolName = profile?.schoolName || t.dashboard.defaultSchoolName;
  const activeSchoolId = schoolId || user?.uid || '';

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState<SchoolAnnouncement | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('ANNOUNCEMENT');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [imageName, setImageName] = useState<string | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  const [processingImg, setProcessingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const hydrateFrom = (existing: SchoolAnnouncement | null) => {
    setSaved(existing);
    if (existing) {
      setTitle(existing.title);
      setMessage(existing.message);
      setCategory(existing.category);
      setImageDataUrl(existing.imageDataUrl);
      setImageName(existing.imageName);
    } else {
      setTitle('');
      setMessage('');
      setCategory('ANNOUNCEMENT');
      setImageDataUrl(undefined);
      setImageName(undefined);
    }
  };

  useEffect(() => {
    if (sharedAnnouncement) {
      hydrateFrom(sharedAnnouncement);
      return;
    }
    void getAnnouncement(activeSchoolId).then(hydrateFrom);
    return subscribeAnnouncement(() => {
      void getAnnouncement(activeSchoolId).then(setSaved);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSchoolId, sharedAnnouncement?.updatedAt]);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify(
        isSw ? 'Tafadhali chagua faili la picha (JPG, PNG au WebP).' : 'Please select an image file (JPG, PNG, or WebP).',
        'error'
      );
      return;
    }
    setProcessingImg(true);
    try {
      const compressed = await compressAnnouncementImage(file, 1600);
      setImageDataUrl(compressed);
      setImageName(file.name);
    } catch {
      notify(
        isSw ? 'Imeshindwa kusoma picha hii.' : 'Failed to process this image.',
        'error'
      );
    } finally {
      setProcessingImg(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageDataUrl && !title.trim() && !message.trim()) {
      notify(
        isSw
          ? 'Pakia picha ya tangazo au andika kichwa/maelezo kwanza.'
          : 'Upload an announcement image or enter a title/message first.',
        'error'
      );
      return;
    }

    if (!activeSchoolId || !user?.uid) return;
    setSaving(true);
    try {
      const record = await saveSharedAnnouncement(activeSchoolId, user.uid, {
        title,
        message,
        category,
        imageDataUrl,
        imageName,
      });
      setSaved(record);
      notify(
        isSw
          ? 'Tangazo la HD limechapishwa kwa shule nzima kwenye Dashboard.'
          : 'HD announcement published live to every member dashboard.',
        'success'
      );
    } catch {
      notify(
        isSw ? 'Imeshindwa kuhifadhi tangazo.' : 'Could not save announcement.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!activeSchoolId) return;
    setSaving(true);
    try {
      await deleteSharedAnnouncement(activeSchoolId);
      setSaved(null);
      setTitle('');
      setMessage('');
      setCategory('ANNOUNCEMENT');
      setImageDataUrl(undefined);
      setImageName(undefined);
      setConfirmDeleteOpen(false);
      notify(
        isSw ? 'Tangazo limefutwa.' : 'Announcement deleted.',
        'info'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    const target: SchoolAnnouncement = saved || {
      id: 'preview',
      title,
      message,
      category,
      imageDataUrl,
      imageName,
      updatedAt: new Date().toISOString(),
    };
    const result = await shareAnnouncement(target, schoolName);
    if (result === 'copied') {
      notify(
        isSw
          ? 'Ujumbe umenakiliwa na picha imepakuliwa tayari kushiriki!'
          : 'Message copied and HD image downloaded ready to share!',
        'success'
      );
    } else if (result === 'downloaded') {
      notify(
        isSw ? 'Picha ya HD imepakuliwa ili uitume.' : 'HD image downloaded ready to share.',
        'success'
      );
    } else if (result === 'unsupported') {
      notify(
        isSw ? 'Kifaa hiki hakiungi mkono kushiriki moja kwa moja.' : 'Direct sharing is not supported on this browser.',
        'info'
      );
    }
  };

  const handleDownload = () => {
    const target: SchoolAnnouncement = {
      id: 'preview',
      title,
      message,
      category,
      imageDataUrl,
      imageName,
      updatedAt: new Date().toISOString(),
    };
    if (downloadAnnouncementImage(target)) {
      notify(isSw ? 'Picha ya HD imepakuliwa.' : 'HD image downloaded.', 'success');
    }
  };

  return (
    <section className="p-[2.5px] rounded-2xl md:rounded-[26px] bg-gradient-to-r from-[#A21CAF] via-[#0EA5E9] to-[#F59E0B] shadow-[0_16px_38px_-16px_rgba(162,28,175,0.28)]">
      <div className="bg-white rounded-[14px] md:rounded-[24px] p-5 sm:p-6">
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E7EFF1]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F0ABFC] via-[#C026D3] to-[#7E22CE] text-white flex items-center justify-center shadow-[0_8px_18px_-6px_rgba(162,28,175,0.5),inset_0_1.5px_1px_rgba(255,255,255,0.65)] shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#142024]">
                {isSw ? 'Tangazo la HD (Dashboard Display)' : 'HD Announcement (Dashboard Display)'}
              </h3>
              <p className="text-xs sm:text-sm text-[#526369]">
                {isSw
                  ? 'Pakia picha ya tangazo au andika ujumbe hapa — itaonekana moja kwa moja kwenye Dashboard.'
                  : 'Upload an HD announcement poster or write a notice here — displayed live on the Dashboard.'}
              </p>
            </div>
          </div>

          {saved && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isSw ? 'Shiriki' : 'Share'}</span>
              </button>
              {saved.imageDataUrl && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl border border-[#C7D4D8] bg-white hover:bg-[#F1F5F9] text-[#142024] text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isSw ? 'Pakua' : 'Download'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isSw ? 'Futa' : 'Delete'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Form + Live HD Preview Split */}
        <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Controls */}
          <div className="lg:col-span-6 space-y-4">
            {/* Image Dropzone / Picker */}
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                {isSw ? 'Picha ya Tangazo (HD — JPG, PNG au WebP)' : 'Announcement Poster Image (HD — JPG, PNG, or WebP)'}
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleFileSelected(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  void handleFileSelected(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ${
                  dragging
                    ? 'border-[#0284C7] bg-[#E0F2FE]/60'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0284C7]/60 hover:bg-[#F0F9FF]/60'
                }`}
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#0284C7] text-white flex items-center justify-center mx-auto shadow-sm">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="mt-2.5 text-sm font-semibold text-[#0F172A]">
                  {processingImg
                    ? isSw
                      ? 'Inaandaa picha ya HD...'
                      : 'Preparing HD image...'
                    : imageDataUrl
                      ? isSw
                        ? 'Bonyeza kubadilisha picha ya tangazo'
                        : 'Click to replace announcement image'
                      : isSw
                        ? 'Bonyeza kupakia picha au iburute hapa'
                        : 'Click to upload poster or drag & drop here'}
                </div>
                <div className="mt-0.5 text-xs text-[#64748B] truncate">
                  {imageName || (isSw ? 'Inahifadhiwa kwa ubora wa HD (hadi 1600px)' : 'Saved in crisp HD quality (up to 1600px)')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isSw ? 'Kichwa cha Tangazo (Hiari)' : 'Title (Optional)'}
                </label>
                <input
                  type="text"
                  value={title}
                  maxLength={120}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isSw ? 'Mf. Kikao cha Wazazi' : 'e.g. Parents Meeting'}
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#142024] focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isSw ? 'Aina ya Tangazo' : 'Category'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#142024] focus:border-[#0284C7] outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isSw ? opt.sw : opt.en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {isSw ? 'Maelezo / Ujumbe (Hiari)' : 'Message / Caption (Optional)'}
              </label>
              <textarea
                rows={3}
                value={message}
                maxLength={1200}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isSw
                    ? 'Andika maelezo mafupi ya tangazo hili...'
                    : 'Write a short announcement caption...'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] bg-white text-sm text-[#142024] focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 outline-none resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={saving || processingImg}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#0EA5E9] via-[#0284C7] to-[#2563EB] hover:brightness-105 text-white text-sm font-semibold shadow-[0_10px_22px_-8px_rgba(2,132,199,0.55)] cursor-pointer disabled:opacity-60 transition-all"
              >
                <Save className="w-4 h-4" />
                <span>
                  {saving
                    ? t.common.saving
                    : isSw
                      ? 'Hifadhi Tangazo (HD)'
                      : 'Publish HD Announcement'}
                </span>
              </button>
              {imageDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(undefined);
                    setImageName(undefined);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#475569] text-sm font-medium cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>{isSw ? 'Ondoa Picha' : 'Remove Image'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Live HD Preview */}
          <div className="lg:col-span-6">
            <div className="text-xs font-semibold text-[#526369] mb-1.5">
              {isSw ? 'Hakiki (Mwonekano wa Dashboard)' : 'Live Preview (Dashboard Appearance)'}
            </div>
            <div className="rounded-2xl overflow-hidden border border-[#CBD5E1] bg-[#0B1220] shadow-inner">
              {imageDataUrl ? (
                <div className="relative flex items-center justify-center min-h-[220px] max-h-[340px] overflow-hidden bg-[#0B1220]">
                  <img
                    src={imageDataUrl}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-110"
                  />
                  <img
                    src={imageDataUrl}
                    alt={title || (isSw ? 'Tangazo la shule' : 'School announcement')}
                    className="relative z-10 w-full max-h-[340px] object-contain"
                  />
                </div>
              ) : (
                <div className="min-h-[220px] px-6 py-10 flex flex-col items-center justify-center text-center bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F4C5C] text-white/80">
                  <ImageIcon className="w-10 h-10 text-[#38BDF8] mb-2" />
                  <div className="text-sm font-semibold text-white">
                    {title.trim() || (isSw ? 'Hakuna picha iliyopakiwa bado' : 'No poster image uploaded yet')}
                  </div>
                  {message.trim() && (
                    <p className="text-xs text-white/75 mt-1.5 max-w-md line-clamp-3">{message}</p>
                  )}
                </div>
              )}

              {(title.trim() || message.trim()) && imageDataUrl && (
                <div className="px-4 py-3 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white border-t border-white/10">
                  {title.trim() && <div className="text-sm font-bold truncate">{title}</div>}
                  {message.trim() && (
                    <p className="text-xs text-white/80 mt-0.5 line-clamp-2">{message}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={isSw ? 'Futa Tangazo?' : 'Delete Announcement?'}
        message={
          isSw
            ? 'Je, una uhakika unataka kufuta tangazo hili lisionekane kwenye Dashboard?'
            : 'Are you sure you want to remove this announcement from the Dashboard?'
        }
        confirmLabel={t.common.delete}
        loading={saving}
      />
    </section>
  );
};
