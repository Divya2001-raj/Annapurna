import { Database, ShieldCheck, BookOpen, Lock } from 'lucide-react';
import type { AssistantMode } from '../types/annapurna';

interface McpArchitecturePanelProps {
  compact?: boolean;
  mode?: AssistantMode;
}

const ARCHITECTURE_LAYERS = [
  {
    id: 'bigquery-mcp',
    icon: Database,
    title: 'BigQuery Remote MCP',
    tag: 'execute_sql_readonly',
    accent: 'text-[#1F5136]',
    description:
      'Read-only meal discovery over the sanitized public view (annapurna_public.meals_catalog_public). Zero access to private chef addresses, door numbers, or contacts.',
  },
  {
    id: 'place-order-tool',
    icon: ShieldCheck,
    title: 'Deterministic Order Tool',
    tag: 'place_order',
    accent: 'text-[#B84A27]',
    description:
      'Policy-checked order placement validates quantity (1–5 inclusive), available stock, and plastic_free_packaging: true outside the LLM’s free-form text.',
  },
  {
    id: 'dev-knowledge-mcp',
    icon: BookOpen,
    title: 'Developer Knowledge Remote MCP',
    tag: 'google-cloud-developer + AGENTS.md',
    accent: 'text-[#8F5B09]',
    description:
      'Grounds Cloud Run (asia-south1, scale-to-zero) deployment steps, IAM least-privilege roles, and API usage in live Google Cloud documentation.',
  },
];

export function McpArchitecturePanel({ compact = false, mode }: McpArchitecturePanelProps) {
  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            className={
              compact
                ? 'font-sans text-sm font-semibold text-[#1F1D1A]'
                : 'font-display text-2xl font-semibold text-[#1F1D1A]'
            }
          >
            Architecture / MCP
          </h2>
          {!compact && (
            <p className="mt-1 text-sm text-[#726A60]">
              How Annapurna separates public meal discovery, deterministic ordering, and chef privacy.
            </p>
          )}
        </div>

        {mode && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#565048]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
            {mode === 'server'
              ? 'Live MCP / Server Mode'
              : mode === 'checking'
                ? 'Checking server mode'
                : 'Local Catalog Fallback'}
          </span>
        )}
      </div>

      <div
        className={
          compact
            ? 'space-y-2.5'
            : 'grid grid-cols-1 gap-4 md:grid-cols-3'
        }
      >
        {ARCHITECTURE_LAYERS.map((layer) => {
          const Icon = layer.icon;
          return (
            <div
              key={layer.id}
              className={`rounded-2xl border border-[#E6DFD4] bg-white ${
                compact ? 'p-3.5' : 'p-5'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 shrink-0 ${layer.accent}`} />
                <h3 className="font-sans text-sm font-semibold text-[#1F1D1A]">
                  {layer.title}
                </h3>
              </div>
              <p className="mt-1.5 font-mono text-[11px] font-medium text-[#726A60]">
                {layer.tag}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#565048]">
                {layer.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
