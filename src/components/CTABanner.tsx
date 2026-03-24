import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import type { CTABannerRow } from '@/hooks/use-cta-banners';

interface CTABannerProps {
  banner: CTABannerRow;
  className?: string;
}

export default function CTABanner({ banner, className = '' }: CTABannerProps) {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const pt = language === 'pt';

  const rawTitle = (pt && banner.title_pt) ? banner.title_pt : banner.title;
  const title = rawTitle.replace(/\\n/g, '\n');
  const rawButton = (pt && banner.button_text_pt) ? banner.button_text_pt : banner.button_text;
  const buttonText = rawButton;

  const isInternal = banner.button_link.startsWith('/');

  const handleClick = () => {
    if (isInternal) {
      navigate(banner.button_link);
    } else if (banner.button_link !== '#') {
      window.open(banner.button_link, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <button
      onClick={handleClick}
      className={`block w-full overflow-hidden rounded-[28px] text-left ${className}`}
      style={{ backgroundColor: banner.bg_color || '#8AD79B' }}
    >
      <div className="grid min-h-[180px] grid-cols-[62%_38%]">
        {/* Text side */}
        <div className="flex h-full flex-col justify-between px-5 py-5">
          <h2
            className="m-0 whitespace-pre-line text-[22px] font-bold leading-[1.05] tracking-tight"
            style={{ color: banner.text_color || '#000000' }}
          >
            {title}
          </h2>
          <div
            className="mt-3 inline-flex h-[40px] w-fit items-center justify-center rounded-full px-5 text-[14px] font-semibold tracking-tight"
            style={{
              backgroundColor: banner.button_bg_color || '#F1F1F1',
              color: banner.button_text_color || '#000000',
            }}
          >
            {buttonText}
          </div>
        </div>
        {/* Image side */}
        <div className="relative h-full w-full overflow-hidden">
          <img
            src={banner.image_url}
            alt={banner.image_alt || title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      </div>
    </button>
  );
}
