import { useId } from 'react';

interface MpiLogoProps {
  customLogoDataUrl: string;
  thumbnail?: boolean;
}

export function MpiLogo({ customLogoDataUrl, thumbnail = false }: MpiLogoProps) {
  const uid = useId().replace(/:/g, '');

  if (customLogoDataUrl) {
    return (
      <img
        src={customLogoDataUrl}
        alt="Logo PT Millennium Pharmacon International Tbk"
        referrerPolicy="no-referrer"
        style={{
          maxHeight: thumbnail ? '46px' : '56px',
          maxWidth: '240px',
          width: 'auto',
          height: 'auto',
          objectFit: 'contain',
          display: 'block'
        }}
      />
    );
  }

  const width = thumbnail ? 165 : 210;
  const height = thumbnail ? 46 : 58;
  const redGradId = `mpiRedBevel_${uid}`;
  const greyGradId = `mpiGreyRing_${uid}`;

  return (
    <svg width={width} height={height} viewBox="0 0 320 88" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={redGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ff2a2a" />
          <stop offset="50%" stopColor="#e10613" />
          <stop offset="100%" stopColor="#9e0009" />
        </linearGradient>
        <linearGradient id={greyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9ca3af" />
          <stop offset="50%" stopColor="#6b7280" />
          <stop offset="100%" stopColor="#4b5563" />
        </linearGradient>
      </defs>
      <path d="M 38 30 L 104 23 L 216 23 L 282 30 L 216 27 L 104 27 Z" fill="#8b9096" />
      <path d="M 38 38 L 104 45 L 216 45 L 282 38 L 216 41 L 104 41 Z" fill="#8b9096" />
      <ellipse cx="160" cy="34" rx="116" ry="26" fill="#f8fafc" stroke={`url(#${greyGradId})`} strokeWidth="4.5" />
      <ellipse cx="160" cy="34" rx="108" ry="20" fill="none" stroke="#cbd5e1" strokeWidth="1" />
      <text
        x="160"
        y="45"
        textAnchor="middle"
        fontFamily="Arial Black, Impact, sans-serif"
        fontWeight="900"
        fontSize="37"
        fill={`url(#${redGradId})`}
        stroke="#7f1d1d"
        strokeWidth="1.2"
        letterSpacing="1"
      >
        MPI
      </text>
      <text
        x="160"
        y="77"
        textAnchor="middle"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="800"
        fontSize="11.2"
        fill="#0000ff"
        letterSpacing="0.15"
      >
        PT. MILLENNIUM PHARMACON INTERNATIONAL Tbk
      </text>
    </svg>
  );
}
