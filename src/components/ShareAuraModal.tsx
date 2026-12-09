import React, { useEffect, useMemo, useState } from 'react';
import { PlayerProfile } from '../types/cricket';
import {
  buildPromoCaption,
  renderAuraCardToBlob,
  ShareCardFormat,
  ShareCardTheme,
} from '../utils/auraCardExport';
import { buildAuraCardShareUrl } from '../utils/auraCardLink';

interface ShareAuraModalProps {
  player: PlayerProfile;
  rank: number;
  totalPlayers: number;
  defaultDarkTheme: boolean;
  onClose: () => void;
}

export const ShareAuraModal: React.FC<ShareAuraModalProps> = ({
  player,
  rank,
  totalPlayers,
  defaultDarkTheme,
  onClose,
}) => {
  const [format, setFormat] = useState<ShareCardFormat>('story');
  const [theme, setTheme] = useState<ShareCardTheme>(defaultDarkTheme ? 'dusk' : 'classic');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [fileName, setFileName] = useState<string>('crease-aura-card.png');
  const [isRendering, setIsRendering] = useState<boolean>(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const posterBrandUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'https://crease.app';
  }, []);

  const cardShareUrl = useMemo(
    () => buildAuraCardShareUrl(player, rank, totalPlayers),
    [player, rank, totalPlayers]
  );

  const [caption, setCaption] = useState<string>(() =>
    buildPromoCaption(player, rank, totalPlayers, cardShareUrl)
  );

  useEffect(() => {
    setCaption(buildPromoCaption(player, rank, totalPlayers, cardShareUrl));
  }, [player, rank, totalPlayers, cardShareUrl]);

  useEffect(() => {
    let cancelled = false;
    setIsRendering(true);

    renderAuraCardToBlob({
      player,
      rank,
      totalPlayers,
      format,
      theme,
      appUrl: posterBrandUrl,
    })
      .then((res) => {
        if (cancelled) return;
        setPreviewUrl(res.dataUrl);
        setCardBlob(res.blob);
        setFileName(res.fileName);
        setIsRendering(false);
      })
      .catch(() => {
        if (cancelled) return;
        setIsRendering(false);
        setStatusMessage('Could not render card preview. Try switching format.');
      });

    return () => {
      cancelled = true;
    };
  }, [player, rank, totalPlayers, format, theme, posterBrandUrl]);

  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const triggerDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  };

  const handleNativeShare = async () => {
    if (!supportsNativeShare) return;
    try {
      if (cardBlob) {
        const file = new File([cardBlob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${player.name} — ${player.auraPoints} Aura XP on Crease`,
            text: caption,
          });
          setStatusMessage('Shared via your device share sheet.');
          return;
        }
      }
      await navigator.share({
        title: `${player.name} — ${player.auraPoints} Aura XP on Crease`,
        text: caption,
        url: cardShareUrl,
      });
      setStatusMessage('Shared via your device share sheet.');
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setStatusMessage('Device share was unavailable here. Use Download PNG or a direct social link below.');
    }
  };

  const handleInstagramShare = async () => {
    triggerDownload();
    const copied = await copyTextToClipboard(caption);
    setStatusMessage(
      copied
        ? 'Card PNG downloaded & caption copied — open Instagram Story or Post to share!'
        : 'Card PNG downloaded — open Instagram Story or Post to upload your Aura Card!'
    );
  };

  const handleDownloadOnly = () => {
    triggerDownload();
    setStatusMessage(`Saved ${fileName} to your device.`);
  };

  const handleCopyCaption = async () => {
    const copied = await copyTextToClipboard(caption);
    setStatusMessage(
      copied
        ? 'Promo caption & direct Aura Card link copied to clipboard.'
        : 'Select the caption text above to copy manually.'
    );
  };

  const encodedCaption = encodeURIComponent(caption);
  const encodedUrl = encodeURIComponent(cardShareUrl);
  const whatsappHref = `https://wa.me/?text=${encodedCaption}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodedCaption}`;
  const telegramHref = `https://t.me/share/url?url=${encodedUrl}&text=${encodedCaption}`;
  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedCaption}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Share ${player.name}'s Aura Card`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-5 sm:p-6 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
          <div className="min-w-0">
            <p className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
              {rank === 1 && totalPlayers > 1
                ? 'Rank #1 Top Aura Leader · Share & Promote Crease'
                : `Squad Rank #${rank} · Shareable Promo Poster`}
            </p>
            <h3 className="font-headline text-[22px] leading-[28px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              Share {player.name}’s Aura Card
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-w-[44px] min-h-[44px] rounded-[6px] flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Two-column body: Poster Preview + Share Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: High-res Poster Preview */}
          <div className="lg:col-span-5 flex flex-col items-center gap-3">
            <div className="w-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[10px] p-4 flex items-center justify-center">
              {isRendering || !previewUrl ? (
                <div
                  className={`w-full ${
                    format === 'story' ? 'max-w-[230px] aspect-[9/16]' : 'max-w-[270px] aspect-[4/5]'
                  } rounded-[8px] bg-light-surface-container dark:bg-dark-surface-container-high flex flex-col items-center justify-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant`}
                >
                  <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                    image
                  </span>
                  <span className="font-label text-[12px] font-semibold">Rendering poster…</span>
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt={`${player.name} Crease Aura Card poster with ${player.auraPoints} Aura XP`}
                  referrerPolicy="no-referrer"
                  className={`w-full h-auto rounded-[8px] shadow-md object-contain ${
                    format === 'story' ? 'max-w-[235px]' : 'max-w-[285px]'
                  }`}
                />
              )}
            </div>

            {/* Format & Style Switchers */}
            <div className="w-full grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-1 p-1 rounded-[8px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setFormat('story')}
                  className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-[6px] font-label text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    format === 'story'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Story 9:16
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('post')}
                  className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-[6px] font-label text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    format === 'post'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Post 4:5
                </button>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-[8px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setTheme('dusk')}
                  className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-[6px] font-label text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    theme === 'dusk'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Pitch Dusk
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('classic')}
                  className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-[6px] font-label text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    theme === 'classic'
                      ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Classic
                </button>
              </div>
            </div>
          </div>

          {/* Right: Share Destinations + Promotional Caption */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Primary Share Actions */}
            <div className="flex flex-col gap-2.5">
              <h4 className="font-headline text-[15px] font-bold text-light-on-surface dark:text-dark-on-surface">
                Share Anywhere
              </h4>
              <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Every poster includes your Aura XP, career numbers, and the Crease invite link so friends can score matches and try to top your score.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {supportsNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    disabled={isRendering}
                    className="sm:col-span-2 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 font-label text-[14px] font-semibold whitespace-nowrap transition-opacity cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      ios_share
                    </span>
                    <span>Share Card Image to Any App</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleInstagramShare}
                  disabled={isRendering}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                    photo_camera
                  </span>
                  <span>Instagram Story / Post</span>
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setStatusMessage('Opened WhatsApp share with your Aura XP & Crease link.')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-secondary dark:hover:border-dark-secondary text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                    chat
                  </span>
                  <span>WhatsApp</span>
                </a>

                <a
                  href={xHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setStatusMessage('Opened X (Twitter) composer with your Aura Card caption.')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    share
                  </span>
                  <span>X / Twitter</span>
                </a>

                <a
                  href={telegramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setStatusMessage('Opened Telegram share with your Aura XP & Crease link.')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    send
                  </span>
                  <span>Telegram</span>
                </a>

                <a
                  href={facebookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setStatusMessage('Opened Facebook share dialog.')}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    public
                  </span>
                  <span>Facebook</span>
                </a>

                <button
                  type="button"
                  onClick={handleDownloadOnly}
                  disabled={isRendering}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[6px] bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-on-surface dark:text-dark-on-surface font-label text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    download
                  </span>
                  <span>Download PNG</span>
                </button>
              </div>
            </div>

            {/* Editable Promo Caption */}
            <div className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="aura-promo-caption"
                  className="font-label text-[12px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  Promo Caption & App Link
                </label>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container font-label text-[12px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    content_copy
                  </span>
                  <span>Copy Caption</span>
                </button>
              </div>
              <textarea
                id="aura-promo-caption"
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary rounded-[6px] px-3 py-2.5 font-body text-[13px] leading-[19px] text-light-on-surface dark:text-dark-on-surface focus:outline-none resize-none"
              />
            </div>

            {/* Feedback message */}
            {statusMessage && (
              <p
                role="status"
                className="font-body text-[13px] font-medium text-light-secondary dark:text-dark-secondary flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[17px] shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span>{statusMessage}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
