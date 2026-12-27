import * as THREE from "three";

import { box, C, damp, face, fit, makeScene, mesh, plastic, starGeometry, type Stage } from "../kit";

const FOV = 28;
type Prop = { group: THREE.Group; tick?: (t: number, group: THREE.Group) => void };

const disc = (r: number, h: number, seg = 48) => new THREE.CylinderGeometry(r, r, h, seg);
const flat = (w: number, h: number, r: number, color: string, pos: [number, number, number]) => {
    const m = new THREE.Mesh(face(w, h, r), plastic(color));
    m.position.set(...pos);
    m.receiveShadow = true;
    return m;
};
const group = (...o: THREE.Object3D[]) => {
    const g = new THREE.Group();
    g.add(...o);
    return g;
};

/** Front-end : une fenêtre dont les blocs flottent devant la page, et le curseur. */
function frontend(): Prop {
    const cursor = new THREE.Shape();
    [[0, 0], [0, -1], [0.27, -0.76], [0.45, -1.14], [0.63, -1.05], [0.46, -0.69], [0.79, -0.67]].forEach(([x, y], i) => (i ? cursor.lineTo(x, y) : cursor.moveTo(x, y)));
    const arrow = mesh(new THREE.ExtrudeGeometry(cursor, { depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), plastic(C.lime));
    arrow.scale.setScalar(0.85);
    const hero = mesh(box(1.7, 0.95, 0.2, 0.09), plastic(C.brand), [-0.45, 0.12, 0.34]);
    const aside = mesh(box(0.72, 0.95, 0.2, 0.09), plastic(C.purple), [0.94, 0.12, 0.34]);
    const row = [-0.88, 0.02, 0.92].map((x) => mesh(box(0.76, 0.42, 0.16, 0.07), plastic("#ffffff"), [x, -0.72, 0.3]));
    const g = group(
        mesh(box(3.1, 2.4, 0.24, 0.12), plastic(C.cream)),
        ...[-1.32, -1.12, -0.92].map((x, i) => mesh(disc(0.06, 0.06, 20).rotateX(Math.PI / 2), plastic([C.brand, C.lime, C.purple][i]), [x, 0.95, 0.13])),
        hero,
        aside,
        ...row,
        arrow,
    );
    return {
        group: g,
        tick: (t) => {
            arrow.position.set(0.55 + Math.sin(t * 0.9) * 0.45, -0.05 + Math.cos(t * 1.3) * 0.3, 0.75);
            hero.position.z = 0.34 + Math.sin(t * 1.4) * 0.05;
            aside.position.z = 0.34 + Math.sin(t * 1.4 + 1) * 0.05;
        },
    };
}

/** Mobile : un téléphone et ses icônes en relief. */
function mobile(): Prop {
    const tones = [C.lime, C.cream, C.purple, C.cream, C.lime, "#ffffff", C.purple, C.cream, C.lime];
    const apps = tones.map((c, i) => mesh(box(0.4, 0.4, 0.16, 0.1), plastic(c), [((i % 3) - 1) * 0.52, 0.72 - Math.floor(i / 3) * 0.52, 0.24]));
    const g = group(
        mesh(box(1.95, 3.5, 0.32, 0.15), plastic(C.cream)),
        flat(1.72, 3.26, 0.17, C.brand, [0, 0, 0.165]),
        mesh(box(0.52, 0.13, 0.05, 0.02), plastic(C.dark), [0, 1.42, 0.18], false),
        ...apps,
        mesh(box(1.45, 0.44, 0.14, 0.07), plastic("#ffffff"), [0, -1.24, 0.24]),
    );
    return { group: g, tick: (t) => apps.forEach((a, i) => (a.position.z = 0.24 + Math.max(0, Math.sin(t * 1.6 - i * 0.55)) * 0.16)) };
}

/** Back-end : trois disques de base de données. */
function backend(): Prop {
    const discs = [C.brand, C.cream, C.brand].map((c, i) => {
        const d = group(mesh(disc(1.15, 0.72), plastic(c)), ...[0, 1, 2].map((k) => mesh(new THREE.SphereGeometry(0.07, 16, 12), plastic(C.lime, { emissive: C.lime, emissiveIntensity: 0.5 }), [Math.sin(0.28 + k * 0.2) * 1.13, 0, Math.cos(0.28 + k * 0.2) * 1.13])));
        d.position.y = (i - 1) * 0.92;
        return d;
    });
    return { group: group(...discs), tick: (t) => discs.forEach((d, i) => { d.position.y = (i - 1) * (0.92 + Math.sin(t * 1.3) * 0.05); d.rotation.y = Math.sin(t * 0.7 + i * 1.4) * 0.35; }) };
}

/** Paiements : une carte et des pièces. */
function payments(): Prop {
    const card = group(mesh(box(2.7, 1.7, 0.12, 0.055), plastic(C.brand)), flat(2.7, 0.3, 0.001, C.dark, [0, 0.42, 0.064]), mesh(box(0.42, 0.32, 0.05, 0.02), plastic(C.lime), [-0.95, -0.12, 0.06]), flat(0.95, 0.12, 0.05, C.cream, [-0.68, -0.58, 0.064]));
    card.position.set(0.1, 0.45, 0);
    card.rotation.z = 0.16;
    const coin = disc(0.5, 0.17);
    const coins = [0, 1, 2, 3].map((i) => mesh(coin, plastic(i % 2 ? C.cream : C.lime), [-0.75, -1.35 + i * 0.19, 0.55]));
    const flip = mesh(coin, plastic(C.lime), [0.75, -0.75, 0.75]);
    return { group: group(card, ...coins, flip), tick: (t) => { flip.position.y = -0.85 + Math.abs(Math.sin(t * 1.7)) * 0.7; flip.rotation.x = t * 3.4; } };
}

/** Animation : un ressort qui propulse une balle. */
function motion(): Prop {
    const helix = new THREE.CatmullRomCurve3(
        Array.from({ length: 121 }, (_, i) => {
            const a = (i / 120) * Math.PI * 10;
            return new THREE.Vector3(Math.cos(a) * 0.72, (i / 120) * 2, Math.sin(a) * 0.72);
        }),
    );
    const spring = mesh(new THREE.TubeGeometry(helix, 220, 0.12, 12), plastic(C.lime));
    spring.position.y = -1.35;
    const ball = mesh(new THREE.SphereGeometry(0.55, 40, 28), plastic(C.brand));
    const lid = mesh(disc(0.95, 0.16), plastic(C.cream));
    const g = group(mesh(disc(1.15, 0.2), plastic(C.cream), [0, -1.45, 0]), spring, lid, ball);
    return {
        group: g,
        tick: (t) => {
            const u = (t * 0.75) % 1;
            const air = u < 0.68 ? 4 * (u / 0.68) * (1 - u / 0.68) : 0;
            const press = u >= 0.68 ? Math.sin(((u - 0.68) / 0.32) * Math.PI) : 0;
            const wobble = u < 0.4 ? Math.sin(u * 38) * 0.1 * (1 - u / 0.4) : 0;
            const k = 0.82 - press * 0.36 + wobble;
            spring.scale.y = k;
            lid.position.y = -1.35 + 2 * k + 0.08;
            ball.position.y = Math.max(lid.position.y + 0.6, -1.35 + 1.64 + 0.7 + air * 0.95);
        },
    };
}

/** SEO : la première marche du podium, sous la loupe. */
function seo(): Prop {
    const bars = [0.7, 1.15, 1.6, 2.2].map((h, i) => mesh(box(0.55, h, 0.55, 0.06), plastic(i === 3 ? C.lime : C.brand), [-1.05 + i * 0.66, -1.35 + h / 2, 0]));
    const glass = new THREE.Mesh(disc(0.62, 0.05).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.22, roughness: 0.05 }));
    const handle = mesh(new THREE.CapsuleGeometry(0.13, 0.75, 8, 20), plastic(C.purple), [0.82, -0.82, 0]);
    handle.rotation.z = Math.PI / 4;
    const lens = group(mesh(new THREE.TorusGeometry(0.68, 0.12, 20, 60), plastic(C.cream)), glass, handle);
    return { group: group(...bars, lens), tick: (t) => { const s = 0.5 + Math.sin(t * 0.8) * 0.5; lens.position.set(-0.75 + s * 1.5, 0.15 + s * 0.65, 0.95); } };
}

/** IA : l'étoile au centre, les agents en orbite. */
function ai(): Prop {
    const star = mesh(starGeometry(0.5), plastic(C.lime));
    star.scale.setScalar(1.05);
    const orbits = [0, 1, 2].map((i) => {
        const o = new THREE.Group();
        const ring = mesh(new THREE.TorusGeometry(1.5, 0.025, 10, 90), plastic(C.cream));
        const a = i * 2.1;
        o.add(ring, mesh(new THREE.SphereGeometry(0.2, 28, 20), plastic([C.brand, C.cream, C.purple][i]), [Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0]));
        const holder = group(o);
        holder.rotation.set(1.15 * Math.cos(i * 2.09), 1.15 * Math.sin(i * 2.09), 0);
        return { holder, o };
    });
    return { group: group(star, ...orbits.map((o) => o.holder)), tick: (t) => { star.rotation.y = t * 0.8; orbits.forEach(({ o }, i) => (o.rotation.z = t * (0.9 + i * 0.25))); } };
}

/** WordPress sur mesure : des briques qui s'emboîtent. */
function bricks(): Prop {
    const brick = (w: number, color: string) => {
        const g = group(mesh(box(w * 0.7, 0.62, 1.4, 0.05), plastic(color)));
        const stud = disc(0.2, 0.16, 28);
        for (let x = 0; x < w; x++) for (const z of [-0.35, 0.35]) g.add(mesh(stud, plastic(color), [(x - (w - 1) / 2) * 0.7, 0.38, z]));
        return g;
    };
    const parts = [brick(4, C.brand), brick(2, C.cream), brick(2, C.lime), brick(3, C.purple)];
    const spots: [number, number][] = [[0, -1.1], [-0.7, -0.48], [0.7, -0.48], [0.35, 0.14]];
    parts.forEach((b, i) => b.position.set(spots[i][0], spots[i][1], 0));
    return { group: group(...parts), tick: (t) => { const u = (t * 0.35) % 1; const lift = u < 0.25 ? 1 - Math.pow(u / 0.25, 3) : u > 0.8 ? Math.pow((u - 0.8) / 0.2, 2) : 0; parts[3].position.y = 0.14 + lift * 0.95; parts[3].rotation.y = lift * 0.5; } };
}

/** Un objet par service ; celui du service affiché prend la place du précédent. */
export function servicesStage(): Stage {
    const { scene } = makeScene({ shadow: 4, sun: [-3, 5, 6] });
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    const rig = new THREE.Group();
    scene.add(rig);
    const props = [frontend(), mobile(), backend(), payments(), motion(), seo(), ai(), bricks()].map((p, i) => {
        rig.add(p.group);
        return { ...p, s: i === 0 ? 1 : 0, v: 0 };
    });
    const look = new THREE.Vector2();

    return {
        scene,
        camera,
        resize(aspect) {
            const narrow = aspect < 0.95;
            camera.aspect = aspect;
            const d = narrow ? fit(FOV, aspect, 4.6, 9.4) : fit(FOV, aspect, 8.6, 5.4);
            camera.position.set(0, 0, d);
            camera.updateProjectionMatrix();
            const visible = 2 * d * Math.tan((FOV * Math.PI) / 360);
            rig.position.set(narrow ? 0 : -visible * aspect * 0.235, narrow ? visible * 0.19 : 0, 0);
        },
        update({ p, t, dt, pointer }) {
            const active = Math.min(Math.floor(p * props.length), props.length - 1);
            look.x = damp(look.x, pointer.active ? pointer.x * 0.5 : 0, 4, dt);
            look.y = damp(look.y, pointer.active ? -pointer.y * 0.25 : 0, 4, dt);
            props.forEach((o, i) => {
                const on = i === active;
                if (on) {
                    // Arrivée élastique une fois l'objet précédent presque parti.
                    const free = props.every((q, k) => k === i || q.s < 0.35);
                    o.v += (((free ? 1 : 0) - o.s) * 130 - o.v * 15) * dt;
                    o.s += o.v * dt;
                } else {
                    o.v = 0;
                    o.s = damp(o.s, 0, 16, dt);
                }
                o.group.visible = o.s > 0.01;
                if (!o.group.visible) return;
                o.group.scale.setScalar(Math.max(0.001, o.s));
                o.group.rotation.set(0.24 + look.y, -0.5 + look.x + Math.sin(t * 0.5) * 0.16 + (1 - o.s) * (on ? -2.2 : 2.2), 0);
                o.tick?.(t, o.group);
            });
        },
    };
}
