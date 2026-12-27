import { NavLink, Route, Routes, Navigate } from 'react-router-dom';
import { studioSections } from './sections';
import Overview from './Overview';
import StudioSettingsPage from './StudioSettings';
import Delivery from './Delivery';
import Planned from './Planned';
import Products from './Products';
import Materials from './Materials';
import Legs from './Legs';
import Chairs from './Chairs';
import Models3D from './Models3D';
import Showrooms from './Showrooms';
import { QuotesScreen, TrackingScreen } from './Quotes';
import Payments from './Payments';
import { useAuth } from '../../context/AuthContext';
import { sectionAllowed } from '../../context/permissions';

const screens: Record<string, React.ComponentType> = {
  '': Overview,
  produits: Products,
  matieres: Materials,
  pieds: Legs,
  chaises: Chairs,
  'modeles-3d': Models3D,
  showrooms: Showrooms,
  configurations: QuotesScreen,
  suivi: TrackingScreen,
  paiements: Payments,
  livraison: Delivery,
  reglages: StudioSettingsPage,
};

const StudioPage = () => {
 const {admin}=useAuth();
 const sections=studioSections.filter(s=>sectionAllowed(admin,s.path));
 const first=sections[0]?.path;
 return (
  <div className="p-8">
    <div className="mb-6">
      <h1 className="text-[34px] leading-none font-bold tracking-[-0.035em] text-gray-900">Design Studio</h1>
      <p className="font-serif italic text-gray-600 text-[15px] mt-3">Personnalisation des meubles, devis et commandes sur mesure</p>
    </div>

    <nav className="flex flex-wrap gap-2 mb-8 border-b border-gray-200 pb-4" aria-label="Sections du Design Studio">
      {sections.map((s) => (
        <NavLink
          key={s.path}
          to={s.path ? `/studio/${s.path}` : '/studio'}
          end={!s.path}
          className={({ isActive }) =>
            `px-3.5 py-2 rounded-lg text-sm transition-colors ${
              isActive ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-400'
            }`
          }
        >
          {s.label}
          {s.phase && <span className="ml-1.5 text-[10px] opacity-60">P{s.phase}</span>}
        </NavLink>
      ))}
    </nav>

    <Routes>
      {sections.map((s) => {
        const Screen = screens[s.path];
        return (
          <Route
            key={s.path}
            path={s.path ? `${s.path}/*` : undefined}
            index={!s.path}
            element={Screen ? <Screen /> : <Planned section={s} />}
          />
        );
      })}
      {!sections.some(s=>!s.path)&&first&&<Route index element={<Navigate to={'/studio/'+first} replace/>}/>}
      <Route path="*" element={<Navigate to={first?'/studio/'+first:'/studio'} replace />} />
    </Routes>
  </div>
 );
};

export default StudioPage;
