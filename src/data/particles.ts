// The chart groups the two W charges and all eight gluon colour states.
// https://home.cern/science/physics/standard-model/
type Particle = [symbol: string, charge: string, ru: string, en: string]
export const families: {name: 'quarkGroup' | 'leptons' | 'bosons'; color: string; particles: Particle[]}[] = [
  { name: 'quarkGroup', color: '#b99bff', particles: [
    ['u', '+⅔', 'Верхний кварк', 'Up quark'], ['c', '+⅔', 'Очарованный кварк', 'Charm quark'], ['t', '+⅔', 'Истинный кварк', 'Top quark'],
    ['d', '−⅓', 'Нижний кварк', 'Down quark'], ['s', '−⅓', 'Странный кварк', 'Strange quark'], ['b', '−⅓', 'Прелестный кварк', 'Bottom quark'],
  ] },
  { name: 'leptons', color: '#65e6cf', particles: [
    ['e', '−1', 'Электрон', 'Electron'], ['μ', '−1', 'Мюон', 'Muon'], ['τ', '−1', 'Тау-лептон', 'Tau'],
    ['νₑ', '0', 'Электронное нейтрино', 'Electron neutrino'], ['νμ', '0', 'Мюонное нейтрино', 'Muon neutrino'], ['ντ', '0', 'Тау-нейтрино', 'Tau neutrino'],
  ] },
  { name: 'bosons', color: '#ffb56f', particles: [
    ['γ', '0', 'Фотон', 'Photon'], ['g', '0', 'Глюон', 'Gluon'], ['H', '0', 'Бозон Хиггса', 'Higgs boson'],
    ['W', '±1', 'W-бозон', 'W boson'], ['Z', '0', 'Z-бозон', 'Z boson'],
  ] },
]
