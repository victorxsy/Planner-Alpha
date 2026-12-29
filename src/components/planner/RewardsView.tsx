import { Trash2, Gift } from "lucide-react";
import type { RewardItem } from "./types";
export function RewardsView({
  score,
  rewards,
  buy,
  remove,
}: {
  score: number;
  rewards: RewardItem[];
  buy: (r: RewardItem) => void;
  remove: (r: RewardItem) => void;
}) {
  return (
    <section>
      <h2>
        <Gift />
        可用积分 · {score} XP
      </h2>
      {rewards.map((r) => (
        <div className="row" key={r.id}>
          <div className="grow">
            {r.name}
            <small>{r.points} XP</small>
          </div>
          <button
            className="primary"
            disabled={score < r.points}
            onClick={() => buy(r)}
          >
            {score < r.points ? "还差 " + (r.points - score) + " XP" : "兑换"}
          </button>
          <button
            className="icon remove"
            aria-label={"删除 " + r.name}
            onClick={() => remove(r)}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      <p className="empty">
        演示奖励保存在本机，登录后使用独立云端清单。兑换前会再次确认。
      </p>
    </section>
  );
}
