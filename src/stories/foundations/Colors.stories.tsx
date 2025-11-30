import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Stack, Inline } from '@/components/layout'
import { Heading } from '@/components/typography'

/**
 * Color System documentation
 *
 * Our color system is built on OKLCH for perceptually uniform colors.
 * Brand accent is a blue-purple that adds character while maintaining professionalism.
 */

const ColorSwatch = ({
  name,
  cssVar,
  className,
  textClass = 'text-foreground',
}: {
  name: string
  cssVar: string
  className: string
  textClass?: string
}) => (
  <div className="flex items-center gap-3">
    <div className={`w-12 h-12 rounded-lg shadow-sm border ${className}`} />
    <div>
      <div className={`text-sm font-medium ${textClass}`}>{name}</div>
      <code className="text-xs text-muted-foreground">{cssVar}</code>
    </div>
  </div>
)

const meta = {
  title: 'Foundations/Colors',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Our color system uses OKLCH color space for perceptually uniform colors.
The brand accent (blue-purple) adds personality while status colors provide clear feedback.

**Design Principles:**
- Use semantic color tokens (not hardcoded values)
- Brand colors for primary actions
- Neutral backgrounds for content areas
- Status colors only for meaningful feedback
        `,
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const BrandColors: Story = {
  render: () => (
    <Stack gap={6}>
      <div>
        <Heading level="card" className="mb-4">
          Brand Accent
        </Heading>
        <div className="text-sm text-muted-foreground mb-4">
          Our signature blue-purple accent. Use for primary CTAs, focus rings, and interactive elements.
        </div>
        <Stack gap={3}>
          <ColorSwatch
            name="Brand"
            cssVar="--brand"
            className="bg-brand"
          />
          <ColorSwatch
            name="Brand Hover"
            cssVar="--brand-hover"
            className="bg-brand-hover"
          />
          <ColorSwatch
            name="Brand Muted"
            cssVar="--brand-muted"
            className="bg-brand-muted"
          />
          <ColorSwatch
            name="Brand Ring"
            cssVar="--brand-ring"
            className="bg-brand-ring"
          />
        </Stack>
      </div>
    </Stack>
  ),
}

export const StatusColors: Story = {
  render: () => (
    <Stack gap={6}>
      <div>
        <Heading level="card" className="mb-4">
          Status Colors
        </Heading>
        <div className="text-sm text-muted-foreground mb-4">
          Semantic colors for feedback and state indication. Used in badges, alerts, and status indicators.
        </div>
        <div className="grid grid-cols-2 gap-6">
          <Stack gap={3}>
            <div className="text-sm font-medium">Success (Emerald)</div>
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200">
              <div className="text-emerald-700 text-sm">Healthy, connected, successful</div>
            </div>
          </Stack>
          <Stack gap={3}>
            <div className="text-sm font-medium">Warning (Amber)</div>
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
              <div className="text-amber-700 text-sm">Attention needed, expiring</div>
            </div>
          </Stack>
          <Stack gap={3}>
            <div className="text-sm font-medium">Error (Red)</div>
            <div className="p-4 rounded-lg bg-red-50 border border-red-200">
              <div className="text-red-700 text-sm">Failed, disconnected, error</div>
            </div>
          </Stack>
          <Stack gap={3}>
            <div className="text-sm font-medium">Info (Blue)</div>
            <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
              <div className="text-blue-700 text-sm">Information, tips, guidance</div>
            </div>
          </Stack>
        </div>
      </div>
    </Stack>
  ),
}

export const NeutralScale: Story = {
  render: () => (
    <Stack gap={6}>
      <div>
        <Heading level="card" className="mb-4">
          Neutral Scale
        </Heading>
        <div className="text-sm text-muted-foreground mb-4">
          Based on zinc. Used for backgrounds, borders, and text hierarchy.
        </div>
        <Inline gap={2} wrap>
          {[50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((shade) => (
            <div key={shade} className="text-center">
              <div
                className={`w-16 h-16 rounded-lg shadow-sm border border-border bg-neutral-${shade}`}
                style={{ backgroundColor: `rgb(var(--tw-color-neutral-${shade}))` }}
              />
              <div className="text-xs text-muted-foreground mt-1">{shade}</div>
            </div>
          ))}
        </Inline>
      </div>
    </Stack>
  ),
}

export const SemanticTokens: Story = {
  render: () => (
    <Stack gap={6}>
      <div>
        <Heading level="card" className="mb-4">
          Semantic Tokens
        </Heading>
        <div className="text-sm text-muted-foreground mb-4">
          Always use semantic tokens instead of hardcoded neutral values.
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Stack gap={3}>
            <div className="text-sm font-medium">Backgrounds</div>
            <div className="space-y-2">
              <div className="p-3 rounded-lg bg-background border text-sm">bg-background</div>
              <div className="p-3 rounded-lg bg-card border text-sm">bg-card</div>
              <div className="p-3 rounded-lg bg-muted border text-sm">bg-muted</div>
            </div>
          </Stack>
          <Stack gap={3}>
            <div className="text-sm font-medium">Text</div>
            <div className="space-y-2">
              <div className="p-3 rounded-lg border text-foreground text-sm">text-foreground</div>
              <div className="p-3 rounded-lg border text-muted-foreground text-sm">text-muted-foreground</div>
            </div>
          </Stack>
        </div>
      </div>
    </Stack>
  ),
}

export const UsageGuidelines: Story = {
  render: () => (
    <Stack gap={6}>
      <div>
        <Heading level="card" className="mb-4">
          Usage Guidelines
        </Heading>
        <div className="prose prose-sm max-w-none">
          <div className="grid grid-cols-2 gap-6">
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200">
              <div className="text-emerald-800 font-medium mb-2">Do</div>
              <ul className="text-emerald-700 text-sm space-y-1 list-disc list-inside">
                <li>Use brand color for primary buttons</li>
                <li>Use semantic tokens for text colors</li>
                <li>Use status colors for meaningful feedback</li>
                <li>Use subtle shadows for depth (shadow-sm, shadow-md)</li>
                <li>Use muted backgrounds instead of borders</li>
              </ul>
            </div>
            <div className="p-4 rounded-lg bg-red-50 border border-red-200">
              <div className="text-red-800 font-medium mb-2">Don't</div>
              <ul className="text-red-700 text-sm space-y-1 list-disc list-inside">
                <li>Hardcode neutral-500, neutral-600, etc.</li>
                <li>Use borders everywhere (creates visual noise)</li>
                <li>Mix OKLCH with hex/rgb values</li>
                <li>Use status colors decoratively</li>
                <li>Use shadows on every element</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Stack>
  ),
}
