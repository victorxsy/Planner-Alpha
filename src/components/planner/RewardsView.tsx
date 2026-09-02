import { Gift, Plus, ShoppingBag, Sparkles, Trash2, Trophy } from "lucide-react";
import { useState } from "react";
import type { RewardItem } from "./types";

type RewardsViewProps = {
  rewards: RewardItem[];
  score: number;
  onBuyReward: (rewardId: string) => void;
  onAddReward: (item: { name: string; points: number }) => void;
  onDeleteReward: (rewardId: string) => void;
};

export function RewardsView({
  rewards,
  score,
  onBuyReward,
  onAddReward,
  onDeleteReward,
}: RewardsViewProps) {
  const [name, setName] = useState("");
  const [points, setPoints] = useState("180");

  const submit = () => {
    const trimmedName = name.trim();
    const nextPoints = Number(points);

    if (!trimmedName || !Number.isFinite(nextPoints) || nextPoints <= 0) {
      return;
    }

    onAddReward({ name: trimmedName, points: nextPoints });
    setName("");
    setPoints("180");
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-amber-600">积分商城</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">让坚持变成可兑换的奖励</h1>
          <p className="mt-2 text-sm text-slate-500">兑换你想要的小奖励，也可以自定义新的激励项目。</p>
        </div>
        <div className="rounded-2xl bg-amber-50 px-5 py-4 text-right shadow-sm transition duration-200 hover:-translate-y-0.5">
          <p className="text-xs text-amber-700">当前可用积分</p>
          <p className="mt-1 flex items-center justify-end gap-2 text-3xl font-semibold text-slate-900">
            <Trophy className="text-amber-500" size={22} />
            {score}
            <span className="text-sm font-medium text-amber-600">XP</span>
          </p>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShoppingBag size={18} className="text-teal-600" />
            <h2 className="font-semibold text-slate-900">可兑换奖励</h2>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {rewards.map((reward) => {
              const affordable = score >= reward.points;
              return (
                <article
                  key={reward.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-amber-200 hover:bg-amber-50/70 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-medium text-slate-900">{reward.name}</h3>
                      <p className="mt-1 text-xs text-slate-400">兑换后给自己一点正反馈</p>
                    </div>
                    <Gift size={18} className="shrink-0 text-amber-500" />
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600">
                      {reward.points} XP
                    </span>
                    <button
                      type="button"
                      onClick={() => onBuyReward(reward.id)}
                      className={`rounded-xl px-4 py-2 text-sm font-medium transition duration-200 ${
                        affordable
                          ? "bg-slate-900 text-white hover:scale-[1.02] hover:bg-slate-700"
                          : "cursor-not-allowed bg-slate-200 text-slate-400"
                      }`}
                    >
                      兑换
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-teal-600" />
            <h2 className="font-semibold text-slate-900">自定义兑换项</h2>
          </div>
          <p className="mt-2 text-sm text-slate-500">自己定义奖励名称和所需积分，随时增删。</p>

          <div className="mt-5 space-y-3">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="奖励名称，例如：周末去看展"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            />
            <input
              value={points}
              onChange={(event) => setPoints(event.target.value)}
              inputMode="numeric"
              placeholder="所需积分"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-400 focus:ring-2 focus:ring-teal-100"
            />
            <button
              type="button"
              onClick={submit}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white transition duration-200 hover:-translate-y-0.5 hover:bg-teal-700"
            >
              <Plus size={16} />
              添加兑换项
            </button>
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
            {rewards.map((reward) => (
              <div
                key={`${reward.id}-manage`}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-3 transition duration-200 hover:bg-slate-100"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{reward.name}</p>
                  <p className="text-xs text-slate-400">{reward.points} XP</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteReward(reward.id)}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-rose-500"
                  title={`删除 ${reward.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </section>
      </section>
    </div>
  );
}
