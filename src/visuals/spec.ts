export type BuoyKind =
  | 'port'
  | 'starboard'
  | 'port-bif'
  | 'starboard-bif'
  | 'fairway'
  | 'isolated'
  | 'N'
  | 'E'
  | 'S'
  | 'W'
  | 'cautionary'
  | 'anchorage'
  | 'swimming'
  | 'mooring'
  | 'hazard'
  | 'keepout'
  | 'control'
  | 'information'

export type LightVessel = 'sail' | 'power' | 'anchor' | 'small'

export type ChartSym =
  | 'sounding'
  | 'decimetres'
  | 'drying'
  | 'outofpos'
  | 'bottom'
  | 'dangerline'
  | 'rock'
  | 'awash'
  | 'covers'
  | 'kelp'
  | 'cable'
  | 'flood'
  | 'ebb'
  | 'wreck'
  | 'dangerwreck'
  | 'light'

export interface RowBoat {
  x: number
  y: number
  heading: number
  type: 'sail' | 'power'
  label: string
}
export interface RowScenario {
  boats: RowBoat[]
}

export type VisualSpec =
  | { type: 'buoy'; buoy: BuoyKind; num?: number }
  | { type: 'lights'; vessel: LightVessel; aspect: number }
  | { type: 'pos'; heading: number; labels?: boolean }
  | { type: 'row'; scenario: RowScenario }
  | { type: 'symbol'; sym: ChartSym }
  | { type: 'flag'; flag: 'diver' | 'alpha' }
  | { type: 'docklines'; highlight: string }
  | { type: 'tidegraph'; mark?: string }
  | { type: 'currentgraph' }
