/** Le titre est un vrai h1 en ROBINCO : visible tout de suite, puis remplacé à l'écran par les lettres 3D. */
export default function Hero() {
    return (
        <section id="top" data-stage="hero" className="relative h-[230svh] bg-brand text-white">
            <div data-stage-view className="stage hero">
                <h1 className="hero-name">
                    <span>Hermann</span> <span>Richy</span>
                </h1>
                <div className="hero-copy">
                    <p className="m-0 max-w-108 text-[clamp(1.0625rem,1.35vw,1.3rem)] leading-normal font-medium">
                        Développeur web et mobile à Cotonou. Je conçois des interfaces Next.js et des apps React Native / Expo qui ne ressemblent à aucune autre.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <a href="#projets" className="btn btn-lime">Voir mes projets</a>
                        <a href="#contact" className="btn btn-line">Me contacter</a>
                    </div>
                </div>
            </div>
        </section>
    );
}
