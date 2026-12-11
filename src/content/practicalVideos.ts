export interface PracticalVideo {
  slug: string
  title: string
  youtubeId: string
  start: number
  publisher: string
  equipment: string
  lesson: string
  prompt: string
  keywords: string
  diagram?: 'barrel' | 'strip' | 'seat'
  checklist: string[]
  guide: string
  guideLabel: string
}

const powerpoleGuide =
  'https://www.andersonpower.com/content/dam/app/ecommerce/product-pdfs/PP15_45_crimp_specs.pdf'

const wiringGuide = 'https://docs.wpilib.org/en/stable/docs/zero-to-robot/step-1/basic-robot-wiring.html'

export const practicalVideos: PracticalVideo[] = [
  {
    slug: 'inspect-powerpole',
    diagram: 'barrel',
    title: 'Inspect a Powerpole crimp',
    youtubeId: 'Uin91iwJYc8',
    start: 185,
    publisher: 'Brogan M. Pratt',
    equipment: 'Anderson Powerpole PP15–45 contact',
    lesson: 'harness-inspection',
    prompt: 'Pause on the finished contact. Where does the insulation end relative to the crimp barrel?',
    keywords:
      'good bad crimp reject damaged strands inspect inspection connector termination how do i know if my crimp is good',
    checklist: [
      'Identify the contact and wire size before comparing it with the drawing.',
      'Inspect where the strands enter the barrel and check for strands outside it.',
      'Compare the crimp with the specification for that contact. Appearance alone cannot establish pull strength.',
    ],
    guide: powerpoleGuide,
    guideLabel: 'Anderson Power crimp specifications',
  },
  {
    slug: 'strip-wire',
    diagram: 'strip',
    title: 'Strip insulation with a self-adjusting stripper',
    youtubeId: 'GJQio2EqkOs',
    publisher: 'Klein Tools',
    start: 0,
    equipment: 'Klein Tools automatic wire stripper',
    lesson: 'harness-inspection',
    prompt:
      'Watch the jaws grip the jacket. Inspect the newly exposed strands before fitting a contact.',
    keywords: 'strip stripping stranded wire insulation nick cut strands preparation',
    checklist: [
      'Practice on a disconnected scrap lead.',
      'Use the strip length specified for the intended terminal.',
      'Look for cut or nicked strands where the jacket ends. Remake a damaged end.',
    ],
    guide: 'https://www.kleintools.com/videos/how-use-automatic-wire-stripper',
    guideLabel: 'Klein Tools demonstration',
  },
  {
    slug: 'crimp-powerpole',
    diagram: 'barrel',
    title: 'Crimp a Powerpole contact',
    youtubeId: 'Uin91iwJYc8',
    start: 138,
    publisher: 'Brogan M. Pratt',
    equipment: 'Anderson Powerpole PP15–45 contact and hand crimper',
    lesson: 'crimp-tooling-record',
    prompt: 'Watch how the contact sits in the die before the handles close.',
    keywords: 'crimp crimping connector terminal barrel ratchet tool power pole',
    checklist: [
      'Match the loose contact, wire size, and tool to the manufacturer’s specification.',
      'Check how the barrel is positioned in the die.',
      'Inspect the completed sample before inserting it into the housing.',
    ],
    guide: powerpoleGuide,
    guideLabel: 'Anderson Power crimp specifications',
  },
  {
    slug: 'seat-terminal',
    diagram: 'seat',
    title: 'Seat and extract a connector terminal',
    youtubeId: '89rmvUGow-U',
    publisher: 'Molex',
    start: 0,
    equipment: 'Molex terminal, housing and extraction tool',
    lesson: 'harness-view-orientation',
    prompt: 'Locate the retention feature. Watch how the tool releases it before the contact moves.',
    keywords:
      'pin backs out pin pulls out loose terminal depin depinning contact retention connector insert remove removal seating locking tab',
    checklist: [
      'Identify the housing family and the extraction tool specified for that terminal.',
      'Compare contact orientation and seated depth with the housing drawing.',
      'On a disconnected sample, verify retention using the procedure for that part.',
    ],
    guide: 'https://www.molex.com/en-us/products/application-tooling',
    guideLabel: 'Molex application tooling',
  },
  {
    slug: 'pdp-spring-terminal',
    title: 'Wire a spring-clamp terminal on the original PDP',
    youtubeId: 't-zb7j4ikHM',
    start: 0,
    publisher: 'CTR Electronics',
    equipment: 'CTRE PDP and a small flat-blade screwdriver',
    lesson: 'protected-branches',
    prompt: 'Watch which opening accepts the tool and which accepts the conductor.',
    keywords: 'wago spring cage clamp distribution panel branch wire insertion release',
    checklist: [
      'Disconnect the battery before working on a branch.',
      'Identify the channel, wire gauge and strip length for that terminal.',
      'Release the clamp and check that the conductor is secure and no strands stick out.',
    ],
    guide: wiringGuide + '#motor-controller-power',
    guideLabel: 'WPILib PDP wiring guide',
  },
  {
    slug: 'weidmuller-terminal',
    title: 'Insert and release a wire in an LSF terminal',
    youtubeId: 'SfkmyN9mYLA',
    start: 39,
    publisher: 'Weidmüller',
    equipment: 'Weidmüller LSF spring terminal',
    lesson: 'can-wiring',
    prompt: 'Follow the tool and conductor separately as the spring opens and closes.',
    keywords: 'weidmuller spring clamp ferrule can high low push button connector',
    checklist: [
      'Work on a disconnected sample and identify its part number.',
      'Find the actuator and the conductor opening.',
      'Inspect the jacket edge and verify retention after releasing the actuator.',
    ],
    guide: wiringGuide + '#weidmuller-connectors',
    guideLabel: 'WPILib connector instructions',
  },
  {
    slug: 'wire-end-ferrule',
    title: 'Crimp a wire-end ferrule',
    youtubeId: 'NoYUo99Wjgw',
    start: 0,
    publisher: 'KNIPEX Tools',
    equipment: 'Twistor 16 and a wire-end ferrule',
    lesson: 'crimp-tooling-record',
    prompt: 'Watch how the loose strands enter the sleeve before the die closes.',
    keywords: 'ferrules bootlace sleeve stranded wire tool die square crimp',
    checklist: [
      'Check that the receiving terminal accepts ferrules.',
      'Match sleeve size and strip length to the conductor and terminal.',
      'Inspect the sleeve for exposed strands and verify that the finished shape fits the terminal.',
    ],
    guide:
      'https://web-assets.knipex.com/sites/default/files/documents/10673397/product-finder-crimping-wire-ferrules.pdf',
    guideLabel: 'KNIPEX ferrule tooling guide',
  },
  {
    slug: 'meter-continuity',
    title: 'Check continuity through a disconnected lead',
    youtubeId: 'pTYDYQ87zHw',
    start: 100,
    publisher: 'Fluke Corporation',
    equipment: 'Digital multimeter and an isolated lead',
    lesson: 'safe-measurement',
    prompt: 'Watch the response with the probes touching, then compare it with the probes apart.',
    keywords: 'multimeter beep continuity open circuit broken wire harness probe',
    checklist: [
      'Disconnect the lead from all power sources before using continuity mode.',
      'Touch the probes together to check the meter and leads.',
      'Probe the two ends of the same conductor and compare with the open-probe reading.',
    ],
    guide: 'https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-test-for-continuity',
    guideLabel: 'Fluke continuity guide',
  },
  {
    slug: 'meter-dc-voltage',
    title: 'Measure DC voltage across two terminals',
    youtubeId: 'pTYDYQ87zHw',
    start: 133,
    publisher: 'Fluke Corporation',
    equipment: 'Digital multimeter and a low-voltage DC source',
    lesson: 'loaded-voltage',
    prompt: 'Identify the reference probe and the two points across which voltage is measured.',
    keywords: 'multimeter volts voltage polarity battery sag DMM probes DC',
    checklist: [
      'Put the black lead in COM and the red lead in the voltage jack.',
      'Select DC volts and measure across the two points.',
      'Record polarity, probe locations and the load condition alongside the reading.',
    ],
    guide:
      'https://www.fluke.com/en-us/learn/blog/digital-multimeters/how-to-measure-dc-voltage-with-a-digital-multimeter',
    guideLabel: 'Fluke DC voltage guide',
  },
  {
    slug: 'terminate-ethernet',
    title: 'Terminate a pass-through Ethernet plug',
    youtubeId: '9HDR6T_w4SU',
    start: 0,
    publisher: 'Klein Tools',
    equipment: 'Pass-Thru modular crimper and matching RJ45 plug',
    lesson: 'robot-network',
    prompt:
      'Watch the conductor order at the plug face before the tool seats the contacts and trims the ends.',
    keywords: 'ethernet networking RJ45 cat5e cat6 patch cable crimp twisted pairs wire map',
    checklist: [
      'Choose a compatible cable, plug and crimper.',
      'Verify the wire order against the intended termination pattern before crimping.',
      'Check the cut face and verify the completed cable with a wire-map tester.',
    ],
    guide: 'https://www.kleintools.com/videos/pass-thru-modular-crimper-vdv226-110',
    guideLabel: 'Klein Tools Pass-Thru demonstration',
  },
  {
    slug: 'spark-firmware',
    title: 'Identify a SPARK MAX and check its firmware',
    youtubeId: 'jJ_ZQbAgPC4',
    start: 0,
    publisher: 'REV Robotics',
    equipment: 'SPARK MAX and the original REV Hardware Client (2021)',
    lesson: 'verify-software-stack',
    prompt:
      'Follow the selected device from discovery to its firmware page. REVLib 2026 and newer use Hardware Client 2.',
    keywords: 'REV spark max USB firmware version update commissioning revlib compatibility',
    checklist: [
      'Record the device identity and installed version.',
      'Use the REV client and firmware supported by your robot software.',
      'After an update, rediscover the same device and read back its version.',
    ],
    guide: 'https://docs.revrobotics.com/rev-hardware-client/ion/spark-max/update',
    guideLabel: 'REV update instructions and client compatibility',
  },
]

export function watchUrl(video: PracticalVideo) {
  return `https://www.youtube.com/watch?v=${video.youtubeId}&t=${video.start}s`
}
