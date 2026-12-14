// Cardio: esteira, bike, escada (aparelhos próprios em props.js) e corrida no lugar (cardio genérico).
export default {
  templates: {
    treadmill: { footZ: 8.5, kneeZ: 9, toeOut: 4, handZ: 17, elbowZ: 20.5, hand: 'fist', palm: 'in', mirrorLegs: false, mirrorArms: false, cam: { yaw: 34, pitch: 8 } },
    bike: { footZ: 10.5, kneeZ: 11.5, toeOut: 2, handZ: 15, elbowZ: 20, hand: 'grip', palm: 'down', mirrorLegs: false, cam: { yaw: 34, pitch: 9 } },
    stairs: { footZ: 9, kneeZ: 10, toeOut: 4, handZ: 21, elbowZ: 23, hand: 'grip', palm: 'down', mirrorLegs: false, cam: { yaw: 34, pitch: 8 } },
    jog: { footZ: 8.5, kneeZ: 9, toeOut: 4, handZ: 17, elbowZ: 20.5, hand: 'fist', palm: 'in', mirrorLegs: false, mirrorArms: false, cam: { yaw: 34, pitch: 8 } },
  },
  byId: {},
};
