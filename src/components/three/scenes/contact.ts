import gsap from "gsap";
import * as THREE from "three";

import { C, damp, fit, letterGeometry, makeScene, mesh, plastic, range, smooth, starGeometry, type Stage } from "../kit";

const FOV = 30;

/** L'étoile suit le pointeur, les lettres du nom gravitent autour. À l'envoi d'un message, elle fait un tour d'honneur. */
export function contactStage(): Stage & { sent: () => void } {
    const { scene } = makeScene({ shadow: 5, sun: [-3, 5, 7] });
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    const rig = new THREE.Group();
    scene.add(rig);
    const star = mesh(starGeometry(0.5), plastic(C.lime, { emissive: C.lime, emissiveIntensity: 0.1 }));
    star.scale.setScalar(1.25);
    rig.add(star);

    const front = plastic(C.cream);
    const side = plastic(C.purple);
    const letters = [..."HERMANNRICHY"].map((ch, i) => {
        const m = mesh(letterGeometry(ch), [front, side]);
        m.scale.setScalar(0.62);
        rig.add(m);
        return { m, a: (i / 12) * Math.PI * 2 };
    });

    const fx = { spin: 0, spread: 0 };
    const look = new THREE.Vector2();
    let narrow = false;

    return {
        scene,
        camera,
        resize(aspect) {
            narrow = aspect < 0.95;
            camera.aspect = aspect;
            const d = narrow ? fit(FOV, aspect, 6, 11) : fit(FOV, aspect, 11.4, 6.6);
            camera.position.set(0, 0, d);
            camera.updateProjectionMatrix();
            const visible = 2 * d * Math.tan((FOV * Math.PI) / 360);
            rig.position.set(narrow ? 0 : -visible * aspect * 0.24, narrow ? visible * 0.13 : -visible * 0.13, 0);
        },
        update({ t, dt, p, pointer }) {
            look.x = damp(look.x, pointer.active ? pointer.x : Math.sin(t * 0.5) * 0.4, 4, dt);
            look.y = damp(look.y, pointer.active ? pointer.y : 0, 4, dt);
            star.rotation.set(-look.y * 0.5, look.x * 0.75 + fx.spin, Math.sin(t * 0.6) * 0.12);
            const gather = smooth(range(p, 0, 1));
            const r = 2.25 + fx.spread * 1.6 + (1 - gather) * 3;
            rig.rotation.x = 0.34 + look.y * 0.08;
            letters.forEach(({ m, a }, i) => {
                const u = -a + t * 0.16 + fx.spin * 0.5;
                m.position.set(Math.cos(u) * r, Math.sin(u * 2 + i) * 0.18, Math.sin(u) * r);
                m.rotation.set(0, Math.PI / 2 - u, Math.sin(t + i) * 0.08);
            });
        },
        sent() {
            gsap.to(fx, { spin: `+=${Math.PI * 4}`, duration: 2.4, ease: "expo.out" });
            gsap.timeline().to(fx, { spread: 1, duration: 0.5, ease: "power3.out" }).to(fx, { spread: 0, duration: 1.4, ease: "elastic.out(1, 0.5)" });
        },
    };
}
