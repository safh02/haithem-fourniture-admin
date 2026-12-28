import api from './index';
import type {Rights} from '../context/permissions';
export interface Employee {id:number;name:string;email:string;role:string;permissions:Rights;active:boolean;must_change_password:boolean;created_at:string}
export const listTeam=()=>api.get<Employee[]>('/operations/team');
export const addEmployee=(d:{name:string;email:string;password:string;permissions:Rights})=>api.post('/operations/team',d);
export const changeEmployee=(id:number,d:Record<string,unknown>)=>api.patch('/operations/team/'+id,d);
export interface AuditRow{id:string;action:string;target:string;actor_name:string|null;actor_email:string|null;created_at:string}
export const listAudit=()=>api.get<AuditRow[]>('/operations/audit');
export interface StockItem {id:number;sku:string;name:string;kind:string;unit:string;color:string|null;dimensions:string|null;notes:string|null;on_hand:string;reserved:string;available:string;min_stock:string;cost:string|null;active:boolean}
export interface Movement {id:string;item_id:number;sku:string;name:string;actor_name:string|null;quote_id:number|null;reason:string;delta:string;reserved_delta:string;note:string|null;created_at:string}
export interface Ref {id:number;name_fr:string;product_id?:number;studio_id?:number|null;configurator_type?:string|null;tracked?:boolean;category?:string}
export interface References {products:Ref[];legs:Ref[];materials:Ref[];chairs:Ref[];dimensions:Ref[]}
export interface Rule {id:number;item_id:number;sku:string;name:string;unit:string;match_kind:string;match_id:number;dimension_id:number;finish_id:number;quantity:string}
export interface Reservation {quote_id:number;public_ref:string;product_name:string;status:string;state:string;items:{name:string;sku:string;quantity:number;unit:string}[];requirements:{name:string;sku:string;quantity:number;available:number;unit:string}[]}
const base='/operations/inventory';
export const stock=()=>api.get<StockItem[]>(base+'/items');
export const createStock=(d:Record<string,unknown>)=>api.post(base+'/items',d);
export const updateStock=(id:number,d:Record<string,unknown>)=>api.put(base+'/items/'+id,d);
export const archiveStock=(id:number,active:boolean)=>api.patch(base+'/items/'+id+'/archive',{active});
export const moveStock=(id:number,d:Record<string,unknown>)=>api.post(base+'/items/'+id+'/movements',d);
export const movements=(id?:number)=>api.get<Movement[]>(base+'/movements',{params:{item_id:id}});
export const references=()=>api.get<References>(base+'/references');
export const rules=(p:number)=>api.get<Rule[]>(base+'/rules/'+p);
export const addRule=(p:number,d:Record<string,unknown>)=>api.post(base+'/rules/'+p,d);
export const deleteRule=(id:number)=>api.delete(base+'/rules/'+id);
export const track=(p:number,enabled:boolean)=>api.put(base+'/tracking/'+p,{enabled});
export const reservations=()=>api.get<Reservation[]>(base+'/reservations');
export const retryReservation=(id:number)=>api.post(base+'/reservations/'+id+'/retry');
export interface WorkRow {id:number;status:string;public_ref:string;product_name:string;stock_state:string;items:{type:string;selection:Record<string,unknown>}[];customer_name?:string;phone?:string;address?:string;commune?:string;wilaya_code?:number;delivery_date?:string}
export const work=(module:string)=>api.get<WorkRow[]>('/operations/'+module);
export const advance=(module:string,id:number,status:string)=>api.post('/operations/'+module+'/'+id+'/status',{status});
