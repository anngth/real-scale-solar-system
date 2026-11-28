type RingBand = readonly [
  name: string,
  innerRadiusKm: number,
  outerRadiusKm: number,
  opacity: number,
];

// Representative equatorial bands from the NASA/NSSDC planetary ring fact sheets.
// Opacities are chosen for visibility. Narrow and eccentric rings use mean radii.
export const planetRingBands: Readonly<Partial<Record<string, readonly RingBand[]>>> = {
  Jupiter: [
    ["Halo", 89_400, 123_000, 0.12],
    ["Main", 123_000, 128_940, 0.5],
    ["Amalthea", 128_940, 181_350, 0.09],
    ["Thebe", 181_350, 221_900, 0.06],
  ],
  Saturn: [
    ["D", 66_900, 74_510, 0.14],
    ["C", 74_658, 91_975, 0.36],
    ["B", 91_975, 117_507, 0.8],
    ["A", 122_340, 136_780, 0.6],
  ],
  Uranus: [
    ["6", 41_836.25, 41_837.75, 0.58],
    ["5", 42_233, 42_235, 0.58],
    ["4", 42_570, 42_572, 0.58],
    ["Alpha", 44_714.5, 44_721.5, 0.6],
    ["Beta", 45_657, 45_665, 0.6],
    ["Eta", 47_175.2, 47_176.8, 0.56],
    ["Gamma", 47_625.75, 47_628.25, 0.56],
    ["Delta", 48_297.5, 48_302.5, 0.6],
    ["Lambda", 50_023, 50_025, 0.4],
    ["Epsilon", 51_120, 51_178, 0.9],
  ],
  Neptune: [
    ["Galle", 40_900, 42_900, 0.3],
    ["Lassell", 53_200, 57_200, 0.24],
    ["Le Verrier", 53_150, 53_250, 0.6],
    ["Adams", 62_925.5, 62_940.5, 0.8],
  ],
};
