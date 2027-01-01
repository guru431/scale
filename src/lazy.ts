import { lazy } from 'react'

export const Gallery = lazy(() => import('./Gallery').then(m=>({default:m.Gallery})))
export const Parallel = lazy(() => import('./Parallel').then(m=>({default:m.Parallel})))
export const MicroZoom = lazy(() => import('./MicroZoom').then(m=>({default:m.MicroZoom})))
export const Tectonics = lazy(() => import('./Tectonics').then(m=>({default:m.Tectonics})))
export const PoleHistory = lazy(() => import('./PoleTrack').then(m=>({default:m.PoleHistory})))
export const PoleTrack = lazy(() => import('./PoleTrack').then(m=>({default:m.PoleTrack})))
export const Depth = lazy(() => import('./Depth').then(m=>({default:m.Depth})))
export const LifeTree = lazy(() => import('./Trees').then(m=>({default:m.LifeTree})))
export const TechTree = lazy(() => import('./Trees').then(m=>({default:m.TechTree})))
export const StarLab = lazy(() => import('./space/StarLab').then(m=>({default:m.StarLab})))
export const Cosmos = lazy(() => import('./space/Cosmos').then(m=>({default:m.Cosmos})))
export const PeriodicTable = lazy(() => import('./MicroTables').then(m=>({default:m.PeriodicTable})))
export const ParticleTable = lazy(() => import('./MicroTables').then(m=>({default:m.ParticleTable})))

export const preloadStudy = {
  starRuler: ()=>import('./space/StarLab'), lightSphere: ()=>import('./space/StarLab'),
  parallel: ()=>import('./Parallel'), microZoom: ()=>import('./MicroZoom'),
  gallery: ()=>import('./Gallery'), cosmos: ()=>import('./space/Cosmos'), tables: ()=>import('./MicroTables'),
}

export const Hub=lazy(()=>import('./Study').then(m=>({default:m.Hub})))
export const Quiz=lazy(()=>import('./Study').then(m=>({default:m.Quiz})))
export const Bridge=lazy(()=>import('./Study').then(m=>({default:m.Bridge})))
