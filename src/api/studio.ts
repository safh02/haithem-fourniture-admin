// Haithem Design Studio — admin API (all routes need the admin JWT, added by the shared axios instance)
import api from './index';

export interface StudioSettings {
  id: number;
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
