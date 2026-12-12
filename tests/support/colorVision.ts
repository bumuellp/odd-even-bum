/**
 * Colour checks for tests: WCAG contrast and colour-vision-deficiency
 * simulation (Machado, Oliveira & Fernandes 2009, severity 1.0) with CIELAB
 * distances (ΔE*ab; below about 10 colours look alike).
 */
type Rgb = readonly [number, number, number];
type Matrix = readonly [Rgb, Rgb, Rgb];

export type Vision = "normal" | "protanopia" | "deuteranopia" | "tritanopia";

const SIMULATION: Record<Exclude<Vision, "normal">, Matrix> = {
    protanopia: [
        [0.152286, 1.052583, -0.204868],
        [0.114503, 0.786281, 0.099216],
        [-0.003882, -0.048116, 1.051998],
    ],
    deuteranopia: [
        [0.367322, 0.860646, -0.227968],
        [0.280085, 0.672501, 0.047413],
        [-0.01182, 0.04294, 0.968881],
    ],
    tritanopia: [
        [1.255528, -0.076749, -0.178779],
        [-0.078411, 0.930809, 0.147602],
        [0.004733, 0.691367, 0.3039],
    ],
};

export const VISIONS: readonly Vision[] = ["normal", "protanopia", "deuteranopia", "tritanopia"];

/** sRGB channels in 0..1. */
function hexToSrgb(hex: string): Rgb {
    const channel = (i: number): number => Number.parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
    return [channel(0), channel(1), channel(2)];
}

function hexToLinear(hex: string): Rgb {
    const [r, g, b] = hexToSrgb(hex);
    return [toLinear(r), toLinear(g), toLinear(b)];
}

const clamp = (x: number): number => Math.min(1, Math.max(0, x));

function simulate(rgb: Rgb, vision: Vision): Rgb {
    if (vision === "normal") {
        return rgb;
    }
    const m = SIMULATION[vision];
    const row = (r: Rgb): number => clamp(r[0] * rgb[0] + r[1] * rgb[1] + r[2] * rgb[2]);
    return [row(m[0]), row(m[1]), row(m[2])];
}

const luminance = (rgb: Rgb): number => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];

const labF = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

function lab(rgb: Rgb): Rgb {
    const x = (0.4124 * rgb[0] + 0.3576 * rgb[1] + 0.1805 * rgb[2]) / 0.95047;
    const y = luminance(rgb);
    const z = (0.0193 * rgb[0] + 0.1192 * rgb[1] + 0.9505 * rgb[2]) / 1.08883;
    return [116 * labF(y) - 16, 500 * (labF(x) - labF(y)), 200 * (labF(y) - labF(z))];
}

/** Smallest CIELAB distance between any two of the colours, as seen with `vision`. */
export function minDistance(colors: readonly string[], vision: Vision): number {
    const labs = colors.map((c) => lab(simulate(hexToLinear(c), vision)));
    let min = Number.POSITIVE_INFINITY;
    labs.forEach((p, i) =>
        labs.slice(i + 1).forEach((q) => {
            min = Math.min(min, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]));
        }),
    );
    return min;
}

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** A colour drawn with `opacity` over white; blended in sRGB like browsers do. */
function overWhite(hex: string, opacity: number): Rgb {
    const blend = (c: number): number => toLinear(opacity * c + (1 - opacity));
    const [r, g, b] = hexToSrgb(hex);
    return [blend(r), blend(g), blend(b)];
}

/** WCAG contrast ratio of a colour against a background drawn with `opacity` over white. */
export function contrast(color: string, background = "#ffffff", opacity = 1): number {
    const a = luminance(hexToLinear(color));
    const b = luminance(overWhite(background, opacity));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
