/**
 * AppConfig - Type-safe configuration interfaces
 */

export interface Color {
  r: number;
  g: number;
  b: number;
}

export interface CelestialBodyData {
  name: string;
  type: string;
  diameter_km: number;
  density_kg_m3: number;
  distance_from_sun_km: number;
  rotation_period_hours: number;
  orbital_speed_km_s: number;
  orbital_period_days?: number;
  // Orbital plane tilt relative to the ecliptic (Keplerian elements).
  // Optional: bodies without these fall back to a flat (inclination = 0) orbit.
  orbital_inclination_deg?: number;
  longitude_of_ascending_node_deg?: number;
  color: Color;
  emissive?: boolean;
  luminosity?: number;
  hasAtmosphere?: boolean;
  atmosphereColor?: Color;
  hasRings?: boolean;
  ringInnerRadius_km?: number;
  ringOuterRadius_km?: number;
  moons?: MoonData[]; // Optional moons array for planets
  texture?: string; // Optional path to texture file (e.g., "/assets/2k_earth.jpg")
  // Extended attributes
  mass_kg?: number;
  type_description?: string;
  discovery_year?: string;
  atmospheric_composition?: string;
  gravity?: number;
  magnetic_field?: boolean;
  temperature_spectrum_kelvin?: string;
  temperature_spectrum_degree?: string;
  // Comparison factors (only for planets/dwarf planets, not Earth/Sun)
  gravity_factor_compared_to_earth?: number;
  diameter_km_factor_compared_to_earth?: number;
  density_kg_m3_factor_compared_to_earth?: number;
  mass_kg_factor_compared_to_earth?: number;
  distance_from_sun_km_factor_compared_to_earth?: number;
}

export interface MoonData {
  name: string;
  diameter_km: number;
  distance_from_planet_km: number;
  orbital_period_days: number;
  rotation_period_hours: number;
  color: Color;
  // Extended attributes (same as CelestialBodyData but without distance_from_sun_km_factor)
  mass_kg?: number;
  type_description?: string;
  discovery_year?: string;
  atmospheric_composition?: string;
  gravity?: number;
  magnetic_field?: boolean;
  temperature_spectrum_kelvin?: string;
  temperature_spectrum_degree?: string;
  gravity_factor_compared_to_earth?: number;
  diameter_km_factor_compared_to_earth?: number;
  density_kg_m3_factor_compared_to_earth?: number;
  mass_kg_factor_compared_to_earth?: number;
}

export interface AstronomicalData {
  sun: CelestialBodyData;
  planets: CelestialBodyData[];
  dwarf_planets?: CelestialBodyData[]; // Optional dwarf planets array
}

export interface ScalingConfig {
  distanceScale: number;
  sizeScale: number;
  timeScale: number;
  minPlanetDiameter: number;
  minMoonDiameter: number;
  maxViewDistance: number;
}

export interface RenderConfig {
  targetFPS: number;
  enableShadows: boolean;
  enableBloom: boolean;
  enableAtmosphere: boolean;
  enableRings: boolean;
  enableStarField: boolean;
  lodDistances: number[];
  maxMoonsPerPlanet: number;
  starFieldCount: number;
  antialias: boolean;
  hdr: boolean;
  /** Default on/off state of the Cinematic Tour "science facts" card at startup. */
  enableScienceFacts: boolean;
}

/**
 * Pool of "did you know?" science-fact strings per celestial body, keyed by
 * the exact body name used in astronomical-data.json (sun/planet/dwarf
 * planet/moon names are all valid keys). Loaded once at startup - see
 * `ScienceFactSystem`.
 */
export type ScienceFactsData = Record<string, string[]>;

/** Duration/speed/runout tuning for one cinematic-tour leg kind (grand/cluster/sunFlyby). */
export interface CinematicTourLegRangeConfig {
  durationMinSeconds: number;
  durationMaxSeconds: number;
  speedMin: number;
  speedMax: number;
  runoutMin: number;
  runoutMax: number;
}

export interface CinematicTourConfig {
  flyby: {
    minDistance: number;
    maxDistance: number;
    radiusMultiplier: number;
  };
  grand: CinematicTourLegRangeConfig;
  cluster: CinematicTourLegRangeConfig;
  sunFlyby: CinematicTourLegRangeConfig;
  speedSmoothingSeconds: number;
  /** Damps how quickly the camera's visual facing catches up to the flight
   * path's raw direction - independent of the path's own geometry, so this
   * is the direct knob for how gentle/gradual turns look. Lower = softer,
   * slower to reorient; higher = snappier, closer to instant. */
  heading: {
    smoothingPerSecond: number;
  };
  /** Slows cruise speed down smoothly as the camera nears a leg's target
   * and lets it climb back up again while moving away - independent of the
   * inter-leg tempo set by grand/cluster/sunFlyby above. */
  proximitySlowdown: {
    enabled: boolean;
    /** Slowdown zone starts at flyby-distance * this multiplier. */
    radiusMultiplier: number;
    /** Fraction of the leg's cruise speed still allowed at closest approach. */
    minSpeedFactor: number;
    /** Caps the slowdown zone at this fraction of the leg's own overall
     * length (chord distance start-to-end), so a short leg (e.g. a
     * cluster hop between nearby moons) can't have its entire duration
     * swallowed by an oversized zone. */
    maxRadiusFractionOfLeg: number;
    /** Fraction of the zone (on each side - near closest approach, and
     * near the outer edge) treated as a dead margin before the eased
     * response is applied. easeInOutCubic is flat at both ends of its
     * input domain by design; without this, that flatness eats a large
     * chunk of the zone on each side, making the slowdown/recovery feel
     * late and compressed. Remapping the margin away first keeps the
     * exact same curve (still exactly flat, i.e. no kink, right at the
     * true zone boundaries) but spreads its steep middle across nearly
     * the whole zone instead of a squeezed 50-60% of it. */
    edgeMarginFraction: number;
  };
  sunGaze: {
    enabled: boolean;
    intervalMinSeconds: number;
    intervalMaxSeconds: number;
    blendSeconds: number;
    holdMinSeconds: number;
    holdMaxSeconds: number;
  };
  banking: {
    maxRollDegrees: number;
    sensitivity: number;
    smoothingPerSecond: number;
  };
}



