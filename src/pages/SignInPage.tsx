import React, { useMemo, useState } from 'react';
import { ShieldCheck, Layers, Users, ClipboardList, Link2, ExternalLink, Copy, Check } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PWAInstallButton } from '../components/PWAControls';
import { AppIconBadge, EXTRA_ICON_GRADIENTS, ROUTE_ICON_MAP } from '../components/AppIconBadge';
import { captureInviteFromUrl } from '../lib/schoolMembership';

const CAMPUS_HERO = '/src/assets/images/ema_campus_hero_1797864494184.jpg';
const APP_EMBLEM = '/src/assets/images/ema_app_emblem_1797864492421.jpg';

function detectInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|Twitter|Snapchat|; wv\)/i.test(ua);
}

export const SignInPage: React.FC = () => {
  const { language, setLanguage, t, signInWithGoogle, notify } = useApp();
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const pendingInvite = captureInviteFromUrl();
  const isInAppBrowser = useMemo(() => detectInAppBrowser(), []);

  const handleCopyCurrentUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
      notify(
        language === 'SW'
          ? 'Link imenakiliwa! Ifungue kwenye Chrome au Safari.'
          : 'Link copied! Open it in Chrome or Safari.',
        'success'
      );
    } catch {
      notify(
        language === 'SW' ? 'Imeshindwa kunakili link.' : 'Could not copy link.',
        'error'
      );
    }
  };

  const handleSignIn = async () => {
    setError('');
    setErrorCode('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      setErrorCode(code);
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        setError(
          language === 'SW'
            ? 'Kivinjari hiki kimezuia dirisha la Google (popup). Tafadhali fungua link hii kwenye Chrome au Safari.'
            : 'This browser blocked the Google sign-in popup. Please open this link in Chrome or Safari.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          language === 'SW'
            ? `Anwani "${host}" haijaruhusiwa kwenye Firebase Authentication. Mkuu wa Shule aiongeze kwenye Firebase Console → Authentication → Settings → Authorized domains.`
            : `Domain "${host}" is not authorized in Firebase Authentication. Ask the school admin to add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(
          language === 'SW'
            ? 'Dirisha la Google limefungwa kabla ya kumaliza. Bonyeza tena "Ingia kwa Google". (Kama Google inaonyesha "Access blocked / 403", mkuu wa shule abadilishe OAuth consent screen kutoka Testing kwenda In production.)'
            : 'The Google sign-in window closed before finishing. Tap "Sign in with Google" again. (If Google shows "Access blocked / 403", publish the OAuth consent screen to Production.)'
        );
      } else if (code === 'auth/network-request-failed') {
        setError(
          language === 'SW'
            ? 'Mtandao umekatika au uko polepole. Angalia intaneti yako kisha jaribu tena.'
            : 'Network error during sign-in. Check your internet connection and try again.'
        );
      } else if (code === 'auth/web-storage-unsupported') {
        setError(
          language === 'SW'
            ? 'Kivinjari kimezuia cookies/storage. Ruhusu cookies au fungua nje ya Incognito/Private mode.'
            : 'Browser blocked cookies/storage. Enable cookies or switch out of Incognito/Private mode.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setError(
          language === 'SW'
            ? 'Njia ya kuingia kwa Google haijawashwa kwenye Firebase Console.'
            : 'Google Sign-In is not enabled in Firebase Console.'
        );
      } else if (code === 'auth/user-disabled') {
        setError(
          language === 'SW'
            ? 'Akaunti hii ya Google imezimwa na msimamizi.'
            : 'This Google account has been disabled.'
        );
      } else {
        setError(t.signIn.authError);
      }
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F8F9] grid lg:grid-cols-12">
      {/* Left Auth Column */}
      <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-white lg:border-r border-[#C7D4D8]">
        {/* Top bar: brand + SW/EN toggle */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={APP_EMBLEM}
              alt="EMA (USSTS)"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-xl object-cover border border-[#C7D4D8] shrink-0"
            />
            <div className="min-w-0">
              <div className="font-semibold text-[#0F4C5C] text-base leading-tight truncate">
                {t.app.name}
              </div>
              <div className="text-xs text-[#526369] truncate">{t.app.subtitle}</div>
            </div>
          </div>

          <div
            className="inline-flex items-center p-0.5 rounded-full bg-[#E7EFF1] border border-[#C7D4D8] shrink-0"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLanguage('SW')}
              className={`min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                language === 'SW'
                  ? 'bg-[#0F4C5C] text-white'
                  : 'text-[#526369] hover:text-[#142024]'
              }`}
            >
              SW
            </button>
            <button
              type="button"
              onClick={() => setLanguage('EN')}
              className={`min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                language === 'EN'
                  ? 'bg-[#0F4C5C] text-white'
                  : 'text-[#526369] hover:text-[#142024]'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Center Sign-In Form */}
        <div className="py-12 lg:py-0 max-w-md w-full mx-auto lg:mx-0">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#142024] tracking-tight leading-tight">
            {t.signIn.heading}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#526369] leading-relaxed">
            {t.signIn.subheading}
          </p>

          {pendingInvite && (
            <div className="mt-5 p-3.5 rounded-xl bg-[#F0FDFA] border border-[#5EEAD4] flex items-start gap-2.5 text-xs sm:text-sm text-[#134E4A]">
              <Link2 className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  {language === 'SW'
                    ? 'Umealikwa kujiunga na mfumo wa shule!'
                    : 'You are invited to join your school workspace!'}
                </div>
                <div className="text-xs text-[#115E59] mt-0.5">
                  {language === 'SW'
                    ? 'Bonyeza "Ingia kwa Google" hapa chini ukitumia Gmail yako ili uingie moja kwa moja.'
                    : 'Tap "Sign in with Google" below with your Gmail to join automatically.'}
                </div>
              </div>
            </div>
          )}

          {isInAppBrowser && (
            <div className="mt-3 p-3.5 rounded-xl bg-[#FEF3C7] border border-[#FCD34D] space-y-2 text-xs text-[#92400E]">
              <div className="flex items-start gap-2">
                <ExternalLink className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {language === 'SW'
                    ? 'Umefungua link ndani ya WhatsApp/app. Kwa kuingia kwa Google bila shida, bonyeza menyu (⋮) kisha chagua "Fungua kwenye Chrome / Safari", au nakili link hapa.'
                    : 'Opened inside an in-app browser (WhatsApp/etc.). For reliable Google sign-in, tap the menu (⋮) and choose "Open in Chrome / Safari", or copy the link below.'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyCurrentUrl}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-white border border-[#F59E0B] text-[#92400E] font-semibold cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>
                  {language === 'SW' ? 'Nakili Link' : 'Copy Link'}
                </span>
              </button>
            </div>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#0F4C5C] text-white text-sm sm:text-base font-semibold hover:bg-[#0B3A46] transition-colors flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
            >
              <svg className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>{signingIn ? t.signIn.signingIn : t.signIn.cta}</span>
            </button>

            <div className="flex justify-center">
              <PWAInstallButton variant="compact" />
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FCDAD9] text-[#9E2A2B] text-xs font-medium space-y-1 leading-relaxed"
              >
                <div>{error}</div>
                {errorCode && (
                  <div className="font-mono text-[10px] opacity-80">
                    {errorCode}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 pt-6 border-t border-[#E7EFF1] space-y-4">
            <div className="flex items-start gap-3.5">
              <AppIconBadge
                icon={Layers}
                gradient={EXTRA_ICON_GRADIENTS.classes}
                size="md"
                className="mt-0.5"
              />
              <div>
                <div className="text-sm md:text-[15px] font-semibold text-[#142024]">{t.signIn.feature1Title}</div>
                <div className="text-xs text-[#526369] leading-relaxed">{t.signIn.feature1Desc}</div>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <AppIconBadge
                icon={Users}
                gradient={ROUTE_ICON_MAP.students.gradient}
                size="md"
                className="mt-0.5"
              />
              <div>
                <div className="text-sm md:text-[15px] font-semibold text-[#142024]">{t.signIn.feature2Title}</div>
                <div className="text-xs text-[#526369] leading-relaxed">{t.signIn.feature2Desc}</div>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <AppIconBadge
                icon={ClipboardList}
                gradient={ROUTE_ICON_MAP.exams.gradient}
                size="md"
                className="mt-0.5"
              />
              <div>
                <div className="text-sm md:text-[15px] font-semibold text-[#142024]">{t.signIn.feature3Title}</div>
                <div className="text-xs text-[#526369] leading-relaxed">{t.signIn.feature3Desc}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#526369]">
          <ShieldCheck className="w-4 h-4 text-[#0F4C5C] shrink-0" />
          <span>{t.signIn.securityNote}</span>
        </div>
      </div>

      {/* Right Editorial Campus Panel */}
      <div className="hidden lg:flex lg:col-span-7 relative bg-[#0F4C5C] overflow-hidden items-end">
        <img
          src={CAMPUS_HERO}
          alt={t.signIn.campusCaption}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#092C36]/85 via-[#0F4C5C]/25 to-transparent" />
        <div className="relative z-10 p-10 xl:p-14 max-w-2xl">
          <div className="text-sm font-medium text-[#CBE7F0]">
            {t.signIn.campusCaption}
          </div>
          <div className="mt-2 text-2xl xl:text-3xl font-semibold text-white leading-snug">
            {t.app.subtitle}
          </div>
        </div>
      </div>
    </div>
  );
};
