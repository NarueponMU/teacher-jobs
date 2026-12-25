/** Every render: size, number of samples, exposure, what is built and where the camera stands. `marks` are points of
 *  the model whose place in the picture the page needs. `sample` is the website's sample data. */
const school = { w: 3600, h: 2160 };
/** A closer look at the empty room: a crop of a larger picture from the same camera. */
export const CLOSE = { of: [5313, 3188], crop: [2790, 980, 1950, 1330] };
export const LAST = { of: [school.w, school.h], crop: [1900, 600, 1500, 1200] };
/** The part of it that phones get: the room without its faint light on the court. */
export const LAST_PHONE = [.04, .2, .54, .36];
const crop = ({ of, crop }) => ({ w: crop[2], h: crop[3], cam: { crop: [...of, ...crop] } });

const room = { w: 2300, h: 1678, cam: { target: [0, 1.35, -1.3], pitch: .33, yaw: -.32, dist: 30, fov: 15.5 } };
export const ROOM_MARKS = { board: [-.5, 1.78, -4.6], desks: [0, .75, -1.6], chair: [1, 1.1, -3.2], pinboard: [2.6, 1.9, -1.9] };
const gate = { w: 2400, h: 1240, exposure: 2.5, samples: 70, cam: { target: [0, 3.3, 0], pitch: .13, yaw: -.2, dist: 60, fov: 12 } };
const gatePhone = { ...gate, w: 1250, h: 994, cam: { target: [0, 4.1, 0], pitch: .07, yaw: -.16, dist: 60, fov: 9.4 } };
export const TRAY = [1.28, .95, -3.5];
const layers = { w: 1500, h: 1660, samples: 80, exposure: 3, cam: { target: [0, 5.75, 0], pitch: .24, yaw: -.5, dist: 50, fov: 15.9 } };
const plane = turn => ({ w: 600, h: 480, samples: 90, exposure: 3.2, scene: { pass: 'dusk', view: 'plane', turn }, cam: { target: [0, 0, 0], pitch: .12, yaw: 0, dist: 14, fov: 13 } });

export const shots = sample => ({
  dusk: { ...school, samples: 110, exposure: 1.7, scene: { pass: 'dusk' } },
  light: { ...school, samples: 150, exposure: 1.05, scene: { pass: 'light', lit: 'rest' } },
  closedusk: { ...crop(CLOSE), samples: 110, exposure: 1.7, scene: { pass: 'dusk' } },
  closelight: { ...crop(CLOSE), samples: 140, exposure: 1.05, scene: { pass: 'light', lit: 'rest' } },
  last: { ...crop(LAST), samples: 120, exposure: 1.05, scene: { pass: 'light', lit: 'last', teacher: true } },

  room: { ...room, samples: 80, exposure: 2.1, scene: { pass: 'dusk', view: 'room' } },
  roomteacher: { ...room, samples: 70, exposure: 2.1, scene: { pass: 'dusk', view: 'room', teacher: true } },
  roomlight: { ...room, samples: 80, exposure: 1.05, scene: { pass: 'light', view: 'room', teacher: true } },

  ...Object.fromEntries(['gate', 'leaf', 'seal'].flatMap(view => [
    [view, { ...gate, scene: { pass: 'dusk', view, sample } }],
    [`${view}-phone`, { ...gatePhone, scene: { pass: 'dusk', view, sample } }],
  ])),

  inside: { w: 2940, h: 1520, samples: 100, exposure: 1.75, scene: { pass: 'dusk', view: 'inside' }, cam: { at: [1.85, 2.35, -6.5], target: [1.15, 1.12, 0], fov: 44 } },
  'inside-phone': { w: 1170, h: 1680, samples: 90, exposure: 1.75, scene: { pass: 'dusk', view: 'inside' }, cam: { at: [1.1, 2.4, -6.7], target: [.75, 1.2, 0], fov: 50 } },
  'plane-1': plane([.3, .6, .2]), 'plane-2': plane([.25, -.55, -.22]), 'plane-3': plane([.35, .15, .08]),

  layers: { ...layers, scene: { pass: 'dusk', view: 'layers', sample } },
  sheet: { ...layers, scene: { pass: 'dusk', view: 'layers', sample, only: 'sheet' } },
  ...Object.fromEntries(sample.weights.map((_, i) => [`layer-${i + 1}`, { ...layers, scene: { pass: 'dusk', view: 'layers', sample, only: i } }])),

  dawn: { w: 3000, h: 1800, samples: 80, exposure: 1.3, scene: { pass: 'dawn', lit: 'all', teacher: true } },
});
