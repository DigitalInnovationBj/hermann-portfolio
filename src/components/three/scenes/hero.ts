import gsap from "gsap";
import * as THREE from "three";

import { C, damp, fit, letterGeometry, letterWidth, lerp, makeScene, mesh, plastic, range, smooth, starGeometry, type Frame, type Stage } from "../kit";

const GAP = 0.055;
const FOV = 26;

type Letter = {
    hinge: THREE.Group;
    home: THREE.Vector3;
    away: THREE.Vector3;
    spin: THREE.Vector3;
    drop: { y: number };
    push: number;
    vel: number;
    half: number;
};

/**
 * Le nom, en blocs de plastique posés l'un sur l'autre. Les lettres tombent à l'arrivée, reculent sous le
 * curseur et sautent au clic. Au scroll elles se dispersent, puis l'étoile fonce sur l'écran et le remplit.
 */
export function heroStage(intro: boolean): Stage {
    const { scene, key } = makeScene({ shadow: 4.2, sun: [-2.6, 5.5, 6.5] });
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
    const front = plastic(C.cream);
    const side = plastic(C.lime);
    const world = new THREE.Group();
    scene.add(world);

    const rows = ["RICHY", "HERMANN"];
    const rowWidth = (r: string) => [...r].reduce((w, ch) => w + letterWidth(ch), 0) + GAP * (r.length - 1);
    const W = rowWidth("HERMANN");
    const letters: Letter[] = [];
    let y = 0;
    rows.forEach((row, ri) => {
        const natural = [...row].reduce((w, ch) => w + letterWidth(ch), 0);
        const s = (W - GAP * (row.length - 1)) / natural;
        let x = -W / 2;
        [...row].forEach((ch, i) => {
            const w = letterWidth(ch) * s;
            const m = mesh(letterGeometry(ch), [front, side]);
            m.scale.set(s, s, lerp(1, s, 0.5));
            m.position.y = s / 2;
            const hinge = new THREE.Group();
            hinge.add(m);
            const home = new THREE.Vector3(x + w / 2, y, 0);
            hinge.position.copy(home);
            world.add(hinge);
            // Dispersion déterministe : chaque lettre part de son côté, certaines passent près de la caméra.
            const k = letters.length;
            const a = k * 2.4;
            letters.push({
                hinge,
                home,
                away: new THREE.Vector3(home.x * 2.6 + Math.cos(a) * 1.5, (ri ? 2.4 : -1.7) + Math.sin(a) * 1.6, (k % 3) * 2.2 - 0.6),
                spin: new THREE.Vector3(Math.sin(a * 1.7) * 2.6, Math.cos(a * 1.3) * 2.8, Math.sin(a) * 1.8),
                drop: { y: intro ? 7 + ri * 2 : 0 },
                push: 0,
                vel: 0,
                half: s / 2,
            });
            if (intro) gsap.to(letters[k].drop, { y: 0, duration: 1.15, delay: 0.1 + ri * 0.42 + i * 0.065, ease: "bounce.out" });
            x += w + GAP;
        });
        y += s + 0.03;
    });
    const H = y;

    // Sol invisible : il ne reçoit que les ombres, le bleu vient de la page.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.3, color: "#050d4a" }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    world.add(floor);

    const starMat = new THREE.MeshPhysicalMaterial({ color: C.lime, roughness: 0.42, emissive: C.lime, emissiveIntensity: 0.12 });
    const star = mesh(starGeometry(), starMat);
    const starIn = { s: intro ? 0 : 1 };
    if (intro) gsap.to(starIn, { s: 1, duration: 1.2, delay: 1.35, ease: "elastic.out(1, 0.5)" });
    scene.add(star);

    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.2);
    const ray = new THREE.Raycaster();
    const hit = new THREE.Vector3();
    const look = new THREE.Vector2();
    let dist = 10;
    let narrow = false;
    let filled = false;

    return {
        scene,
        camera,
        resize(aspect) {
            narrow = aspect < 0.85;
            camera.aspect = aspect;
            dist = fit(FOV, aspect, W * (narrow ? 1.16 : 1.34), H * (narrow ? 1.7 : 1.66));
            camera.updateProjectionMatrix();
            key.shadow.needsUpdate = true;
        },
        update({ p, t, dt, pointer, el, section }: Frame) {
            const open = smooth(range(p, 0.04, 0.72));
            const rush = range(p, 0.5, 0.98);

            look.x = damp(look.x, pointer.active ? pointer.x : Math.sin(t * 0.4) * 0.35, 3, dt);
            look.y = damp(look.y, pointer.active ? pointer.y : 0.1, 3, dt);
            const lift = narrow ? -0.04 : 0.02;
            camera.position.set(look.x * 1.5 * (1 - open) + (narrow ? 1.25 : 0.35), H * 0.62 + look.y * 0.5, dist);
            camera.lookAt(0, H * (0.5 + lift), 0);
            camera.updateMatrixWorld();

            let near = false;
            if (pointer.active && p < 0.05) {
                ray.setFromCamera(new THREE.Vector2(pointer.x, pointer.y), camera);
                near = ray.ray.intersectPlane(plane, hit) !== null;
            }

            for (const l of letters) {
                l.hinge.visible = rush < 0.75;
                const dx = hit.x - l.home.x;
                const dy = hit.y - (l.home.y + l.half);
                const target = near ? Math.exp(-(dx * dx * 5 + dy * dy * 1.6)) : 0;
                // Ressort amorti : la lettre bascule en arrière puis revient en oscillant.
                l.vel += ((target - l.push) * 90 - l.vel * 9) * dt;
                l.push += l.vel * dt;
                l.hinge.position.set(
                    lerp(l.home.x, l.away.x, open),
                    lerp(l.home.y, l.home.y + l.away.y, open) + l.drop.y,
                    lerp(-l.push * 0.35, l.away.z, open),
                );
                l.hinge.rotation.set(-l.push * 0.32 + l.spin.x * open, l.push * dx * 0.5 + l.spin.y * open, l.spin.z * open);
            }
            floor.visible = open < 0.6;
            (floor.material as THREE.ShadowMaterial).opacity = 0.3 * (1 - range(open, 0, 0.5));

            // L'étoile : perchée sur le nom, puis au centre, puis plein écran.
            const toCenter = smooth(range(p, 0.08, 0.6));
            const grow = Math.pow(rush, 3.2);
            const base = narrow ? 0.3 : 0.34;
            star.position.set(lerp(W / 2 + (narrow ? -0.08 : 0.14), 0, toCenter), lerp(H + (narrow ? 0.42 : 0.2), H * 0.5, toCenter) + Math.sin(t * 1.6) * 0.03 * (1 - toCenter), lerp(0.1, 1.6, toCenter));
            const s = starIn.s * lerp(base, 0.8, toCenter) + grow * dist * 3.4;
            star.scale.set(s, s, Math.min(s, 0.9));
            star.rotation.set(0, (Math.sin(t * 0.9) * 0.55 + toCenter * Math.PI * 2) * (1 - range(rush, 0, 0.35)), t * 0.12 * (1 - toCenter) + toCenter * 0.6 + rush * 0.9);
            const flat = range(rush, 0.2, 0.7);
            starMat.emissiveIntensity = lerp(0.12, 1, flat);
            starMat.color.set(C.lime).multiplyScalar(1 - flat);
            starMat.roughness = lerp(0.42, 1, flat);
            // Sans reflet, le citron émis est exactement celui de la page.
            starMat.specularIntensity = 1 - flat;

            // Écran plein : on passe le relais au fond de la page, exactement de la même couleur.
            const full = p > 0.975;
            if (full !== filled) {
                filled = full;
                section.style.backgroundColor = full ? C.lime : "";
                scene.visible = !full;
            }
            el.style.setProperty("--copy", String(1 - range(p, 0.02, 0.2)));
        },
        click(r) {
            const found = r.intersectObjects(letters.map((l) => l.hinge), true)[0];
            const l = found && letters.find((x) => x.hinge === found.object.parent);
            if (!l || l.drop.y > 0.01) return;
            gsap.timeline()
                .to(l.drop, { y: 0.9, duration: 0.32, ease: "power2.out" })
                .to(l.drop, { y: 0, duration: 0.75, ease: "bounce.out" });
        },
    };
}
