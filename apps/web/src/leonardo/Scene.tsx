/** L'atelier et Léonard. Remplacer public/leonardo/leonardo.png suffit pour changer le portrait. */
const asset = (name: string) => `${import.meta.env.BASE_URL}leonardo/${name}`;

export function Scene({ thinking = false, large = false }: { thinking?: boolean; large?: boolean }) {
  return (
    <div className={`leo-scene${large ? " leo-scene-large" : ""}`}>
      <img className="leo-room" src={asset("atelier.png")} alt="" />
      <img className={`leo-master${thinking ? " is-thinking" : ""}`} src={asset("leonardo.png")} alt="Léonard de Vinci dans son atelier" />
      <div className="leo-bench" aria-hidden="true" />
      <img className="leo-wand" src={asset("baguette.png")} alt="Une baguette posée sur l'établi" />
      <div className="leo-glow" aria-hidden="true" />
    </div>
  );
}
