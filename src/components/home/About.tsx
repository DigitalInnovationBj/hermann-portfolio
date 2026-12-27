"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const facts = [
    { value: "5 ans", label: "à construire pour le web" },
    { value: "50", label: "projets développés" },
    { value: "4 ans", label: "à former des développeurs" },
    { value: "98", label: "de score Lighthouse moyen" },
];

export default function About() {
    const ref = useRef<HTMLElement>(null);

    useGSAP(
        () => {
            // La photo est une plaque à deux faces : elle se retourne pendant la lecture.
            gsap.fromTo(
                ".portrait-card",
                { rotateY: -22, rotateX: 7 },
                { rotateY: 202, rotateX: -5, ease: "power1.inOut", scrollTrigger: { trigger: ".portrait", start: "top 75%", end: "bottom 15%", scrub: 0.8 } },
            );
        },
        { scope: ref },
    );

    return (
        <section ref={ref} id="apropos" className="relative bg-lime text-dark px-5 sm:px-8 lg:px-14 pt-24 pb-28 lg:pt-36 lg:pb-44">
            <div className="max-w-330 mx-auto grid lg:grid-cols-[1.15fr_0.85fr] gap-14 lg:gap-24 items-center">
                <div>
                    <h2 data-reveal-title className="title">
                        Chaque interface se démarque, chaque back-end tient la charge.
                    </h2>
                    <div className="mt-9 grid gap-5 max-w-150 text-[17px] sm:text-lg leading-[1.6] font-medium">
                        <p className="m-0">
                            Je construis pour le web depuis 2020 : d&apos;abord en HTML et CSS, aujourd&apos;hui en fullstack avec Next.js, React, Node.js, PostgreSQL et MySQL. L&apos;IA agentique fait partie de ma façon de développer au quotidien.
                        </p>
                        <p className="m-0">
                            Je suis lead dev chez Digital Innovation et Responsable Web du Programme FUTUR. J&apos;ai aussi formé des développeurs pendant quatre ans, à FuturCraft Institut et à Cefora Formation.
                        </p>
                    </div>
                </div>
                <div className="portrait">
                    <div className="portrait-card">
                        <div className="portrait-face">
                            <Image src="/hero2.png" alt="Hermann Richy, bras croisés" fill sizes="(max-width: 1024px) 76vw, 420px" className="object-cover object-top" />
                        </div>
                        <div className="portrait-face portrait-back">
                            <Image src="/hero1.png" alt="Hermann Richy, pensif" fill sizes="(max-width: 1024px) 76vw, 420px" className="object-cover object-top" />
                        </div>
                        {["top", "right", "bottom", "left"].map((s) => (
                            <i key={s} className={`portrait-edge portrait-edge--${s}`} aria-hidden="true" />
                        ))}
                    </div>
                </div>
            </div>
            <dl className="max-w-330 mx-auto mt-20 lg:mt-32 mb-0 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
                {facts.map((f) => (
                    <div key={f.label} className="flex flex-col-reverse justify-end">
                        <dt className="mt-2 text-[15px] sm:text-base font-medium">{f.label}</dt>
                        <dd className="m-0 font-display uppercase text-[clamp(3rem,6.4vw,6rem)] leading-[0.9]">{f.value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
