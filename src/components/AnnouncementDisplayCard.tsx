import React, { useEffect, useState } from 'react';
import { Megaphone, Maximize2, Upload } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isAdminRoles } from '../lib/accessControl';
import { Modal } from './Modal';
import {
  getAnnouncement,
  subscribeAnnouncement,
  type AnnouncementCategory,
  type SchoolAnnouncement,
} from '../lib/announcementStore';
import type { AppRoute } from '../types/models';
import { canAccessRoute, getActiveRole } from '../lib/accessControl';

interface AnnouncementDisplayCardProps {
  onNavigate: (route: AppRoute) => void;
}

const CATEGORY_META: Record<
  AnnouncementCategory,
  { sw: string; en: string; gradient: string; text: string }
> = {
  ANNOUNCEMENT: {
    sw: 'Tangazo',
    en: 'Announcement',
    gradient: 'from-[#0EA5E9] via-[#6366F1] to-[#EC4899]',
    text: 'text-[#38BDF8]',
  },
  URGENT: {
    sw: 'Muhimu Sana',
    en: 'Urgent Notice',
    gradient: 'from-[#EF4444] via-[#F97316] to-[#FACC15]',
    text: 'text-[#FCA5A5]',
  },
  EVENT: {
    sw: 'Tukio la Shule',
    en: 'School Event',
    gradient: 'from-[#10B981] via-[#0EA5E9] to-[#8B5CF6]',
    text: 'text-[#6EE7B7]',
  },
  EXAM: {
    sw: 'Taarifa ya Mtihani',
    en: 'Exam Notice',
    gradient: 'from-[#F59E0B] via-[#0EA5E9] to-[#1D4ED8]',
    text: 'text-[#FDE68A]',
  },
};

export const AnnouncementDisplayCard: React.FC<AnnouncementDisplayCardProps> = ({
  onNavigate,
}) => {
  const { user, schoolId, sharedAnnouncement, serverRoles, isSchoolOwner, language, t } = useApp();
  const isSw = language === 'SW';

  const [localAnnouncement, setLocalAnnouncement] = useState<SchoolAnnouncement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const effectiveOwnerKey = schoolId || user?.uid;

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void getAnnouncement(effectiveOwnerKey).then((rec) => {
        if (active) {
          setLocalAnnouncement(rec);
          setLoaded(true);
        }
      });
    };
    refresh();
    const unsub = subscribeAnnouncement(refresh);
    return () => {
      active = false;
      unsub();
    };
  }, [effectiveOwnerKey]);

  const announcement = sharedAnnouncement || localAnnouncement;
  const isAdmin = isSchoolOwner || isAdminRoles(serverRoles);
  const canOpenAcademic = isAdmin && canAccessRoute(getActiveRole(), 'academic-portal');

  if (!loaded && !sharedAnnouncement) return null;

  // Compact inviting state when no HD announcement has been uploaded yet
  if (!announcement) {
    return (
      <section className="no-print p-[2px] rounded-2xl bg-gradient-to-r from-[#0EA5E9]/60 via-[#8B5CF6]/60 to-[#EC4899]/60 shadow-[0_10px_26px_-14px_rgba(99,102,241,0.35)]">
        <div className="rounded-[14px] bg-white/95 backdrop-blur-md px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F0ABFC] via-[#A855F7] to-[#6366F1] text-white flex items-center justify-center shadow-[0_8px_18px_-6px_rgba(147,51,234,0.48),inset_0_1.5px_1px_rgba(255,255,255,0.65)] shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#142024]">
                {isSw ? 'Ubao wa Matangazo (HD)' : 'HD Announcement Board'}
              </h3>
              <p className="text-xs sm:text-sm text-[#526369] truncate">
                {isSw
                  ? 'Hakuna tangazo bado. Pakia picha au tangazo kwenye Academic Portal.'
                  : 'No announcement yet. Upload an HD poster or notice in the Academic Portal.'}
              </p>
            </div>
          </div>
          {canOpenAcademic && (
            <button
              type="button"
              onClick={() => onNavigate('academic-portal')}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#9333EA] to-[#4F46E5] hover:brightness-110 text-white text-xs sm:text-sm font-semibold shadow-sm whitespace-nowrap shrink-0 cursor-pointer transition-all"
            >
              <Upload className="w-4 h-4" />
              <span>{isSw ? 'Pakia Tangazo' : 'Upload Announcement'}</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  const meta = CATEGORY_META[announcement.category] || CATEGORY_META.ANNOUNCEMENT;
  const dateDisplay = new Date(announcement.updatedAt).toLocaleDateString(
    isSw ? 'sw-TZ' : 'en-GB',
    { day: 'numeric', month: 'short', year: 'numeric' }
  );
  const hasText = Boolean(announcement.title.trim() || announcement.message.trim());

  return (
    <>
      <section className={`no-print p-[3px] rounded-[24px] md:rounded-[28px] bg-gradient-to-r ${meta.gradient} shadow-[0_20px_44px_-16px_rgba(15,23,42,0.34)]`}>
        <div className="relative overflow-hidden rounded-[21px] md:rounded-[25px] bg-[#0B1220]">
          {/* Pure HD Poster Image Stage (click to view full-screen) */}
          {announcement.imageDataUrl && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={isSw ? 'Fungua picha nzima ya HD' : 'Open full HD image'}
              className="group relative block w-full overflow-hidden bg-[#07101F] cursor-zoom-in focus:outline-none"
            >
              <img
                src={announcement.imageDataUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-110 pointer-events-none"
              />
              <img
                src={announcement.imageDataUrl}
                alt={announcement.title || (isSw ? 'Tangazo la shule' : 'School announcement')}
                className="relative z-10 w-full max-h-[480px] object-contain mx-auto transition-transform duration-300 group-hover:scale-[1.01]"
              />
              <span className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/50 backdrop-blur-md text-white text-xs font-semibold border border-white/20 opacity-85 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-3.5 h-3.5" />
                <span>HD</span>
              </span>
            </button>
          )}

          {/* Clean Broadcast Caption Strip (no action buttons on the Dashboard card) */}
          {hasText && (
            <div className="px-5 py-4 sm:px-6 sm:py-5 bg-gradient-to-r from-[#07162C] via-[#0F2747] to-[#07162C] text-white border-t border-white/10">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${meta.gradient} text-white flex items-center justify-center shadow-[0_8px_18px_-6px_rgba(0,0,0,0.45),inset_0_1.5px_1px_rgba(255,255,255,0.5)] shrink-0 mt-0.5`}>
                  <Megaphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold uppercase tracking-wider">
                    <span className={meta.text}>{isSw ? meta.sw : meta.en}</span>
                    <span aria-hidden="true" className="text-white/40">·</span>
                    <span className="text-white/70 font-medium normal-case tracking-normal tabular-nums">
                      {dateDisplay}
                    </span>
                  </div>
                  {announcement.title && (
                    <h3 className="text-base sm:text-lg md:text-xl font-bold text-white leading-snug mt-0.5">
                      {announcement.title}
                    </h3>
                  )}
                  {announcement.message && (
                    <p className="text-xs sm:text-sm text-white/85 mt-1 leading-relaxed whitespace-pre-line">
                      {announcement.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Clean Full-Screen HD Viewer Modal */}
      <Modal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={announcement.title || (isSw ? 'Tangazo la HD' : 'HD Announcement')}
        subtitle={`${isSw ? meta.sw : meta.en} · ${dateDisplay}`}
        size="xl"
        footer={
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="min-h-[40px] px-5 rounded-xl border border-[#C7D4D8] bg-white hover:bg-[#E7EFF1] text-sm font-semibold text-[#142024] cursor-pointer"
          >
            {t.common.close}
          </button>
        }
      >
        {announcement.imageDataUrl && (
          <div className="rounded-xl overflow-hidden bg-[#07101F] flex items-center justify-center">
            <img
              src={announcement.imageDataUrl}
              alt={announcement.title || (isSw ? 'Tangazo la shule' : 'School announcement')}
              className="w-full max-h-[75vh] object-contain"
            />
          </div>
        )}
        {announcement.message && (
          <p className="mt-4 text-sm text-[#142024] leading-relaxed whitespace-pre-line">
            {announcement.message}
          </p>
        )}
      </Modal>
    </>
  );
};
