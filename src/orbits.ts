// JPL approximate elements, table 1, J2000 ecliptic (Earth–Moon barycenter for Earth).
// Eccentricity, inclination, mean longitude, longitude of perihelion and ascending node in degrees.
export const elements: Record<string, [number, number, number, number, number]> = {
  mercury: [.20563593, 7.004979, 252.250324, 77.457796, 48.330766],
  venus: [.00677672, 3.394676, 181.979100, 131.602467, 76.679843],
  earth: [.01671123, -.000015, 100.464572, 102.937682, 0],
  mars: [.0933941, 1.849691, -4.553432, -23.943630, 49.559539],
  jupiter: [.04838624, 1.304397, 34.396441, 14.728480, 100.473909],
  saturn: [.05386179, 2.485992, 49.954244, 92.598878, 113.662424],
  uranus: [.04725744, .772638, 313.238105, 170.954276, 74.016925],
  neptune: [.00859048, 1.770044, -55.120030, 44.964762, 131.784226],
}

export type Point = [number, number, number]
const rad = Math.PI / 180

// Keplerian ellipse with the Sun at a focus. Rotate in 3D by ω, i and Ω.
export function orbitPoint(axis: number, [e, i, mean, peri, node]: number[], anomaly = (mean - peri) * rad): Point {
  let E = anomaly
  for (let k = 0; k < 7; k++) E -= (E - e * Math.sin(E) - anomaly) / (1 - e * Math.cos(E))
  const x = axis * (Math.cos(E) - e)
  const y = axis * Math.sqrt(1 - e * e) * Math.sin(E)
  const w = (peri - node) * rad
  const u = x * Math.cos(w) - y * Math.sin(w)
  const v = x * Math.sin(w) + y * Math.cos(w)
  const h = v * Math.cos(i * rad)
  return [u * Math.cos(node * rad) - h * Math.sin(node * rad), v * Math.sin(i * rad), u * Math.sin(node * rad) + h * Math.cos(node * rad)]
}
