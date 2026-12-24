"use client";

import {
  Bar,
  BarChart,
  LabelList,
  Rectangle,
  Tooltip,
  XAxis,
  YAxis,
  type BarShapeProps,
  type TooltipContentProps,
} from "recharts";
import { categoryTotals } from "@/lib/billing";
import { won } from "@/lib/format";
import type { Subscription } from "@/lib/types";

type Row = ReturnType<typeof categoryTotals>[number];

// 분야별로 한 달에 얼마를 쓰는지 보여주는 막대그래프
export default function CategoryChart({
  subs,
  usdRate,
}: {
  subs: Subscription[];
  usdRate: number;
}) {
  const rows = categoryTotals(subs, usdRate);

  return (
    <BarChart
      responsive
      data={rows}
      layout="vertical"
      barSize={20}
      margin={{ top: 0, right: 96, bottom: 0, left: 0 }}
      style={{ width: "100%", height: rows.length * 44 }}
    >
      <XAxis type="number" hide />
      <YAxis
        type="category"
        dataKey="category"
        width={76}
        axisLine={false}
        tickLine={false}
        tick={{ fill: "var(--ink)", fontSize: 15 }}
      />
      <Tooltip cursor={{ fill: "var(--wash)" }} content={ChartTip} />
      <Bar dataKey="keep" stackId="month" fill="var(--ink)" shape={KeepBar} />
      <Bar
        dataKey="candidate"
        stackId="month"
        fill="var(--marker-bar)"
        shape={CandidateBar}
      >
        <LabelList
          dataKey="total"
          position="right"
          formatter={(total) => won(Number(total))}
          style={{ fill: "var(--ink)", fontSize: 15, fontWeight: 500 }}
        />
      </Bar>
    </BarChart>
  );
}

// 계속 쓸 구독 막대. 뒤에 해지 후보가 이어지지 않으면 끝을 둥글게 한다.
function KeepBar(props: BarShapeProps) {
  const row: Row = props.payload;
  return <Rectangle {...props} radius={row.candidate > 0 ? 0 : [0, 4, 4, 0]} />;
}

// 해지 후보 막대. 앞 막대와 2px 띄우고 끝을 둥글게 한다.
function CandidateBar(props: BarShapeProps) {
  const row: Row = props.payload;
  const gap = row.keep > 0 ? 2 : 0;
  return (
    <Rectangle
      {...props}
      x={props.x + gap}
      width={Math.max(props.width - gap, 0)}
      radius={[0, 4, 4, 0]}
    />
  );
}

// 막대에 마우스를 올리면 뜨는 설명
function ChartTip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as Row | undefined;
  if (!active || !row) return null;

  return (
    <div className="rounded-lg bg-ink px-3 py-2 text-sm text-paper">
      <p className="font-medium">{won(row.total)}</p>
      <p>{row.category}</p>
      {row.candidate > 0 && <p>그중 해지 후보 {won(row.candidate)}</p>}
    </div>
  );
}
