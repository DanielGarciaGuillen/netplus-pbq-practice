import type { Topology as TopologyData, TopologyNode } from "@/scenarios/types";

export interface TopologyProps {
  topology: TopologyData;
}

const NODE_SIZE: Record<TopologyNode["kind"], { w: number; h: number; fill: string }> = {
  switch: { w: 70, h: 36, fill: "#2563eb" },
  router: { w: 70, h: 36, fill: "#9333ea" },
  pc: { w: 60, h: 32, fill: "#0d9488" },
  server: { w: 60, h: 32, fill: "#d97706" },
};

function nodeCenter(node: TopologyNode): { x: number; y: number } {
  const { w, h } = NODE_SIZE[node.kind];
  return { x: node.x + w / 2, y: node.y + h / 2 };
}

export function Topology({ topology }: TopologyProps) {
  const byId = new Map(topology.nodes.map((n) => [n.id, n]));
  const maxX = Math.max(...topology.nodes.map((n) => n.x + NODE_SIZE[n.kind].w), 400);
  const maxY = Math.max(...topology.nodes.map((n) => n.y + NODE_SIZE[n.kind].h), 260);

  return (
    <svg
      role="img"
      aria-label="Network topology diagram"
      viewBox={`0 0 ${maxX + 20} ${maxY + 20}`}
      className="h-full w-full"
    >
      {topology.links.map((link) => {
        const from = byId.get(link.from);
        const to = byId.get(link.to);
        if (!from || !to) return null;
        const a = nodeCenter(from);
        const b = nodeCenter(to);
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        return (
          <g key={`${link.from}-${link.to}`}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              strokeWidth={2}
              className="stroke-slate-400 dark:stroke-slate-600"
            />
            {link.label ? (
              <text
                x={midX}
                y={midY - 4}
                fontSize={10}
                textAnchor="middle"
                className="fill-slate-600 dark:fill-slate-400"
              >
                {link.label}
              </text>
            ) : null}
          </g>
        );
      })}
      {topology.nodes.map((node) => {
        const size = NODE_SIZE[node.kind];
        return (
          <g key={node.id}>
            <rect x={node.x} y={node.y} width={size.w} height={size.h} rx={6} fill={size.fill} />
            {node.label.split("\n").map((line, i) => (
              <text
                key={i}
                x={node.x + size.w / 2}
                y={node.y + size.h + 14 + i * 12}
                fontSize={11}
                textAnchor="middle"
                className="fill-slate-800 dark:fill-slate-200"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
