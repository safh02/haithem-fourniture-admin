// Small shared pieces for the Design Studio screens (same look as the rest of the dashboard)
import { ImageOff } from 'lucide-react';
import type { FileRef } from '../../api/studio';

export const inputCls = 'w-full px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:border-gray-900';
export const labelCls = 'block text-xs font-medium text-gray-700 mb-1.5';
export const btnPrimary = 'px-4 py-2.5 bg-[#1D1D1B] text-white rounded-lg text-sm font-medium hover:bg-[#3F3F3F] disabled:opacity-60 transition-colors';
export const btnSecondary = 'px-4 py-2.5 border border-gray-200 bg-white rounded-lg text-sm text-gray-700 hover:border-gray-900 disabled:opacity-50 transition-colors';
export const btnSmall = 'px-3 py-1.5 border border-gray-200 bg-white rounded-lg text-xs text-gray-700 hover:border-gray-900 disabled:opacity-40 transition-colors';

export const money = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === '' ? '—' : `${Number(v).toLocaleString('fr-DZ')} DA`;

export const signedMoney = (v: string | number | null | undefined) => {
  const n = Number(v || 0);
  if (!n) return 'Inclus';
  return `${n > 0 ? '+' : '−'}${Math.abs(n).toLocaleString('fr-DZ')} DA`;
};

export const Field: React.FC<{ label: string; htmlFor?: string; hint?: string; children: React.ReactNode; className?: string }> =
  ({ label, htmlFor, hint, children, className }) => (
    <div className={className}>
      <label className={labelCls} htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );

export const ErrorBox: React.FC<{ text?: string }> = ({ text }) =>
  text ? <div role="alert" className="border border-red-200 bg-red-50 text-red-700 rounded-lg px-4 py-3 text-sm">{text}</div> : null;

export const Thumb: React.FC<{ file?: FileRef | null; color?: string | null; size?: number; alt?: string }> =
  ({ file, color, size = 44, alt = '' }) => (
    <div className="rounded-md border border-gray-200 overflow-hidden flex-shrink-0 flex items-center justify-center bg-gray-50"
      style={{ width: size, height: size, background: !file && color ? color : undefined }}>
      {file ? <img src={file.url} alt={alt} className="w-full h-full object-cover" /> : !color && <ImageOff size={16} className="text-gray-300" />}
    </div>
  );

export const Empty: React.FC<{ title: string; text?: string; action?: React.ReactNode }> = ({ title, text, action }) => (
  <div className="bg-white border border-dashed border-gray-300 rounded-lg p-10 text-center">
    <p className="font-medium text-gray-900">{title}</p>
    {text && <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const StatusPill: React.FC<{ tone: 'dark' | 'light' | 'warn'; children: React.ReactNode }> = ({ tone, children }) => (
  <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${
    tone === 'dark' ? 'bg-gray-900 text-white' : tone === 'warn' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'}`}>
    {children}
  </span>
);

export const CATEGORY_LABELS: Record<string, string> = {
  fabric: 'Tissus', top: 'Plateaux', edge: 'Bordures', leg_finish: 'Finitions de pieds', wood: 'Bois', metal: 'Métal', other: 'Autres',
};
export const FINISH_LABELS: Record<string, string> = {
  gloss: 'Brillant', matte: 'Mat', satin: 'Satiné', mirror: 'Miroir', velvet: 'Velours', natural: 'Naturel',
};
export const TYPE_LABELS: Record<string, string> = {
  sofa: 'Salon / canapé', dining: 'Table à manger & chaises', coffee_table: 'Table basse', nesting_tables: 'Tables gigognes',
};
export const SHAPE_LABELS: Record<string, string> = {
  rectangle: 'Rectangulaire', oval: 'Ovale', round: 'Ronde', pill: 'Pilule (bouts arrondis)', square: 'Carrée',
};
