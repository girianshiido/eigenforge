import { useEffect, useRef, useState } from "react";
import { sound } from "./sound";
import MathExpression from "./math-expression";
import { useDialogFocus } from "./use-dialog-focus";
import type { Session } from "./study";

const titles = { review: "Révision", advanced: "Approfondissement", final: "Épreuve finale" };

export function StudyDialog({ session, close, record }: {
  session: Session;
  close: () => void;
  record: (step: number, answers: number[]) => void;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const dialog = useRef<HTMLElement>(null);
  const { questions, kind } = session;
  const q = questions[step];
  const last = step === questions.length - 1;
  const answered = answers.length > step;
  const score = answers.filter((a,i) => questions[i].choices[a].correct).length;
  useDialogFocus("study", close);
  useEffect(() => {
    const target = dialog.current?.querySelector<HTMLElement>(answered ? ".correction" : "h2");
    target?.focus({ preventScroll: true });
    if (answered) target?.scrollIntoView({ block: "nearest" });
    else dialog.current?.scrollTo(0,0);
  }, [answered, step]);
  function choose(i: number) {
    if (answered) return;
    const updated = [...answers, i];
    const correct = q.choices[i].correct;
    sound.play(!correct ? "wrong" : last && updated.every((a,n) => questions[n].choices[a].correct) && updated.length >= 3 ? "streak" : "correct");
    setAnswers(updated);
    record(step, updated);
  }

  return <div className="modal-backdrop" role="presentation">
    <section className="question-modal study-dialog" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="study-title">
      <div className="question-topline">
        <p>{titles[kind]} · {step + 1}/{questions.length}</p>
        <div className="question-actions"><button type="button" onClick={close}>Quitter</button></div>
      </div>
      <h2 tabIndex={-1} id="study-title"><MathExpression text={q.prompt} /></h2>
      {q.formula && <div className="formula-card"><MathExpression text={q.formula} /></div>}
      <div className="answer-grid">
        {q.choices.map((c,i) => <button type="button" key={step+"-"+i} disabled={answered}
          className={!answered ? "" : c.correct ? "correct" : answers[step] === i ? "wrong" : ""}
          onClick={() => choose(i)}>
          <span>{String.fromCharCode(65+i)}</span><strong><MathExpression text={c.text}/></strong>
        </button>)}
      </div>
      {answered && <div tabIndex={-1} className={"correction " + (q.choices[answers[step]].correct ? "success" : "error")}>
        <strong>{q.choices[answers[step]].correct ? "Bonne réponse" : "À reprendre"} · {score}/{answers.length}</strong>
        <div className="correction-block">
          <p>Réponse : <MathExpression text={q.choices.find(c => c.correct)!.text} /></p>
          <p><MathExpression text={q.explanation} /></p>
        </div>
        {last && kind === "final" && <p>{score === questions.length ? "Épreuve réussie" : "À retravailler : " +
          ["symétrie", "base propre orthonormée", "positivité"].filter((_,i) => !questions[i].choices[answers[i]].correct).join(", ")}.</p>}
        <div className="question-actions">
          <button type="button" onClick={last ? close : () => setStep(step+1)}>{last ? "Retour au bilan" : "Suite"}</button>
        </div>
      </div>}
    </section>
  </div>;
}
