import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { GLYPHS } from "./letters";

/** Palette du site, identique aux tokens de globals.css. */
export const C = { cream: "#f5f4ef", dark: "#0d0d0d", brand: "#1e45fb", lime: "#cdf22b", purple: "#613dc1" } as const;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Portion [a, b] d'une progression, ramenée entre 0 et 1. */
export const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** Rapproche une valeur de sa cible, indépendamment du nombre d'images par seconde. */
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export type Pointer = { x: number; y: number; active: boolean };
export type Frame = { p: number; t: number; dt: number; aspect: number; pointer: Pointer; calm: boolean; el: HTMLElement; section: HTMLElement };

/** Une scène du site : elle est dessinée à l'emplacement de sa section, avec sa propre caméra. */
export interface Stage {
    scene: THREE.Scene;
    camera: THREE.Camera;
    resize(aspect: number): void;
    update(f: Frame): void;
    click?(ray: THREE.Raycaster): void;
    /** Vrai si le pointeur est sur un élément cliquable. */
    hot?(ray: THREE.Raycaster): boolean;
}

/** Matière commune : plastique satiné, comme un jouet. */
export const plastic = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, ...extra });

let env: THREE.Texture | null = null;
export function makeEnv(renderer: THREE.WebGLRenderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
}

export function makeScene({ shadow = 6, sun = [3, 6, 6] }: { shadow?: number; sun?: [number, number, number] } = {}) {
    const scene = new THREE.Scene();
    scene.environment = env;
    scene.environmentIntensity = 0.26;
    scene.add(new THREE.HemisphereLight("#ffffff", "#6f7cff", 0.85));
    const key = new THREE.DirectionalLight("#ffffff", 2.35);
    key.position.set(...sun);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.03;
    const cam = key.shadow.camera;
    cam.left = cam.bottom = -shadow;
    cam.right = cam.top = shadow;
    cam.far = 30;
    scene.add(key, key.target);
    return { scene, key };
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], pos: [number, number, number] = [0, 0, 0], shadow = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.castShadow = m.receiveShadow = shadow;
    return m;
}

export const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** Rectangle à coins arrondis, à extruder ou à remplir. */
export function roundedRect(w: number, h: number, r: number) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
}

/** Face plate arrondie avec des coordonnées d'image propres (0 à 1). */
export function face(w: number, h: number, r: number) {
    const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 8);
    const p = g.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
        uv[i * 2] = p.getX(i) / w + 0.5;
        uv[i * 2 + 1] = p.getY(i) / h + 0.5;
    }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return g;
}

/** L'étoile du logo, extrudée. Rayon 1, centrée. */
export function starGeometry(depth = 0.42) {
    const P = (x: number, y: number): [number, number] => [(x - 50) / 50, (50 - y) / 50];
    const s = new THREE.Shape();
    s.moveTo(...P(50, 0));
    s.bezierCurveTo(...P(54, 32), ...P(68, 46), ...P(100, 50));
    s.bezierCurveTo(...P(68, 54), ...P(54, 68), ...P(50, 100));
    s.bezierCurveTo(...P(46, 68), ...P(32, 54), ...P(0, 50));
    s.bezierCurveTo(...P(32, 46), ...P(46, 32), ...P(50, 0));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelOffset: -0.03, bevelSegments: 4, curveSegments: 14 });
    g.center();
    return g;
}

const letterCache = new Map<string, THREE.BufferGeometry>();
/** Une lettre en ROBINCO extrudée : hauteur 1, centrée sur elle-même. */
export function letterGeometry(ch: string, depth = 0.34) {
    const cached = letterCache.get(ch);
    if (cached) return cached;
    const trace = <T extends THREE.Path>(path: T, contour: number[][]) => {
        path.moveTo(contour[0][0], contour[0][1]);
        for (const s of contour.slice(1)) {
            if (s.length === 6) path.bezierCurveTo(s[0], s[1], s[2], s[3], s[4], s[5]);
            else path.lineTo(s[0], s[1]);
        }
        return path;
    };
    const [outer, ...holes] = GLYPHS[ch].c;
    const shape = trace(new THREE.Shape(), outer);
    shape.holes = holes.map((h) => trace(new THREE.Path(), h));
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.016, bevelOffset: -0.012, bevelSegments: 3, curveSegments: 10 });
    g.translate(-GLYPHS[ch].w / 2, -0.5, -depth / 2);
    letterCache.set(ch, g);
    return g;
}

export const letterWidth = (ch: string) => GLYPHS[ch].w;

/** Distance de caméra pour qu'un cadre w × h tienne entièrement à l'écran. */
export function fit(fov: number, aspect: number, w: number, h: number) {
    const t = Math.tan((fov * Math.PI) / 360);
    return Math.max(h / 2 / t, w / 2 / (t * aspect));
}
