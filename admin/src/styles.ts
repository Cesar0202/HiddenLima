import type { CSSProperties } from 'react';

export const COLORS = {
  forestGreen: '#1F3D2F',
  forestGreenActive: '#2B523F',
  forestGreenBorder: '#162B21',
  ivory: '#F3EEE3',
  sand: '#B4602F',
  charcoal: '#252A27',
  textSecondary: '#6B635A',
  sage: '#A7B7A0',
  border: '#DCD3C2',
  error: '#B33A3A',
  white: '#FFFFFF',
};

export function navBtnStyle(active: boolean): CSSProperties {
  return {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 14px',
    borderRadius: 10,
    border: 'none',
    cursor: 'pointer',
    backgroundColor: active ? COLORS.forestGreenActive : 'transparent',
    color: active ? COLORS.white : '#D4DDD0',
    fontSize: 14,
    fontWeight: active ? 600 : 400,
    textAlign: 'left',
    width: '100%',
  };
}

export const badgeStyle: CSSProperties = {
  marginLeft: 'auto',
  fontSize: 11,
  fontWeight: 600,
  padding: '2px 7px',
  borderRadius: 999,
  backgroundColor: COLORS.forestGreenActive,
  color: COLORS.ivory,
};

export const cardStyle: CSSProperties = {
  backgroundColor: COLORS.white,
  padding: 20,
  borderRadius: 14,
  border: `1px solid ${COLORS.border}`,
  boxShadow: '0 1px 3px rgba(37, 42, 39, 0.05)',
};

export const primaryBtnStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '10px 16px',
  borderRadius: 10,
  border: 'none',
  backgroundColor: COLORS.forestGreen,
  color: COLORS.white,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
};

export const linkBtnStyle: CSSProperties = {
  border: 'none',
  background: 'transparent',
  color: COLORS.sand,
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
};

export const quickActionStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 14px',
  borderRadius: 10,
  border: `1px solid ${COLORS.border}`,
  backgroundColor: '#FAF7F2',
  cursor: 'pointer',
  textAlign: 'left',
  width: '100%',
};

export const iconBtnStyle: CSSProperties = {
  border: 'none',
  borderRadius: 8,
  padding: 7,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
};

export const labelStyle: CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 4,
  color: COLORS.charcoal,
};

export const inputStyle: CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: `1px solid ${COLORS.border}`,
  marginBottom: 12,
  fontSize: 14,
  boxSizing: 'border-box',
  color: COLORS.charcoal,
};
