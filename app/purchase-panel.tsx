import type { GameState } from "./save-state";
import { INSTRUMENTS } from "./game-economy";
import { WORKSHOP_MODULES } from "./game-balance";
import { formatNumber } from "./format-number";
import { production, REBUILD_CAP, reconstructionPlan, reservedBalance } from "./economy-state";

export type Plan = ReturnType<typeof reconstructionPlan>;

export function PurchasePanel({ game, onReserve, onPlan }: {
  game: GameState; onReserve: (n: number) => void; onPlan: (plan: Plan) => void;
}) {
  const target = game.instruments.findIndex(n => !n);
  const known = game.archivedUnits.some((n,i) => n > game.instruments[i] && game.instruments[i] < REBUILD_CAP);
  if (!known && !game.protocols[7] && !game.protocols[8] && !game.purchaseHistory.length) return null;
  const plan = known ? reconstructionPlan(game) : null;
  return <details className="purchase-panel">
    <summary>Reconstruction et achats automatiques</summary>
    {target >= 0 && <>
      <label>Réserve pour « {INSTRUMENTS[target].name} »
        <select value={game.reservePercent} onChange={e => onReserve(Number(e.target.value))}>
          {[0,20,50,100].map(n => <option key={n} value={n}>{n} %</option>)}
        </select>
      </label>
      <p>{formatNumber(Number(reservedBalance(game)))} coordonnées protégées pour la prochaine unité. La réserve ne limite pas vos achats individuels.</p>
    </>}
    {plan && <>
      <p>Racheter les unités perdues au dernier changement de base, dans l’ordre des ateliers et jusqu’au niveau {REBUILD_CAP}. Les modules restent à part.</p>
      <button type="button" disabled={!plan.count} onClick={() => onPlan(plan)}>
        {plan.count ? "Voir le lot · " + formatNumber(Number(plan.cost)) + " coord." : "Pas encore de lot abordable"}
      </button>
    </>}
    <p>Les automatismes s’activent dans l’Atlas. Au maximum un achat par seconde, limité à 10 % du solde.</p>
    {game.purchaseHistory.length > 0 && <>
      <h3>Derniers achats groupés ou automatiques</h3>
      <ol>{game.purchaseHistory.map(({kind,index,count,cost}, i) =>
        <li key={i}>
          <span>{kind === "rebuild" ? "Reconstruction · " + count + " unités" :
            INSTRUMENTS[index].name + " · " + (kind === "module" ? WORKSHOP_MODULES[count-1]?.name : "+" + count)}</span>
          <strong>−{formatNumber(Number(cost))}</strong>
        </li>)}</ol>
    </>}
  </details>;
}

export function RebuildDialog({ game, plan, close, confirm }: {
  game: GameState; plan: Plan; close: () => void; confirm: () => void;
}) {
  return <div className="modal-backdrop" role="presentation">
    <section className="confirm-modal rebuild-dialog" role="dialog" aria-modal="true" aria-labelledby="rebuild-title">
      <h2 id="rebuild-title">Reconstruire {plan.count} unité{plan.count > 1 ? "s" : ""} ?</h2>
      <p>Production hors bonus temporaire : {formatNumber(production(game))}/s → {formatNumber(plan.rate)}/s</p>
      <ol>{plan.lines.map(line =>
        <li key={line.index}>
          <span>{INSTRUMENTS[line.index].name} · +{line.count}</span>
          <strong>{formatNumber(Number(line.cost))}</strong>
        </li>)}</ol>
      <p>Total : <strong>{plan.cost.toLocaleString("fr-FR")} coordonnées</strong></p>
      <p>Après achat : {formatNumber(Number(BigInt(game.coordinatesWhole)-plan.cost) + game.coordinatesFraction)} coordonnées.</p>
      <div>
        <button type="button" onClick={close}>Annuler</button>
        <button type="button" onClick={confirm}>Confirmer l’achat</button>
      </div>
    </section>
  </div>;
}
