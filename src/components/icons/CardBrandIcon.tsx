import { CreditCard } from 'lucide-react';

const VisaIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 48 32" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="32" rx="4" fill="#1A1F71" />
    <path d="M19.5 21H17L18.9 11H21.4L19.5 21Z" fill="white" />
    <path d="M29.2 11.2C28.7 11 27.8 10.8 26.8 10.8C24.3 10.8 22.5 12.1 22.5 14C22.5 15.4 23.8 16.2 24.8 16.7C25.8 17.2 26.1 17.5 26.1 17.9C26.1 18.5 25.4 18.8 24.7 18.8C23.7 18.8 23.2 18.7 22.4 18.3L22.1 18.2L21.8 20.3C22.4 20.6 23.5 20.8 24.6 20.8C27.3 20.8 29 19.5 29 17.5C29 16.4 28.3 15.5 26.8 14.8C25.9 14.3 25.3 14 25.3 13.5C25.3 13.1 25.8 12.6 26.8 12.6C27.7 12.6 28.3 12.8 28.8 13L29 13.1L29.2 11.2Z" fill="white" />
    <path d="M33.4 11H31.4C30.8 11 30.3 11.2 30.1 11.8L26.5 21H29.2L29.7 19.5H33L33.3 21H35.7L33.4 11ZM30.5 17.6L31.8 13.9L32.5 17.6H30.5Z" fill="white" />
    <path d="M16.6 11L14.1 17.8L13.8 16.4C13.3 14.8 11.8 13 10.1 12.1L12.4 21H15.1L19.3 11H16.6Z" fill="white" />
    <path d="M13.1 11H9L9 11.2C12.2 12 14.4 14 15.2 16.4L14.3 11.9C14.2 11.3 13.7 11 13.1 11Z" fill="#F9A51A" />
  </svg>
);

const MastercardIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 48 32" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="32" rx="4" fill="#252525" />
    <circle cx="19" cy="16" r="8" fill="#EB001B" />
    <circle cx="29" cy="16" r="8" fill="#F79E1B" />
    <path d="M24 9.8C25.8 11.2 27 13.5 27 16C27 18.5 25.8 20.8 24 22.2C22.2 20.8 21 18.5 21 16C21 13.5 22.2 11.2 24 9.8Z" fill="#FF5F00" />
  </svg>
);

const AmexIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 48 32" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="48" height="32" rx="4" fill="#006FCF" />
    <path d="M7 14L10 8H13L16 14H13.5L13 13H10L9.5 14H7ZM10.5 11.5H12.5L11.5 9.5L10.5 11.5Z" fill="white" />
    <text x="8" y="23" fill="white" fontSize="6" fontWeight="bold" fontFamily="Arial">AMEX</text>
  </svg>
);

interface CardBrandIconProps {
  brand: string;
  className?: string;
}

const CardBrandIcon = ({ brand, className = 'h-8 w-12' }: CardBrandIconProps) => {
  const normalized = brand.toLowerCase();
  
  if (normalized === 'visa') return <VisaIcon className={className} />;
  if (normalized === 'mastercard') return <MastercardIcon className={className} />;
  if (normalized === 'amex' || normalized === 'american express') return <AmexIcon className={className} />;
  
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted">
      <CreditCard className="h-5 w-5 text-foreground" />
    </div>
  );
};

export default CardBrandIcon;
