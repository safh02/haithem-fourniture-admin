import type { Admin } from '../types';
export const MODULES = {
  catalogue: ['Catalogue produits',['read','create','update','delete']],
  orders: ['Commandes',['read','update']], quotes: ['Devis classiques',['read','update']],
  b2b: ['Clients B2B',['read','create','update']], analytics: ['Statistiques financières',['read']],
  studio_catalogue: ['Design Studio : produits, matières, pieds, 3D',['read','create','update','delete']],
  studio_quotes: ['Design Studio : devis et suivi (prix inclus)',['read','create','update']],
  studio_payments: ['Paiements et justificatifs',['read','create','update']],
  studio_delivery: ['Tarifs et zones de livraison',['read','update']],
  studio_settings: ['Réglages du Design Studio',['read','update']],
  showroom: ['Showroom du site : scènes et points interactifs',['read','update']],
  inventory: ['Inventaire et nomenclatures (coûts inclus)',['read','create','update','delete']],
  production: ['Atelier / fabrication',['read','update']], shipping: ['Livraisons clients',['read','update']],
} as const;
export type Module=keyof typeof MODULES;
export type Action='read'|'create'|'update'|'delete';
export type Rights=Partial<Record<Module,Action[]>>;
export const owner=(admin:Admin|null)=>admin?.role==='owner';
export const can=(admin:Admin|null,module:Module,action:Action='read')=>!!admin&&(owner(admin)||(admin.role==='admin'&&!['inventory','production','shipping','showroom'].includes(module))||!!admin.permissions?.[module]?.includes(action));
export const studioModules:Module[]=['studio_catalogue','studio_quotes','studio_payments','studio_delivery','studio_settings'];
export const canStudio=(a:Admin|null)=>studioModules.some(m=>can(a,m));
export const fullOverview=(a:Admin|null)=>['studio_settings','studio_delivery','studio_catalogue'].every(m=>can(a,m as Module));
export function sectionAllowed(a:Admin|null,path:string){
  if(!path)return fullOverview(a);
  if(['produits','matieres','pieds','chaises','modeles-3d','showrooms'].includes(path))return can(a,'studio_catalogue');
  if(['configurations','suivi'].includes(path))return can(a,'studio_quotes');
  if(path==='paiements')return can(a,'studio_payments');
  if(path==='livraison')return can(a,'studio_delivery');
  if(path==='reglages')return can(a,'studio_settings');
  return owner(a)||a?.role==='admin';
}

