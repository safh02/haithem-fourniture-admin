import {useEffect,useState} from 'react';
import {Plus,Search,Package,AlertTriangle,Layers,ArrowDownUp} from 'lucide-react';
import {useAuth} from '../../context/AuthContext';
import {can} from '../../context/permissions';
import Modal from '../../components/Modal';
import {stock,createStock,updateStock,archiveStock,moveStock,movements,references,rules,addRule,deleteRule,track,reservations,retryReservation,type StockItem,type Movement,type References,type Rule,type Reservation} from '../../api/operations';
import {apiErrorText} from '../../api/studio';
import {inputCls,btnPrimary,btnSecondary,btnSmall,Field,ErrorBox,Empty,StatusPill,money} from '../studio/ui';
const kinds:Record<string,string>={table:'Tables à manger / autres',coffee_table:'Tables basses',nesting_tables:'Tables gigognes',sofa:'Salons',chair:'Chaises',leg:'Pieds',top:'Plateaux',fabric:'Tissus',material:'Matières',other:'Autres'};
const units:Record<string,string>={piece:'Pièce',set:'Ensemble',m:'Mètre',m2:'m²',kg:'kg'};
const reasons:Record<string,string>={receipt:'Entrée',issue:'Sortie',adjustment:'Ajustement',reserve:'Réservation',release:'Libération',consume:'Fabrication'};
const states:Record<string,string>={pending:'À réserver',mapping_missing:'Nomenclature incomplète',shortage:'Stock insuffisant',reserved:'Réservé',consumed:'Consommé',released:'Libéré',untracked:'Non suivi'};
const studioTypes:Record<string,string>={dining_table:'Table à manger',coffee_table:'Table basse',nesting_tables:'Tables gigognes',sofa:'Salon'};
const matchLabels:Record<string,string>={main:'Meuble principal (chaque pièce)',chair:'Modèle de chaise',leg:'Modèle de pieds',material:'Matière / finition',dimension:'Dimension'};
const qty=(v:string|number)=>Number(v).toLocaleString('fr-DZ',{maximumFractionDigits:3});
const heading=(s:string)=> <h2 className="text-lg font-semibold">{s}</h2>;
function StockForm({item,onDone,onClose}:{item:StockItem|'new';onDone:()=>void;onClose:()=>void}){
 const [f,setF]=useState({sku:item==='new'?'':item.sku,name:item==='new'?'':item.name,kind:item==='new'?'leg':item.kind,unit:item==='new'?'piece':item.unit,color:item==='new'?'':item.color||'',dimensions:item==='new'?'':item.dimensions||'',notes:item==='new'?'':item.notes||'',min_stock:item==='new'?'0':item.min_stock,cost:item==='new'?'':item.cost||'',initial_stock:'0'});
 const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const change=(k:keyof typeof f,v:string)=>setF(o=>({...o,[k]:v}));
 const save=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);setError('');try{if(item==='new')await createStock(f);else await updateStock(item.id,f);onDone();}catch(e){setError(apiErrorText(e));}finally{setBusy(false);}};
 return <form onSubmit={save} className="space-y-4">
  <div className="grid sm:grid-cols-2 gap-3">
   <Field label="Référence SKU"><input className={inputCls} required maxLength={80} value={f.sku} onChange={e=>change('sku',e.target.value)}/></Field>
   <Field label="Nom de l’article"><input className={inputCls} required maxLength={180} value={f.name} onChange={e=>change('name',e.target.value)}/></Field>
   <Field label="Catégorie"><select className={inputCls} value={f.kind} onChange={e=>change('kind',e.target.value)}>{Object.entries(kinds).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></Field>
   <Field label="Unité"><select className={inputCls} value={f.unit} onChange={e=>change('unit',e.target.value)}>{Object.entries(units).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></Field>
   <Field label="Couleur / finition"><input className={inputCls} value={f.color} onChange={e=>change('color',e.target.value)}/></Field>
   <Field label="Dimensions"><input className={inputCls} value={f.dimensions} onChange={e=>change('dimensions',e.target.value)}/></Field>
   <Field label="Seuil d’alerte"><input className={inputCls} type="number" min="0" step=".001" required value={f.min_stock} onChange={e=>change('min_stock',e.target.value)}/></Field>
   <Field label="Coût unitaire d’achat (DA)"><input className={inputCls} type="number" min="0" step=".01" value={f.cost} onChange={e=>change('cost',e.target.value)}/></Field>
   {item==='new'&&<Field label="Stock physique initial"><input className={inputCls} type="number" min="0" step=".001" required value={f.initial_stock} onChange={e=>change('initial_stock',e.target.value)}/></Field>}
  </div>
  <Field label="Notes internes"><textarea className={inputCls} rows={2} value={f.notes} maxLength={1000} onChange={e=>change('notes',e.target.value)}/></Field>
  <ErrorBox text={error}/><div className="flex justify-end gap-2"><button type="button" className={btnSecondary} disabled={busy} onClick={onClose}>Annuler</button><button className={btnPrimary} disabled={busy}>Enregistrer</button></div>
 </form>;
}
function MovementForm({item,onDone}:{item:StockItem;onDone:()=>void}){
 const [reason,setReason]=useState('receipt'),[quantity,setQuantity]=useState(''),[note,setNote]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
 const save=async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);try{await moveStock(item.id,{reason,quantity,note});onDone();}catch(e){setErr(apiErrorText(e));}finally{setBusy(false);}};
 return <form className="space-y-4" onSubmit={save}>
  <p className="text-sm text-gray-600">{item.name} · Disponible : {qty(item.available)} {units[item.unit]}</p>
  <Field label="Mouvement"><select className={inputCls} value={reason} onChange={e=>setReason(e.target.value)}>{['receipt','issue','adjustment'].map(k=><option key={k} value={k}>{reasons[k]}</option>)}</select></Field>
  <Field label="Quantité" hint={reason==='adjustment'?'Indiquez le changement (+ ou −), pas le stock final.':undefined}><input className={inputCls} required type="number" step=".001" min={reason==='adjustment'?undefined:'.001'} value={quantity} onChange={e=>setQuantity(e.target.value)}/></Field>
  <Field label="Motif / référence"><textarea required maxLength={1000} className={inputCls} value={note} onChange={e=>setNote(e.target.value)}/></Field>
  <ErrorBox text={err}/><button className={btnPrimary} disabled={busy}>Valider le mouvement</button>
 </form>;
}
function Recipes({items,editable,deletable}:{items:StockItem[];editable:boolean;deletable:boolean}){
 const [refs,setRefs]=useState<References|null>(null),[product,setProduct]=useState(''),[rows,setRows]=useState<Rule[]>([]),[f,setF]=useState({item_id:'',match_kind:'main',match_id:'',dimension_id:'',finish_id:'',quantity:'1'}),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const loadRefs=()=>references().then(r=>setRefs(r.data)).catch(e=>setError(apiErrorText(e)));
 useEffect(()=>{loadRefs();},[]);
 const loadRules=()=>{if(product)rules(Number(product)).then(r=>setRows(r.data)).catch(e=>setError(apiErrorText(e)));else setRows([]);};
 useEffect(()=>{setRows([]);setF(x=>({...x,dimension_id:'',match_id:''}));loadRules();},[product]);
 const current=refs?.products.find(p=>p.id===Number(product)), dims=refs?.dimensions.filter(d=>d.product_id===Number(product))||[];
 const choices=f.match_kind==='chair'?refs?.chairs:f.match_kind==='leg'?refs?.legs:f.match_kind==='material'?refs?.materials:f.match_kind==='dimension'?dims:[];
 const update=(k:keyof typeof f,v:string)=>setF(old=>({...old,[k]:v,...(k==='match_kind'?{match_id:''}:{}),...(k==='match_kind'&&v==='dimension'?{dimension_id:''}:{})}));
 const run=async(fn:()=>Promise<any>)=>{setBusy(true);setError('');try{await fn();await loadRefs();loadRules();}catch(e){setError(apiErrorText(e));}finally{setBusy(false);}};
 const label=(r:Rule)=>{const a=r.match_kind==='chair'?refs?.chairs:r.match_kind==='leg'?refs?.legs:r.match_kind==='material'?refs?.materials:r.match_kind==='dimension'?dims:[];return matchLabels[r.match_kind]+(r.match_id?' — '+(a?.find(x=>x.id===r.match_id)?.name_fr||'#'+r.match_id):'');};
 return <div className="space-y-4"><div className="bg-white rounded-lg border p-5 space-y-3">
  {heading('Nomenclature par produit')}<p className="text-sm text-gray-600">Associez les articles stockés aux choix du Design Studio. Une règle s’applique à chaque pièce correspondante, par exemple 4 pieds par table, 4 par chaise ou un plateau par table gigogne.</p>
  <Field label="Produit du catalogue"><select className={inputCls} value={product} onChange={e=>setProduct(e.target.value)}><option value="">Choisir un produit</option>{refs?.products.map(p=><option key={p.id} value={p.id}>{p.name_fr}{p.configurator_type&&studioTypes[p.configurator_type]?' · '+studioTypes[p.configurator_type]:p.studio_id?'':' (Studio non configuré)'}</option>)}</select></Field>
  {current&&<div className="flex flex-wrap justify-between items-center gap-2 bg-gray-50 rounded-lg p-3"><div><strong className="text-sm">Réservation automatique</strong><p className="text-xs text-gray-600">{current.tracked?'Activée':'Désactivée'} · Activez uniquement après avoir vérifié toutes les règles.</p></div>{editable&&<button className={btnSecondary} disabled={busy||!current.studio_id||(!current.tracked&&!rows.length)} onClick={()=>run(()=>track(current.id,!current.tracked))}>{current.tracked?'Désactiver':'Activer le suivi'}</button>}</div>}
  <ErrorBox text={error}/>
 </div>
 {product&&<>
  <div className="bg-white rounded-lg border overflow-x-auto"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{['Article','Correspondance','Dimension / finition','Quantité',''].map((t,i)=><th key={i} className="p-3 text-left">{t}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t"><td className="p-3">{r.sku} · {r.name}</td><td className="p-3">{label(r)}</td><td className="p-3">{[r.dimension_id?dims.find(d=>d.id===r.dimension_id)?.name_fr||'#'+r.dimension_id:'Toutes',r.finish_id?refs?.materials.find(m=>m.id===r.finish_id)?.name_fr||'#'+r.finish_id:'Toutes'].join(' / ')}</td><td className="p-3">{qty(r.quantity)} {units[r.unit]}</td><td className="p-3">{deletable&&<button className={btnSmall} disabled={busy} onClick={()=>{if(confirm('Retirer cette règle pour les futures réservations ?'))void run(()=>deleteRule(r.id));}}>Retirer</button>}</td></tr>)}</tbody></table>{!rows.length&&<p className="p-6 text-center text-sm text-gray-500">Aucune règle pour ce produit.</p>}</div>
  {editable&&<form className="bg-white border rounded-lg p-5 space-y-3" onSubmit={e=>{e.preventDefault();void run(()=>addRule(Number(product),f));}}>
    {heading('Ajouter une règle')}
    <div className="grid md:grid-cols-2 gap-3"><Field label="Article stocké"><select required className={inputCls} value={f.item_id} onChange={e=>update('item_id',e.target.value)}><option value="">Sélectionner</option>{items.filter(i=>i.active).map(i=><option key={i.id} value={i.id}>{i.sku} · {i.name}</option>)}</select></Field>
    <Field label="Choix associé"><select className={inputCls} value={f.match_kind} onChange={e=>update('match_kind',e.target.value)}>{Object.entries(matchLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></Field>
    {f.match_kind!=='main'&&<Field label="Modèle / option"><select className={inputCls} required value={f.match_id} onChange={e=>update('match_id',e.target.value)}><option value="">Sélectionner</option>{choices?.map(c=><option key={c.id} value={c.id}>{c.name_fr}</option>)}</select></Field>}
    {f.match_kind!=='dimension'&&<Field label="Limiter à une dimension"><select className={inputCls} value={f.dimension_id} onChange={e=>update('dimension_id',e.target.value)}><option value="">Toutes</option>{dims.map(c=><option key={c.id} value={c.id}>{c.name_fr}</option>)}</select></Field>}
    <Field label="Limiter à une finition de pieds"><select className={inputCls} value={f.finish_id} onChange={e=>update('finish_id',e.target.value)}><option value="">Toutes</option>{refs?.materials.filter(m=>['leg_finish','wood','metal'].includes(m.category||'')).map(c=><option key={c.id} value={c.id}>{c.name_fr}</option>)}</select></Field>
    <Field label="Quantité par pièce"><input className={inputCls} required type="number" min=".001" step=".001" value={f.quantity} onChange={e=>update('quantity',e.target.value)}/></Field></div>
    <p className="text-xs text-gray-500">Les règles sont cumulatives. Pour les tissus sur mesure, indiquez la consommation réelle validée par l’atelier. Les réservations existantes ne changent pas.</p><button className={btnPrimary} disabled={busy||!current?.studio_id}>Ajouter la règle</button>
  </form>}
 </>}
 </div>;
}
function Reservations({editable}:{editable:boolean}){
 const [rows,setRows]=useState<Reservation[]>([]),[error,setError]=useState(''),[msg,setMsg]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState<number|null>(null);
 const load=()=>{setLoading(true);reservations().then(r=>setRows(r.data)).catch(e=>setError(apiErrorText(e))).finally(()=>setLoading(false));};
 useEffect(load,[]);
 const retry=async(id:number)=>{setBusy(id);setError('');setMsg('');try{const r=await retryReservation(id);setMsg(states[r.data.state]||r.data.state);load();}catch(e){setError(apiErrorText(e));}finally{setBusy(null);}};
 return <div className="space-y-3"><div className="flex justify-between items-center">{heading('Réservations Design Studio')}<button className={btnSecondary} onClick={load}>Actualiser</button></div><ErrorBox text={error}/>{msg&&<p className="text-sm text-gray-700" role="status">{msg}</p>}
 {loading?<p>Chargement…</p>:rows.length===0?<Empty title="Aucune réservation" text="Les devis confirmés des produits suivis apparaîtront ici."/>:rows.map(r=><article key={r.quote_id} className="bg-white border rounded-xl p-5 space-y-3"><div className="flex justify-between"><div><p className="text-xs text-gray-500">{r.public_ref}</p><h3 className="font-semibold">{r.product_name}</h3></div><StatusPill tone={['shortage','mapping_missing'].includes(r.state)?'warn':'light'}>{states[r.state]||r.state}</StatusPill></div>
 <div className="divide-y text-sm">{(r.items.length?r.items:r.requirements).map(i=><div key={i.sku} className="flex justify-between gap-2 py-2"><span>{i.sku} · {i.name}</span><span>{qty(i.quantity)} {units[i.unit]}{'available' in i?' · disponible '+qty(Number(i.available)):''}</span></div>)}</div>
 {editable&&['pending','shortage','mapping_missing'].includes(r.state)&&<button className={btnSecondary} disabled={busy!==null} onClick={()=>retry(r.quote_id)}>Réessayer la réservation</button>}</article>)}</div>;
}
function Movements(){
 const [rows,setRows]=useState<Movement[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 useEffect(()=>{movements().then(r=>setRows(r.data)).catch(e=>setError(apiErrorText(e))).finally(()=>setLoading(false));},[]);
 return <div><ErrorBox text={error}/>{loading?<p>Chargement…</p>:rows.length===0?<Empty title="Aucun mouvement enregistré"/>:<div className="bg-white border rounded-xl overflow-x-auto"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{['Date','Article','Mouvement','Physique','Réservé','Motif / acteur'].map(t=><th key={t} className="text-left p-3">{t}</th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.id} className="border-t"><td className="p-3 whitespace-nowrap">{new Date(r.created_at).toLocaleString('fr-DZ')}</td><td className="p-3">{r.sku} · {r.name}</td><td className="p-3">{reasons[r.reason]}</td><td className="p-3 tabular-nums">{Number(r.delta)>0?'+':''}{qty(r.delta)}</td><td className="p-3 tabular-nums">{Number(r.reserved_delta)>0?'+':''}{qty(r.reserved_delta)}</td><td className="p-3">{r.note|| (r.quote_id?'Devis #'+r.quote_id:'—')}<p className="text-xs text-gray-500">{r.actor_name||'Système'}</p></td></tr>)}</tbody></table></div>}</div>;
}
export default function Inventory(){
 const {admin}=useAuth(),editable=can(admin,'inventory','update'),deletable=can(admin,'inventory','delete'),creatable=can(admin,'inventory','create');
 const [items,setItems]=useState<StockItem[]>([]),[tab,setTab]=useState('articles'),[query,setQuery]=useState(''),[kind,setKind]=useState(''),[onlyLow,setOnlyLow]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[edit,setEdit]=useState<StockItem|'new'|null>(null),[move,setMove]=useState<StockItem|null>(null);
 const load=()=>{setLoading(true);stock().then(r=>{setItems(r.data);setError('');}).catch(e=>setError(apiErrorText(e))).finally(()=>setLoading(false));};
 useEffect(load,[]);
 const visible=items.filter(i=>(!kind||i.kind===kind)&&(!onlyLow||i.active&&Number(i.available)<=Number(i.min_stock))&&[i.name,i.sku,i.color].some(x=>x?.toLowerCase().includes(query.toLowerCase())));
 const archive=async(i:StockItem)=>{if(!confirm(i.active?'Archiver cet article ? Le stock et son historique sont conservés.':'Réactiver cet article ?'))return;try{await archiveStock(i.id,!i.active);load();}catch(e){setError(apiErrorText(e));}};
 const low=items.filter(i=>i.active&&Number(i.available)<=Number(i.min_stock)).length;
 return <div className="p-8 space-y-5"><header className="flex justify-between items-start gap-3"><div><h1 className="text-[34px] font-bold leading-none">Inventaire</h1><p className="mt-3 text-sm text-gray-600">Produits finis, composants, stock disponible et réservations.</p></div>{creatable&&<button className={btnPrimary+' flex gap-2 items-center'} onClick={()=>setEdit('new')}><Plus size={17}/> Nouvel article</button>}</header>
 <div className="grid grid-cols-3 gap-3">{[{label:'Articles actifs',n:items.filter(i=>i.active).length,icon:Package},{label:'Articles en alerte',n:low,icon:AlertTriangle},{label:'Références réservées',n:items.filter(i=>Number(i.reserved)>0).length,icon:Layers}].map(({label,n,icon:Icon})=><div key={label} className="bg-white p-4 border rounded-lg"><div className="flex items-center gap-2 text-xs text-gray-500"><Icon size={15}/>{label}</div><p className="text-2xl font-bold mt-2">{n}</p></div>)}</div>
 <nav className="flex flex-wrap gap-2">{[['articles','Articles'],['movements','Mouvements'],['recipes','Nomenclatures'],['reservations','Réservations']].map(([v,l])=><button key={v} onClick={()=>setTab(v)} className={tab===v?btnPrimary:btnSecondary}>{l}</button>)}</nav>
 <ErrorBox text={error}/>
 {tab==='articles'&&<><div className="flex flex-wrap gap-3 items-center"><div className="relative flex-1 min-w-[200px]"><Search size={16} className="absolute left-3 top-3 text-gray-400"/><input className={inputCls+' pl-9'} placeholder="Rechercher une référence, un meuble…" value={query} onChange={e=>setQuery(e.target.value)}/></div><select className={inputCls+' !w-auto'} value={kind} onChange={e=>setKind(e.target.value)}><option value="">Toutes les catégories</option>{Object.entries(kinds).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><label className="flex gap-2 text-sm"><input type="checkbox" checked={onlyLow} onChange={e=>setOnlyLow(e.target.checked)}/> Stock faible</label><button className={btnSecondary} onClick={load}>Actualiser</button></div>
 {loading?<p>Chargement…</p>:visible.length===0?<Empty title="Aucun article" text="Créez vos articles et saisissez les quantités réelles, sans données de démonstration."/>:<div className="bg-white border rounded-xl overflow-x-auto"><table className="w-full text-sm"><thead className="bg-gray-50"><tr>{['Référence / article','Catégorie','Physique','Réservé','Disponible','Coût / unité','Statut','Actions'].map(t=><th key={t} className="p-3 text-left whitespace-nowrap">{t}</th>)}</tr></thead><tbody>{visible.map(i=><tr key={i.id} className="border-t"><td className="p-3"><p className="font-medium">{i.name}</p><p className="text-xs text-gray-500">{[i.sku,i.color,i.dimensions].filter(Boolean).join(' · ')}</p></td><td className="p-3">{kinds[i.kind]}</td><td className="p-3 tabular-nums">{qty(i.on_hand)} <span className="text-xs text-gray-500">{units[i.unit]}</span></td><td className="p-3 tabular-nums">{qty(i.reserved)}</td><td className="p-3 tabular-nums font-semibold">{qty(i.available)}</td><td className="p-3 whitespace-nowrap">{money(i.cost)}</td><td className="p-3"><StatusPill tone={!i.active||Number(i.available)<=Number(i.min_stock)?'warn':'light'}>{!i.active?'Archivé':Number(i.available)===0?'Rupture':Number(i.available)<=Number(i.min_stock)?'Stock faible':'Disponible'}</StatusPill></td><td className="p-3"><div className="flex flex-wrap gap-1">{editable&&<><button className={btnSmall} onClick={()=>setEdit(i)}>Modifier</button>{i.active&&<button className={btnSmall} onClick={()=>setMove(i)}><ArrowDownUp size={13} className="inline"/> Mouvement</button>}</>}{deletable&&<button className={btnSmall} onClick={()=>archive(i)}>{i.active?'Archiver':'Réactiver'}</button>}</div></td></tr>)}</tbody></table></div>}</>}
 {tab==='movements'&&<Movements/>}{tab==='recipes'&&<Recipes items={items} editable={editable} deletable={deletable}/>} {tab==='reservations'&&<Reservations editable={editable}/>}
 <Modal isOpen={!!edit} title={edit==='new'?'Nouvel article':'Modifier l’article'} size="lg" onClose={()=>setEdit(null)}>{edit&&<StockForm key={edit==='new'?'new':edit.id} item={edit} onClose={()=>setEdit(null)} onDone={()=>{setEdit(null);load();}}/>}</Modal>
 <Modal isOpen={!!move} title="Enregistrer un mouvement" onClose={()=>setMove(null)}>{move&&<MovementForm item={move} onDone={()=>{setMove(null);load();}}/>}</Modal>
 </div>;
}
