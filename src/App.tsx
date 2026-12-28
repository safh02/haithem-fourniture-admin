import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider,useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Quotes from './pages/Quotes';
import B2B from './pages/B2B';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import { lazy, Suspense } from 'react';
import {can,canStudio,owner,type Module} from './context/permissions';
import Home from './pages/operations/Home';
import Password from './pages/operations/Password';
const Showroom=lazy(()=>import('./pages/Showroom'));
const Team=lazy(()=>import('./pages/operations/Team'));
const Inventory=lazy(()=>import('./pages/operations/Inventory'));
const Audit=lazy(()=>import('./pages/operations/Audit'));
const Work=lazy(()=>import('./pages/operations/Work'));
const studioEnabled=import.meta.env.VITE_DESIGN_STUDIO==='true';
const StudioPage=lazy(()=>import('./pages/studio/StudioPage'));
function Gate({children,module,ownerOnly,studio}:{children:React.ReactNode;module?:Module;ownerOnly?:boolean;studio?:boolean}){
  const {admin}=useAuth();
  if(admin?.must_change_password)return <Password forced/>;
  if((module&&!can(admin,module))||(ownerOnly&&!owner(admin))||(studio&&!canStudio(admin)))
    return <Layout><div className="p-8"><h1 className="text-2xl font-bold">Accès non autorisé</h1><p className="mt-2 text-sm text-gray-600">Contactez le propriétaire pour demander un accès à ce module.</p></div></Layout>;
  return <Layout><Suspense fallback={<p className="p-8 text-sm text-gray-500">Chargement…</p>}>{children}</Suspense></Layout>;
}
function Start(){const {admin}=useAuth();return can(admin,'analytics')?<Dashboard/>:<Home/>;}
const page=(node:React.ReactNode,module?:Module,ownerOnly=false,studio=false)=><ProtectedRoute><Gate module={module} ownerOnly={ownerOnly} studio={studio}>{node}</Gate></ProtectedRoute>;
const App=()=> <AuthProvider><BrowserRouter><Routes>
  <Route path="/login" element={<Login/>}/>
  <Route path="/" element={page(<Start/>)}/>
  <Route path="/showroom" element={page(<Showroom/>,'showroom')}/>
  <Route path="/products" element={page(<Products/>,'catalogue')}/>
  <Route path="/orders" element={page(<Orders/>,'orders')}/>
  <Route path="/quotes" element={page(<Quotes/>,'quotes')}/>
  <Route path="/b2b" element={page(<B2B/>,'b2b')}/>
  <Route path="/analytics" element={page(<Analytics/>,'analytics')}/>
  <Route path="/settings" element={page(<Settings/>)}/>
  <Route path="/inventory/*" element={page(<Inventory/>,'inventory')}/>
  <Route path="/team" element={page(<Team/>,undefined,true)}/>
  <Route path="/audit" element={page(<Audit/>,undefined,true)}/>
  <Route path="/production" element={page(<Work key="production" module="production"/>,'production')}/>
  <Route path="/shipping" element={page(<Work key="shipping" module="shipping"/>,'shipping')}/>
  {studioEnabled&&<Route path="/studio/*" element={page(<StudioPage/>,undefined,false,true)}/>}
  <Route path="*" element={<Navigate to="/" replace/>}/>
</Routes></BrowserRouter></AuthProvider>;
export default App;

