import type { Topology as TopologyData, TopologyNode } from "@/scenarios/types";

export interface TopologyProps {
  topology: TopologyData;
}

const NODE_SIZE: Record<TopologyNode["kind"], { w: number; h: number; fill: string }> = {
  switch: { w: 70, h: 36, fill: "#1d4ed8" },
  router: { w: 70, h: 36, fill: "#7c3aed" },
  pc: { w: 60, h: 32, fill: "#0f766e" },
  server: { w: 60, h: 32, fill: "#b45309" },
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
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#94a3b8" strokeWidth={2} />
            {link.label ? (
              <text x={midX} y={midY - 4} fontSize={10} textAnchor="middle" fill="#475569">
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
                fill="#1e293b"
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
