// Single source of truth for the Design Studio sub-navigation.
// `phase` marks sections whose screens are delivered in a later phase.
export interface StudioSection {
  path: string;           // relative to /studio
  label: string;
  description: string;
  phase?: number;
}

export const studioSections: StudioSection[] = [
  { path: '', label: "Vue d'ensemble", description: 'État de la configuration du module' },
  { path: 'produits', label: 'Produits personnalisables',
    description: 'Activer la personnalisation par produit, type de configurateur, dimensions, prix de base, délais.' },
  { path: 'matieres', label: 'Matières & couleurs',
    description: 'Tissus, plateaux, bordures, finitions, textures PBR et suppléments de prix.' },
  { path: 'pieds', label: 'Pieds',
    description: 'Modèles de pieds, photos, fichiers 3D, matières, couleurs, compatibilités et prix.' },
  { path: 'chaises', label: 'Chaises',
    description: 'Modèles de chaises, tissus, pieds, finitions décoratives, prix et capacités des tables.' },
  { path: 'modeles-3d', label: 'Modèles 3D',
    description: 'Import GLB/glTF, association aux produits et aux pièces, aperçu, vérification des dimensions, publication.' },
  { path: 'showrooms', label: 'Showrooms 3D',
    description: 'Panoramas 360° (HDR, JPG, PNG, WebP) qui éclairent la vue 3D et peuvent s’afficher derrière le meuble.' },
  { path: 'configurations', label: 'Configurations & devis', phase: 9,
    description: 'Références, configuration complète chaise par chaise, prix estimé et final, PDF, lien sécurisé.' },
  { path: 'suivi', label: 'Suivi des commandes', phase: 9,
    description: 'Les 16 statuts, de la configuration enregistrée à la commande terminée, avec historique.' },
  { path: 'paiements', label: 'Paiements', phase: 10,
    description: 'Méthodes de paiement, justificatifs, validation des acomptes, soldes restants.' },
  { path: 'livraison', label: 'Livraison', description: 'Wilayas desservies, frais et délais' },
  { path: 'statistiques', label: 'Statistiques', phase: 11,
    description: 'Configurations, devis, conversions, modèles, couleurs et matières les plus choisis, acomptes.' },
  { path: 'reglages', label: 'Réglages', description: 'WhatsApp, acompte par défaut, paiement manuel, mentions' },
];
