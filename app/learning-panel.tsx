import { memo } from "react";
import { INSTRUMENTS, WORKSHOP_CYCLES } from "./game-economy";
import { workshopRoutes } from "./adaptive-practice";
import { SKILL_LABELS, type PracticeHistory } from "./question-review";

export const LearningPanel = memo(function LearningPanel({ history, highest }: { history: PracticeHistory; highest: number }) {
  const available = workshopRoutes.filter(r => r.index <= highest);
  const status = (key: string) => history.skills[key]?.status ?? "unseen";
  const reviews = Object.entries(history.skills).filter(([key, p]) => key.startsWith("legacy:") && p.status === "review");
  return <section className="learning-panel">
    <h3>Maîtrise par exercice</h3>
    <p>Après une réussite, confirmez-la sur une autre variante après au moins cinq autres réponses. Les rappels de cours sont plus espacés. Une erreur vous remet en révision sans réduire la production.</p>
    {!available.length ? <p>Construisez votre premier atelier pour suivre ses cinq exercices.</p> :
      <div className="learning-counts">{Object.entries(SKILL_LABELS).map(([id,label]) =>
        <span key={id}>{label} : <strong>{available.filter(r => status(r.key) === id).length}</strong></span>)}</div>}
    {reviews.length > 0 && <p>Exercices transversaux à revoir : {reviews.length}.</p>}
    {WORKSHOP_CYCLES.map((cycle, i) => {
      const tasks = available.filter(r => Math.floor(r.index / 4) === i);
      if (!tasks.length) return null;
      return <details key={cycle.title}>
        <summary>{i + 1} · {cycle.title} — {tasks.filter(r => status(r.key) === "confirmed").length}/{tasks.length} confirmés</summary>
        {tasks.map((r,j) => <div key={r.key}>
          {tasks[j-1]?.index !== r.index && <h4>{INSTRUMENTS[r.index].name}</h4>}
          <div className="skill-row"><span>{r.label}</span><strong data-status={status(r.key)}>{SKILL_LABELS[status(r.key)]}</strong></div>
        </div>)}
      </details>;
    })}
  </section>;
});

export function GateSteps({ gate, keys, built }: { gate: number; keys: string[]; built: number[] }) {
  const first = (gate - 2) * 4;
  const needsSecond = keys.length === 2 && keys[0].split("/")[0] === keys[1].split("/")[0];
  const next = !built[first] ? first : needsSecond && !built[first + 1] ? first + 1 : null;
  return <div className="gate-steps">
    <p>Cycle {gate} : trois exercices différents du cycle {gate - 1}, dans au moins deux ateliers.</p>
    <ol>{["Réussir un exercice", "Réussir un autre type d’exercice", needsSecond ? "Réussir dans un autre atelier" : "Réussir un troisième type"].map((goal,i) =>
      <li key={i}>{keys[i] ? "✓ " + (workshopRoutes.find(r => r.key === keys[i])?.label ?? "Validé") : goal}</li>)}</ol>
    {next !== null && <p>Pour poursuivre, construisez « {INSTRUMENTS[next].name} ». En attendant, vous pouvez vous entraîner.</p>}
  </div>;
}
