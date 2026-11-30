import { lazy, Suspense, type ComponentType } from 'react'

/**
 * The four interactive explainers (#44) load on demand, each in its own chunk, so the lesson content stays
 * small. The placeholder keeps roughly the widget's height so the page doesn't jump when it arrives.
 */
function deferred(load: () => Promise<{ default: ComponentType }>, minHeight: number, label: string) {
  const Lazy = lazy(load)
  return function Deferred() {
    return (
      <Suspense fallback={<div className="widget widget-loading" style={{ minHeight }} role="status" aria-label={`Loading ${label}`} />}>
        <Lazy />
      </Suspense>
    )
  }
}

export const ChartMeasure = deferred(() => import('./ChartMeasure'), 560, 'the chart measuring tool')
export const UnderPower = deferred(() => import('./UnderPower'), 620, 'the under-power sandbox')
export const AnchorSequence = deferred(() => import('./AnchorSequence'), 520, 'the anchoring sequence')
export const TelltaleTrim = deferred(() => import('./TelltaleTrim'), 480, 'the telltale trim tool')
/* pre-departure walkthrough (#227) */
export const BriefingWalkthrough = deferred(() => import('./Briefing'), 760, 'the pre-departure walkthrough')

/* sail close-ups (#123) */
export const SailPlanExplorer = deferred(() => import('./SailExplorer').then(m => ({ default: m.SailPlanExplorer })), 640, 'the headsail sizes diagram')
export const FurlerExplorer = deferred(() => import('./SailExplorer').then(m => ({ default: m.FurlerExplorer })), 640, 'the roller furler diagram')
export const SheetLeadExplorer = deferred(() => import('./SailExplorer').then(m => ({ default: m.SheetLeadExplorer })), 480, 'the jib sheet lead diagram')
export const SailPartsExplorer = deferred(() => import('./SailExplorer').then(m => ({ default: m.SailPartsExplorer })), 700, 'the parts of sails diagram')
export const ReefExplorer = deferred(() => import('./SailExplorer').then(m => ({ default: m.ReefExplorer })), 600, 'the jiffy reef diagram')

/* sail-area explainers (#124) */
export const FurlExplainer = deferred(() => import('./FurlReef').then(m => ({ default: m.FurlExplainer })), 760, 'the roller-furling explainer')
export const JiffyReef = deferred(() => import('./FurlReef').then(m => ({ default: m.JiffyReef })), 820, 'the jiffy reef step-through')
export const HeadsailWind = deferred(() => import('./FurlReef').then(m => ({ default: m.HeadsailWind })), 760, 'the headsail and wind explainer')

/* cloud atlas and cumulus life cycle (#212) */
export const CloudExplorer = deferred(() => import('./CloudAtlas').then(m => ({ default: m.CloudExplorer })), 900, 'the cloud atlas')
export const CumulusLifeCycle = deferred(() => import('./CloudAtlas').then(m => ({ default: m.CumulusLifeCycle })), 640, 'the cumulus life cycle')
/* thunderstorm / squall-line approach (#214) */
export const SquallApproach = deferred(() => import('./Squall'), 900, 'the thunderstorm approach explainer')
/* fog formation (#215) */
export const FogFormation = deferred(() => import('./Fog'), 820, 'the fog formation explainer')
/* skipper-or-crew duty sorter (#226) */
export const DutySorter = deferred(() => import('./DutySorter'), 520, 'the skipper-or-crew sorter')
/* grab-bag packer (#425); keeps dnd-kit out of the gear lessons' chunk */
export const GrabBagPacker = deferred(() => import('./GrabBagPacker'), 560, 'the grab-bag packer')
/* knot step-through and timer (#237) */
export const KnotPractice = deferred(() => import('./KnotTying'), 1100, 'the knot step-through')
/* pick the anchorage (#241) */
export const AnchoragePicker = deferred(() => import('./AnchoragePicker'), 900, 'the anchorage picker')
