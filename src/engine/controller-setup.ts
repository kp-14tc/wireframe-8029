export const setupSources = {
  versions: 'https://github.com/wpilibsuite/SystemcoreTesting#software-compatibility',
  alpha8: 'https://docs.wpilib.org/en/latest/docs/zero-to-robot/step-2/wpilib-setup.html',
  station:
    'https://docs.wpilib.org/en/latest/docs/software/firstdriverstation/first-driver-station-introduction.html',
  network:
    'https://docs.wpilib.org/en/latest/docs/networking/networking-introduction/systemcore-network-troubleshooting.html',
  addressing:
    'https://docs.wpilib.org/en/latest/docs/networking/networking-introduction/ip-configurations.html',
  imaging:
    'https://docs.wpilib.org/en/latest/docs/getting-started/getting-started-frc-control-system/imaging-your-systemcore.html',
  images: 'https://github.com/LimelightVision/systemcore-os-public/releases',
  recovery:
    'https://github.com/wpilibsuite/SystemcoreTesting#flashing-os-updates-with-flash-mode-backupbefore-image-12',
  production: 'https://www.firstinspires.org/community-blog/2026-systemcore-pricing-and-availability',
} as const

export const setupTeam = 8029
export type SetupPath = 'usb' | 'direct' | 'radio'
export type SetupRevision = 'alpha' | 'beta'
export type SetupExercise = 'guided' | 'independent'
export type LibraryVersion = 'earlier' | 'alpha8'
export type SetupAddress = 'ip' | 'hostname'

export interface ControllerSetupState {
  revision: SetupRevision
  power: boolean
  usb: boolean
  ethernet: 'disconnected' | 'direct' | 'radio'
  radioPower: boolean
  joinRadio: boolean
  mdns: boolean
  stationOS: 'windows' | 'mac-linux'
  controllerTeam: number | null
  radioTeam: number | null
  stationTeam: number | null
  image: 9 | 11 | 14 | 17
  wpilib: 5 | 8
  stationRelease: 6 | 7 | 8
  phoenix: LibraryVersion
  rev: LibraryVersion
  codeRunning: boolean
}

export type SetupObservation = {
  path: SetupPath
  addressKind: SetupAddress
  address: string | null
  reachable: boolean
  radioReachable: boolean
  stationConnected: boolean
  ready: boolean
  reason: string
}

export function setupFixture(exercise: SetupExercise): ControllerSetupState {
  return {
    revision: 'beta',
    power: true,
    usb: false,
    ethernet: 'disconnected',
    radioPower: true,
    joinRadio: true,
    mdns: true,
    stationOS: 'mac-linux',
    controllerTeam: null,
    radioTeam: setupTeam,
    stationTeam: exercise === 'guided' ? setupTeam : 8290,
    image: 11,
    wpilib: exercise === 'guided' ? 5 : 8,
    stationRelease: 6,
    phoenix: 'earlier',
    rev: 'earlier',
    codeRunning: false,
  }
}

export function validTeam(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value >= 1 && value <= 25599
}

export function robotIP(team: number): string {
  return `10.${Math.floor(team / 100)}.${team % 100}.2`
}

export const alpha8Checks = (setup: ControllerSetupState) => ({
  image: setup.image >= 14,
  wpilib: setup.wpilib === 8,
  station: setup.stationRelease >= 7,
  phoenix: setup.phoenix === 'alpha8',
  rev: setup.rev === 'alpha8',
})

export function wirelessStationReady(setup: ControllerSetupState): boolean {
  return wirelessStationConnected(setup) && Object.values(alpha8Checks(setup)).every(Boolean)
}

function wirelessStationConnected(setup: ControllerSetupState): boolean {
  return (
    setup.power &&
    setup.radioPower &&
    setup.joinRadio &&
    setup.ethernet === 'radio' &&
    setup.mdns &&
    validTeam(setup.controllerTeam) &&
    setup.controllerTeam === setup.radioTeam &&
    setup.controllerTeam === setup.stationTeam &&
    setup.image >= 14 &&
    setup.stationRelease >= 7
  )
}

export function observeSetup(
  setup: ControllerSetupState,
  path: SetupPath,
  addressKind: SetupAddress,
): SetupObservation {
  const radioReachable = setup.radioPower && setup.joinRadio && validTeam(setup.radioTeam)
  const byIP =
    path === 'usb'
      ? setup.stationOS === 'windows'
        ? '172.26.0.1'
        : '172.27.0.1'
      : path === 'direct'
        ? '169.254.2.29'
        : validTeam(setup.radioTeam)
          ? robotIP(setup.radioTeam)
          : null
  const address = addressKind === 'hostname' ? 'robot.local' : byIP
  const failed = (reason: string): SetupObservation => ({
    path,
    addressKind,
    address,
    reachable: false,
    radioReachable,
    stationConnected: false,
    ready: false,
    reason,
  })
  if (!setup.power) return failed('Systemcore has no robot power.')
  if (path === 'usb' && !setup.usb) return failed('The USB data path is disconnected.')
  if (path === 'direct' && setup.ethernet !== 'direct')
    return failed('The laptop and Systemcore do not have a direct Ethernet link.')
  if (path === 'radio') {
    if (!radioReachable) return failed('The simulated station has no link to the configured radio.')
    if (setup.ethernet !== 'radio')
      return failed('The radio is reachable. The Systemcore–radio Ethernet link is missing.')
  }
  if (addressKind === 'hostname' && !setup.mdns)
    return failed('Hostname resolution failed. An IP address test can exercise the same physical path.')
  return {
    path,
    addressKind,
    address,
    reachable: true,
    radioReachable,
    stationConnected: path === 'radio' && wirelessStationConnected(setup),
    ready: path === 'radio' && wirelessStationReady(setup),
    reason: 'The selected path can reach the Systemcore dashboard.',
  }
}

export function configureController(
  setup: ControllerSetupState,
  observation: SetupObservation,
  team: number,
) {
  return observeSetup(setup, observation.path, observation.addressKind).reachable && validTeam(team)
    ? { ...setup, controllerTeam: team, codeRunning: false }
    : setup
}

export function modelImageUpdate(
  setup: ControllerSetupState,
  observation: SetupObservation,
  fileRevision: SetupRevision,
) {
  if (!observeSetup(setup, observation.path, observation.addressKind).reachable) {
    return { setup, message: 'Establish a dashboard connection before applying an update.' }
  }
  if (setup.image < 11)
    return { setup, message: 'This revision of the web updater requires image 11 or later.' }
  if (fileRevision !== setup.revision)
    return { setup, message: 'The selected image targets a different hardware revision.' }
  return {
    setup: { ...setup, image: 17 as const, codeRunning: false },
    message: 'The virtual controller restarted with the matching image 17.',
  }
}

export function gradeSetup(setup: ControllerSetupState, observations: SetupObservation[]) {
  const checks = [
    {
      label: 'Capture successful dashboard access over USB by IP.',
      passed: observations.some(
        (item) => item.path === 'usb' && item.addressKind === 'ip' && item.reachable,
      ),
    },
    {
      label: 'Set the controller, VH-109 and Driver Station to Team 8029.',
      passed: [setup.controllerTeam, setup.radioTeam, setup.stationTeam].every(
        (team) => team === setupTeam,
      ),
    },
    {
      label: 'Match the image, Driver Station and both vendor libraries to the WPILib Alpha 8 exercise.',
      passed: Object.values(alpha8Checks(setup)).every(Boolean),
    },
    {
      label:
        'Capture a successful station check through the radio and run the virtual test program while disabled.',
      passed:
        wirelessStationReady(setup) &&
        setup.codeRunning &&
        observations.some((item) => item.path === 'radio' && item.ready),
    },
  ]
  return { checks, passed: checks.every((check) => check.passed) }
}
