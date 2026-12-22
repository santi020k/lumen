// Seed data provided by the host. Treat it as read-only input; copy it into state to edit.
// NOW is the console's current time. Use it instead of the system clock for relative times
// ("12 minutes ago", "in 3 hours") and for "the next 24 hours", so every run shows the same values.
export const NOW = '2026-12-18T12:00:00.000Z'

const at = (minutesFromNow: number): string => new Date(Date.parse(NOW) + minutesFromNow * 60_000).toISOString()

export type OrbitType = 'LEO' | 'MEO' | 'GEO'
export type SatelliteStatus = 'nominal' | 'degraded' | 'safe-mode' | 'offline'
export type AlertSeverity = 'critical' | 'warning' | 'info'
export type CommandType = 'reboot' | 'deploy-panel' | 'downlink' | 'safe-mode'

export interface GroundStation {
  id: string
  name: string
  location: string
}

export interface Satellite {
  id: string
  name: string
  orbit: OrbitType
  status: SatelliteStatus
  /** Battery charge, 0–100 percent. */
  battery: number
  /** Link quality of the last contact, 0–100 percent. */
  linkQuality: number
  /** ISO time of the last contact. */
  lastContact: string
  /** Ground station of the last contact. */
  stationId: string
  altitudeKm: number
  launchDate: string
}

export interface Pass {
  id: string
  satelliteId: string
  stationId: string
  /** ISO start time. */
  start: string
  durationMinutes: number
  /** Highest elevation above the horizon during the pass, in degrees. */
  maxElevation: number
}

export interface Operator {
  id: string
  name: string
  role: string
  initials: string
}

export interface Alert {
  id: string
  severity: AlertSeverity
  satelliteId: string
  message: string
  /** ISO time the alert was raised. */
  at: string
  /** Operator assigned to the alert. */
  operatorId: string
  acknowledged: boolean
}

export const commandTypes: { id: CommandType; label: string }[] = [
  { id: 'reboot', label: 'Reboot' },
  { id: 'deploy-panel', label: 'Deploy panel' },
  { id: 'downlink', label: 'Downlink' },
  { id: 'safe-mode', label: 'Safe mode' }
]

export const groundStations: GroundStation[] = [
  { id: 'gs-svalbard', name: 'Svalbard', location: 'Longyearbyen, Norway' },
  { id: 'gs-fairbanks', name: 'Fairbanks', location: 'Alaska, United States' },
  { id: 'gs-hartebeesthoek', name: 'Hartebeesthoek', location: 'Gauteng, South Africa' },
  { id: 'gs-mcmurdo', name: 'McMurdo', location: 'Ross Island, Antarctica' }
]

export const satellites: Satellite[] = [
  { id: 'sat-kestrel', name: 'Kestrel-1', orbit: 'LEO', status: 'nominal', battery: 92, linkQuality: 97, lastContact: at(-4), stationId: 'gs-svalbard', altitudeKm: 525, launchDate: '2024-03-14' },
  { id: 'sat-lyra', name: 'Lyra', orbit: 'LEO', status: 'degraded', battery: 61, linkQuality: 58, lastContact: at(-38), stationId: 'gs-hartebeesthoek', altitudeKm: 560, launchDate: '2023-09-02' },
  { id: 'sat-meridian', name: 'Meridian', orbit: 'MEO', status: 'nominal', battery: 84, linkQuality: 88, lastContact: at(-12), stationId: 'gs-fairbanks', altitudeKm: 8_062, launchDate: '2022-11-21' },
  { id: 'sat-nimbus', name: 'Nimbus-4', orbit: 'LEO', status: 'safe-mode', battery: 23, linkQuality: 41, lastContact: at(-95), stationId: 'gs-mcmurdo', altitudeKm: 498, launchDate: '2021-06-30' },
  { id: 'sat-osprey', name: 'Osprey', orbit: 'GEO', status: 'nominal', battery: 77, linkQuality: 93, lastContact: at(-2), stationId: 'gs-hartebeesthoek', altitudeKm: 35_786, launchDate: '2020-02-17' },
  { id: 'sat-pallas', name: 'Pallas', orbit: 'MEO', status: 'offline', battery: 8, linkQuality: 0, lastContact: at(-1_570), stationId: 'gs-svalbard', altitudeKm: 10_350, launchDate: '2019-08-05' },
  { id: 'sat-quill', name: 'Quill', orbit: 'LEO', status: 'safe-mode', battery: 34, linkQuality: 52, lastContact: at(-182), stationId: 'gs-fairbanks', altitudeKm: 540, launchDate: '2025-01-28' },
  { id: 'sat-rigel', name: 'Rigel-2', orbit: 'GEO', status: 'degraded', battery: 55, linkQuality: 71, lastContact: at(-21), stationId: 'gs-mcmurdo', altitudeKm: 35_786, launchDate: '2022-04-09' }
]

// Upcoming passes, not sorted by start time. Geostationary satellites stay in view and have no passes.
export const passes: Pass[] = [
  { id: 'pass-1', satelliteId: 'sat-kestrel', stationId: 'gs-svalbard', start: at(25), durationMinutes: 11, maxElevation: 64 },
  { id: 'pass-3', satelliteId: 'sat-meridian', stationId: 'gs-fairbanks', start: at(190), durationMinutes: 42, maxElevation: 71 },
  { id: 'pass-2', satelliteId: 'sat-lyra', stationId: 'gs-hartebeesthoek', start: at(70), durationMinutes: 9, maxElevation: 38 },
  { id: 'pass-4', satelliteId: 'sat-nimbus', stationId: 'gs-mcmurdo', start: at(305), durationMinutes: 8, maxElevation: 22 },
  { id: 'pass-5', satelliteId: 'sat-quill', stationId: 'gs-fairbanks', start: at(600), durationMinutes: 10, maxElevation: 47 },
  { id: 'pass-7', satelliteId: 'sat-lyra', stationId: 'gs-svalbard', start: at(1_620), durationMinutes: 10, maxElevation: 49 },
  { id: 'pass-6', satelliteId: 'sat-kestrel', stationId: 'gs-mcmurdo', start: at(1_500), durationMinutes: 12, maxElevation: 55 },
  { id: 'pass-8', satelliteId: 'sat-meridian', stationId: 'gs-hartebeesthoek', start: at(2_280), durationMinutes: 40, maxElevation: 66 }
]

export const operators: Operator[] = [
  { id: 'op-amara', name: 'Amara Okoye', role: 'Flight director', initials: 'AO' },
  { id: 'op-diego', name: 'Diego Salas', role: 'Flight dynamics', initials: 'DS' },
  { id: 'op-mei', name: 'Mei Tanaka', role: 'Ground systems', initials: 'MT' },
  { id: 'op-jonas', name: 'Jonas Berg', role: 'Payload operations', initials: 'JB' }
]

export const alerts: Alert[] = [
  { id: 'alert-1', severity: 'critical', satelliteId: 'sat-pallas', message: 'No contact for more than 26 hours', at: at(-30), operatorId: 'op-mei', acknowledged: false },
  { id: 'alert-2', severity: 'warning', satelliteId: 'sat-lyra', message: 'Link quality dropped below 60%', at: at(-41), operatorId: 'op-jonas', acknowledged: false },
  { id: 'alert-3', severity: 'critical', satelliteId: 'sat-nimbus', message: 'Entered safe mode after a reaction wheel fault', at: at(-96), operatorId: 'op-diego', acknowledged: false },
  { id: 'alert-4', severity: 'warning', satelliteId: 'sat-quill', message: 'Entered safe mode: battery below 35% in eclipse', at: at(-183), operatorId: 'op-amara', acknowledged: false },
  { id: 'alert-5', severity: 'warning', satelliteId: 'sat-rigel', message: 'Downlink retries above threshold', at: at(-22), operatorId: 'op-diego', acknowledged: true },
  { id: 'alert-6', severity: 'info', satelliteId: 'sat-rigel', message: 'Station-keeping burn completed', at: at(-300), operatorId: 'op-amara', acknowledged: true }
]
