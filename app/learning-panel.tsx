import { memo } from "react";
import { INSTRUMENTS, WORKSHOP_CYCLES } from "./game-economy";
import { routes, workshopRoutes, type Route } from "./adaptive-practice";
import { SKILL_LABELS, type PracticeHistory } from "./question-review";
import { advanced } from "./workshop-exercises/advanced";
import { advancedQuestion, finalSession, report, reviewGroups, reviewSession, type Session } from "./study";

type Props = {
  history: PracticeHistory;
  highest: number;
  solved: string[];
  best: number | null;
  start: (session: Session) => void;
};

export const LearningPanel = memo(function LearningPanel({ history, highest, solved, best, start }: Props) {
  const available = workshopRoutes.filter(r => r.index <= highest);
  const status = (key: string) => history.skills[key]?.status ?? "unseen";
  const reviews = routes.filter(r => !r.workshop && r.index <= highest && status(r.key) === "review");
  const { succeeded, confirmed, total } = report(history, available);
  const complete = highest === INSTRUMENTS.length - 1;
  const deepen = (indices: number[]) => start({ kind: "advanced", questions: indices.map(advancedQuestion) });
  const practice = (tasks: Route[]) => start(reviewSession(history, tasks));
  const buttons = (tasks: Route[]) => reviewGroups(history, tasks).map(({ label, pool }) =>
    <button type="button" key={label} onClick={() => practice(pool)}>{label} · {pool.length}</button>);

  return <section className="learning-panel">
    <h3>{complete ? "Réseau achevé" : "Bilan du réseau"} · {highest + 1}/{INSTRUMENTS.length} ateliers</h3>
    <div className="study-stats">
      <div><strong>{succeeded}/{workshopRoutes.length}</strong>Tâches réussies</div>
      <div><strong>{confirmed}/{workshopRoutes.length}</strong>Tâches confirmées</div>
      <div><strong>{solved.length}/{INSTRUMENTS.length}</strong>Défis réussis</div>
    </div>
    {confirmed === workshopRoutes.length && <h4>Parcours mathématique validé</h4>}
    {complete && <div className="study-final">
      <h4>Épreuve finale · Synthèse spectrale</h4>
      <p>Trois étapes sur une même matrice. Épreuve facultative et rejouable.{best !== null && " Meilleur score : " + best + "/3."}</p>
      <button type="button" onClick={() => start(finalSession())}>{best === null ? "Passer l’épreuve" : "Rejouer l’épreuve"}</button>
    </div>}
    {!total && !reviews.length ? <p>Construisez votre premier atelier pour suivre ses cinq exercices.</p> : <>
      <h4>Révisions ciblées</h4>
      <p>Jusqu’à cinq questions par séance. Seul le bilan évolue : aucun gain, aucune anomalie consommée.</p>
      <div className="learning-counts">{buttons(available)}
        {!!reviews.length && <button type="button" onClick={() => practice(reviews)}>Erreurs transversales · {reviews.length}</button>}
      </div>
      <p>Pour valider le parcours, confirmez chaque tâche sur une autre variante après cinq autres réponses (30 pour un rappel de cours). Une erreur remet la tâche en révision. Les défis sont facultatifs.</p>
    </>}
    {WORKSHOP_CYCLES.map((cycle, i) => {
      const tasks = available.filter(r => Math.floor(r.index / 4) === i);
      if (!tasks.length) return null;
      const stats = report(history, tasks);
      const indices = [...new Set(tasks.map(r => r.index))];
      return <details key={cycle.title}>
        <summary>{i + 1} · {cycle.title} — {stats.succeeded}/{stats.total} réussies · {stats.confirmed} confirmées</summary>
        <div className="learning-counts">{buttons(tasks)}
          <button type="button" onClick={() => deepen(indices)}>Défis du cycle · {indices.length}</button>
        </div>
        {indices.map(index => {
          const w = INSTRUMENTS[index];
          return <div key={w.id}>
            <h4>{w.name}</h4>
            {tasks.filter(r => r.index === index).map(r =>
              <button type="button" className="skill-row" key={r.key} onClick={() => practice([r])}>
                <span>{r.label}</span><strong data-status={status(r.key)}>{SKILL_LABELS[status(r.key)]}</strong>
              </button>)}
            <button type="button" className="skill-row deep-task" onClick={() => deepen([index])}>
              <span>Défi · {advanced[w.id].label}</span><strong>{solved.includes(w.id) ? "✓ Réussi" : "Essayer"}</strong>
            </button>
          </div>;
        })}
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
