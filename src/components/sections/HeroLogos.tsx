import Image from 'next/image';

interface LogoItem {
  id: string;
  label: string;
  src: string;
  sizeClass: string;
  positionClass: string;
  swayClass: string;
  showOnMobile: boolean;
  px: number;
}

/**
 * Official multi-colour devicon "original" SVGs (MIT) served locally from
 * `public/logos/` via next/image. No hotlinking, no blur, no mouse parallax.
 * Pure CSS transform keyframes sway each logo in place (static on reduced motion).
 */
const LOGOS: LogoItem[] = [
  // Large layer
  {
    id: 'python',
    label: 'Python',
    src: '/logos/python.svg',
    sizeClass: 'h-12 w-12 sm:h-16 sm:w-16',
    positionClass: 'left-[8%] top-[16%] sm:left-[7%] sm:top-[17%]',
    swayClass: 'logo-sway-1',
    showOnMobile: true,
    px: 64,
  },
  // Medium layer
  {
    id: 'tensorflow',
    label: 'TensorFlow',
    src: '/logos/tensorflow.svg',
    sizeClass: 'h-10 w-10 sm:h-12 sm:w-12',
    positionClass: 'right-[12%] top-[14%] sm:right-[23%] sm:top-[14%]',
    swayClass: 'logo-sway-2',
    showOnMobile: true,
    px: 48,
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    src: '/logos/javascript.svg',
    sizeClass: 'h-9 w-9 sm:h-12 sm:w-12',
    positionClass: 'left-[14%] bottom-[16%] sm:left-[12%] sm:bottom-[17%]',
    swayClass: 'logo-sway-3',
    showOnMobile: true,
    px: 48,
  },
  // Small layer (desktop — safely inside viewport despite container right bleed)
  {
    id: 'cplusplus',
    label: 'C++',
    src: '/logos/cplusplus.svg',
    sizeClass: 'h-10 w-10',
    positionClass: 'right-[24%] bottom-[19%]',
    swayClass: 'logo-sway-4',
    showOnMobile: false,
    px: 40,
  },
  {
    id: 'c',
    label: 'C',
    src: '/logos/c.svg',
    sizeClass: 'h-9 w-9',
    positionClass: 'left-[3%] top-[50%]',
    swayClass: 'logo-sway-5',
    showOnMobile: false,
    px: 36,
  },
];

export function HeroLogos() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
      {LOGOS.map((logo) => (
        <div
          key={logo.id}
          className={`absolute ${logo.positionClass} ${
            logo.showOnMobile ? 'block' : 'hidden md:block'
          }`}
        >
          <div
            className={`glass-panel flex items-center justify-center rounded-2xl p-2 ${logo.swayClass}`}
          >
            <Image
              src={logo.src}
              alt={logo.label}
              width={logo.px}
              height={logo.px}
              className={`${logo.sizeClass} object-contain`}
              priority={false}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
