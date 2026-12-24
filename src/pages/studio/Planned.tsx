import { Clock } from 'lucide-react';
import type { StudioSection } from './sections';

// Placeholder for sections whose screens come in a later phase. Says so plainly.
const Planned = ({ section }: { section: StudioSection }) => (
  <div className="bg-white rounded-lg border border-gray-200 p-10 max-w-2xl">
    <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-5">
      <Clock size={18} className="text-gray-900" />
    </div>
    <h2 className="text-xl font-bold tracking-[-0.03em] text-gray-900">{section.label}</h2>
    <p className="text-gray-600 text-sm mt-2 leading-relaxed">{section.description}</p>
    <p className="mt-6 inline-block text-xs font-medium text-gray-700 bg-gray-100 rounded-full px-3 py-1">
      Disponible en phase {section.phase}
    </p>
  </div>
);

export default Planned;
