// Haithem Design Studio — admin API (all routes need the admin JWT, added by the shared axios instance)
import api from './index';

export interface StudioSettings {
  id: number;
  online_payment_provider?: string | null;
  whatsapp_number: string | null;
  default_deposit_percent: string | null;
  payment_instructions: Record<string, any>;
  enabled_payment_methods: string[];
  estimate_disclaimer_fr: string | null;
  estimate_disclaimer_ar: string | null;
  updated_at: string;
}

export interface DeliveryZone {
  id: number;
  code: number;
  name_fr: string;
  name_ar: string | null;
  active: boolean;
  fee: string | null;
  delay_days_min: number | null;
  delay_days_max: number | null;
  conditions_fr: string | null;
  conditions_ar: string | null;
  updated_at: string;
}

export const getStudioSettings = () => api.get<StudioSettings>('/studio/admin/settings');
export const updateStudioSettings = (data: Partial<StudioSettings>) => api.put<StudioSettings>('/studio/admin/settings', data);
export const getDeliveryZones = () => api.get<DeliveryZone[]>('/studio/admin/delivery-zones');
export const updateDeliveryZone = (code: number, data: Partial<DeliveryZone>) =>
  api.put<DeliveryZone>(`/studio/admin/delivery-zones/${code}`, data);

/** Turns a backend validation response into readable text */
export const apiErrorText = (err: any) =>
  err?.response?.data?.errors?.join(' · ') || err?.response?.data?.error ||
  (err?.response?.status === 404 ? "Le module Design Studio n'est pas activé sur le serveur." : 'Erreur de connexion au serveur.');

/* ───────── Phase 4: libraries, customizable products, 3D models ───────── */

export interface FileRef { url: string; public_id: string; bytes?: number; format?: string }

export interface Material {
  id: number; category: MaterialCategory; name_fr: string; name_ar: string | null;
  color_hex: string | null; finish: string | null; pattern: string | null;
  photo: FileRef | null; textures: Partial<Record<TextureSlot, FileRef>>;
  pbr: { roughness?: number; metalness?: number; clearcoat?: number; sheen?: number };
  price_delta: string; active: boolean; archived_at: string | null; sort_order: number;
}
export type MaterialCategory = 'fabric' | 'top' | 'edge' | 'leg_finish' | 'wood' | 'metal' | 'other';
export type TextureSlot = 'baseColor' | 'normal' | 'roughness' | 'metalness' | 'ao';

export interface Leg {
  id: number; name_fr: string; name_ar: string | null; photo: FileRef | null; height_cm: number | null;
  available_material_ids: number[]; price_delta: string; active: boolean; archived_at: string | null; sort_order: number;
}

export interface DecorativeOption { code: string; name_fr: string; name_ar?: string | null; price_delta: number }
export interface ChairModel {
  id: number; product_id: number | null; name_fr: string; name_ar: string | null; photo: FileRef | null;
  base_price: string | null; decorative_options: DecorativeOption[]; active: boolean; archived_at: string | null; sort_order: number;
}

export interface Compat {
  id?: number; slot: string; material_id?: number | null; leg_id?: number | null;
  compatible_chair_model_id?: number | null; chair_model_id?: number | null; price_override?: string | number | null;
}

export type ConfiguratorType = 'sofa' | 'dining' | 'coffee_table' | 'nesting_tables';
export interface SlotDef { kind: 'material' | 'leg' | 'chair'; categories?: MaterialCategory[]; label: string }
export interface StudioMeta {
  slots: Record<ConfiguratorType, Record<string, SlotDef>>;
  chair_slots: Record<string, SlotDef>;
  shapes: string[];
  types: ConfiguratorType[];
}

export interface Dimension {
  id: number; kind: 'preset' | 'range'; label_fr: string | null; label_ar: string | null;
  length_cm: number | null; depth_cm: number | null; height_cm: number | null;
  length_min_cm: number | null; length_max_cm: number | null; length_step_cm: number | null;
  depth_min_cm: number | null; depth_max_cm: number | null; depth_step_cm: number | null;
  height_min_cm: number | null; height_max_cm: number | null; height_step_cm: number | null;
  price_delta: string; price_per_10cm: string; max_chairs: number | null; sort_order: number; active: boolean;
}

export interface StudioProductRow {
  product_id: number; name_fr: string; name_ar: string | null; images: FileRef[]; catalogue_status: string;
  category_name: string | null; ds_product_id: number | null; enabled: boolean | null;
  configurator_type: ConfiguratorType | null; base_price: string | null;
  dimension_count: number; option_count: number; has_3d: boolean;
}

export interface StudioProductDetail {
  product_id: number; name_fr: string; name_ar: string | null; images: FileRef[]; catalogue_status: string;
  catalogue_price: string | null; category_name: string | null;
  ds_product_id: number | null; enabled: boolean | null; configurator_type: ConfiguratorType | null;
  base_price: string | null; lead_time_days_min: number | null; lead_time_days_max: number | null;
  deposit_percent: string | null; rules: Record<string, any> | null;
  dimensions: Dimension[]; compatibility: Compat[]; missing_for_enable: string[] | null;
}

export type ModelOwner = 'product' | 'chair' | 'leg';
export interface Model3D {
  id: number; owner_type: ModelOwner; owner_id: number; version: number;
  file: FileRef & { triangles: number; textures: number; meshes: string[]; materials: string[] };
  usdz_file: FileRef | null; parts: Record<string, string>;
  measured_dimensions_cm: { length: number; depth: number; height: number };
  declared_dimensions_cm: { length?: number; depth?: number; height?: number } | null;
  status: 'draft' | 'published' | 'disabled'; notes: string | null; created_at: string; dimension_gaps: string[];
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

/** Builds FormData: plain values as strings, objects/arrays as JSON, File values as files. */
export const toFormData = (values: Record<string, any>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined) continue;
    if (v instanceof File) fd.append(k, v);
    else if (v !== null && typeof v === 'object') fd.append(k, JSON.stringify(v));
    else fd.append(k, v === null ? '' : String(v));
  }
  return fd;
};

export const getStudioMeta = () => api.get<StudioMeta>('/studio/admin/meta');

type Lib = 'materials' | 'legs' | 'chairs';
export const listLibrary = <T,>(lib: Lib, params?: Record<string, any>) => api.get<T[]>(`/studio/admin/${lib}`, { params });
export const createLibraryItem = <T,>(lib: Lib, data: FormData) => api.post<T>(`/studio/admin/${lib}`, data, multipart);
export const updateLibraryItem = <T,>(lib: Lib, id: number, data: FormData) => api.put<T>(`/studio/admin/${lib}/${id}`, data, multipart);
export const archiveLibraryItem = (lib: Lib, id: number, restore = false) =>
  api.post(`/studio/admin/${lib}/${id}/${restore ? 'restore' : 'archive'}`);

export const getChairCompat = (id: number) => api.get<Compat[]>(`/studio/admin/chairs/${id}/compatibility`);
export const setChairCompat = (id: number, items: Compat[]) => api.put<Compat[]>(`/studio/admin/chairs/${id}/compatibility`, { items });

export const listStudioProducts = () => api.get<StudioProductRow[]>('/studio/admin/products');
export const getStudioProduct = (productId: number) => api.get<StudioProductDetail>(`/studio/admin/products/${productId}`);
export const saveStudioProduct = (productId: number, data: Record<string, any>) =>
  api.put<StudioProductDetail>(`/studio/admin/products/${productId}`, data);
export const addDimension = (productId: number, data: Partial<Dimension>) =>
  api.post<Dimension>(`/studio/admin/products/${productId}/dimensions`, data);
export const updateDimension = (id: number, data: Partial<Dimension>) => api.put<Dimension>(`/studio/admin/dimensions/${id}`, data);
export const deleteDimension = (id: number) => api.delete(`/studio/admin/dimensions/${id}`);
export const setProductCompat = (productId: number, items: Compat[]) =>
  api.put<StudioProductDetail>(`/studio/admin/products/${productId}/compatibility`, { items });

export const listModels = (params?: { owner_type?: ModelOwner; owner_id?: number }) => api.get<Model3D[]>('/studio/admin/models', { params });
export const uploadModel = (data: FormData) => api.post<Model3D>('/studio/admin/models', data, multipart);
export const updateModel = (id: number, data: Record<string, any>) => api.put<Model3D>(`/studio/admin/models/${id}`, data);
export const publishModel = (id: number) => api.post<Model3D>(`/studio/admin/models/${id}/publish`);
export const disableModel = (id: number) => api.post<Model3D>(`/studio/admin/models/${id}/disable`);

/* ── 3D showrooms (environment panoramas) ── */
export interface Showroom {
  id: number; name_fr: string; name_ar: string | null;
  file: { url: string; format: string; bytes?: number };
  show_background: boolean; exposure: string | number; active: boolean; sort_order: number;
}
export const listShowrooms = () => api.get<Showroom[]>('/studio/admin/showrooms');
export const createShowroom = (data: FormData) => api.post<Showroom>('/studio/admin/showrooms', data, multipart);
export const updateShowroom = (id: number, data: FormData) => api.put<Showroom>(`/studio/admin/showrooms/${id}`, data, multipart);
export const deleteShowroom = (id: number) => api.delete(`/studio/admin/showrooms/${id}`);

/* ───────── Phase 9: configurations, quotes and order tracking ───────── */
export interface StatusDef { code: string; fr: string; ar: string }
export interface QuoteTotals {
  is_final: boolean; subtotal: number; delivery_fee: number | null; total: number;
  deposit_percent: number | null; deposit_amount: number | null; balance: number | null;
}
export interface PriceLine { code: string; label_fr: string; label_ar: string; amount: number }
export interface Snapshot {
  product: { id: number; name_fr: string; name_ar: string | null; image: string | null };
  configurator_type: string; lines: PriceLine[]; total: number; deposit_percent: number | null;
  items: { position: number; item_type: string; unit_price: number; details: PriceLine[] }[];
}
export interface QuoteListItem {
  id: number; status: string; status_label: string; channel: 'form' | 'whatsapp'; customer_name: string; phone: string;
  wilaya: string | null; reference: string; product_name: string; created_at: string; updated_at: string; totals: QuoteTotals;
}
export interface QuoteDetail {
  id: number; status: string; status_label: string; channel: 'form' | 'whatsapp';
  customer_name: string; phone: string; email: string | null; wilaya_code: number | null; wilaya_label: string | null;
  commune: string | null; address: string | null; comment: string | null; admin_notes: string | null;
  final_price: number | null; final_delivery_fee: number | null; deposit_percent: number | null; deposit_amount: number | null;
  delivery_date: string | null; delivery_note: string | null;
  payments: PaymentRow[]; payment_summary: PaymentSummary;
  created_at: string; updated_at: string;
  configuration: { id: number; reference: string; created_at: string; estimated_total: number; snapshot: Snapshot; url: string };
  customer_link: string; contact_whatsapp: string; totals: QuoteTotals;
  history: { id: number; from_status: string | null; to_status: string; from_label: string | null; to_label: string; note: string | null;
    changes: Record<string, [unknown, unknown]> | null; created_at: string; admin_name: string | null }[];
}
export interface ConfigurationListItem {
  id: number; public_ref: string; product_id: number; product_name: string; configurator_type: string;
  estimated_total: number; locale: string; created_at: string; quotes: number; whatsapp_opened: number;
}

export const listStatuses = () => api.get<StatusDef[]>('/studio/admin/statuses');
export const listQuotes = (params: { status?: string; q?: string; limit?: number; offset?: number }) =>
  api.get<{ total: number; counts: Record<string, number>; items: QuoteListItem[] }>('/studio/admin/quotes', { params });
export const getQuote = (id: number) => api.get<QuoteDetail>(`/studio/admin/quotes/${id}`);
export const updateQuote = (id: number, data: Record<string, unknown>) => api.put(`/studio/admin/quotes/${id}`, data);
export const setQuoteStatus = (id: number, status: string, note?: string) => api.post(`/studio/admin/quotes/${id}/status`, { status, note });
export const listConfigurations = (params: { q?: string; without_quote?: boolean; limit?: number; offset?: number }) =>
  api.get<{ total: number; items: ConfigurationListItem[] }>('/studio/admin/configurations', { params });
export const getConfigurationByRef = (ref: string) => api.get(`/studio/admin/configurations/${encodeURIComponent(ref)}`);
export const createWhatsappQuote = (ref: string, data: Record<string, unknown>) =>
  api.post<{ id: number }>(`/studio/admin/configurations/${encodeURIComponent(ref)}/quotes`, data);
// The PDF needs the admin token: fetched as a file, then opened
export const openQuotePdf = async (id: number) => {
  const win = window.open('', '_blank');
  const { data } = await api.get(`/studio/admin/quotes/${id}/pdf`, { responseType: 'blob' });
  const url = URL.createObjectURL(data);
  if (win) win.location.href = url; else window.location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/* ───────── Phase 10: payments and delivery ───────── */
export type PaymentStatus = 'pending' | 'accepted' | 'rejected' | 'failed';
export interface PaymentRow {
  id: number; kind: 'deposit' | 'balance'; method: string; method_label: string; amount: number; status: PaymentStatus;
  submitted_via: 'customer' | 'admin' | 'provider'; customer_reference: string | null; customer_note: string | null;
  admin_note?: string | null; rejection_reason: string | null; created_at: string; reviewed_at: string | null;
  has_proof: boolean; reviewed_by: string | null;
  quote_id?: number; customer_name?: string; phone?: string; quote_status?: string; public_ref?: string;
}
export interface PaymentSummary {
  total: number; deposit_due: number; paid: number; deposit_paid: boolean; fully_paid: boolean;
  remaining_deposit: number; remaining_total: number; pending: number;
}
export const listPayments = (status?: PaymentStatus) =>
  api.get<{ counts: Record<string, number>; items: PaymentRow[] }>('/studio/admin/payments', { params: status ? { status } : {} });
export const acceptPayment = (id: number, data: { amount?: number; note?: string }) => api.post(`/studio/admin/payments/${id}/accept`, data);
export const rejectPayment = (id: number, data: { reason: string; note?: string }) => api.post(`/studio/admin/payments/${id}/reject`, data);
export const recordPayment = (quoteId: number, data: { kind: string; method: string; amount: number; note?: string }) =>
  api.post(`/studio/admin/quotes/${quoteId}/payments`, data);
// Proofs are private: fetched with the admin token, shown from memory
export const fetchProof = async (id: number) => {
  const { data } = await api.get(`/studio/admin/payments/${id}/proof`, { responseType: 'blob' });
  return URL.createObjectURL(data as Blob);
};
