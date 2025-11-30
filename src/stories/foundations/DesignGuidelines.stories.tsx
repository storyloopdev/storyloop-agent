import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { Stack, Inline } from '@/components/layout'
import { Heading, Text } from '@/components/typography'
import { Button } from '@/components/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/card'
import { Input } from '@/components/input'
import { Switch } from '@/components/switch'
import { InfoBox } from '@/components/info-box'

/**
 * Design Guidelines - Inspired by Vercel
 *
 * Core principles:
 * 1. Generous whitespace - Let content breathe
 * 2. Subtle depth - Use shadows, not borders
 * 3. Clear hierarchy - Typography scale with purpose
 * 4. Brand character - Blue-purple accent adds personality
 * 5. Reduce noise - Fewer borders, cleaner interfaces
 */

const meta = {
  title: 'Foundations/Design Guidelines',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
# Storyloop Design System

Our design system is inspired by Vercel's deliberate, polished aesthetic.
Every decision is intentional - from color choices to spacing to depth.

## Core Principles

1. **Generous Whitespace** - Let content breathe. Cramped UIs feel cheap.
2. **Subtle Depth** - Use shadows instead of borders for visual hierarchy.
3. **Clear Typography** - Each level serves a purpose. Never shrink below readable sizes.
4. **Brand Character** - Our blue-purple accent adds personality without overwhelming.
5. **Reduce Noise** - Fewer borders = cleaner interfaces. Use background colors instead.
        `,
      },
    },
  },
  tags: ['autodocs'],
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

export const Spacing: Story = {
  render: () => (
    <Stack gap={8}>
      <div>
        <Heading level="section" className="mb-4">
          Spacing Philosophy
        </Heading>
        <Text className="mb-6">
          Generous padding creates a premium feel. Cramped interfaces feel rushed and cheap.
        </Text>

        <div className="grid grid-cols-2 gap-6">
          {/* Bad example */}
          <div>
            <div className="text-sm font-medium text-red-600 mb-2">Avoid: Cramped</div>
            <div className="rounded-lg border p-2 space-y-1">
              <div className="flex items-center justify-between gap-2 rounded border px-2 py-1">
                <div>
                  <div className="text-xs font-medium">Setting</div>
                  <div className="text-[10px] text-muted-foreground">Description</div>
                </div>
                <Switch checked={true} />
              </div>
              <div className="flex items-center justify-between gap-2 rounded border px-2 py-1">
                <div>
                  <div className="text-xs font-medium">Another Setting</div>
                  <div className="text-[10px] text-muted-foreground">Description</div>
                </div>
                <Switch checked={false} />
              </div>
            </div>
          </div>

          {/* Good example */}
          <div>
            <div className="text-sm font-medium text-emerald-600 mb-2">Better: Spacious</div>
            <div className="rounded-lg border shadow-sm p-4 space-y-2">
              <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/40 px-3 py-2.5">
                <div>
                  <div className="text-sm font-medium">Setting</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Description text here</div>
                </div>
                <Switch checked={true} />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg bg-muted/40 px-3 py-2.5">
                <div>
                  <div className="text-sm font-medium">Another Setting</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Description text here</div>
                </div>
                <Switch checked={false} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </Stack>
  ),
}

export const DepthAndShadows: Story = {
  render: () => (
    <Stack gap={8}>
      <div>
        <Heading level="section" className="mb-4">
          Depth Through Shadows
        </Heading>
        <Text className="mb-6">
          Use subtle shadows to create hierarchy. Reserve borders for interactive elements or clear boundaries.
        </Text>

        <div className="grid grid-cols-2 gap-6">
          {/* Border-heavy */}
          <div>
            <div className="text-sm font-medium text-red-600 mb-2">Avoid: Border-heavy</div>
            <div className="space-y-2">
              <div className="rounded-lg border p-4">
                <div className="rounded border p-3">
                  <div className="rounded border p-2 text-sm">
                    Too many borders create visual noise
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Shadow-based */}
          <div>
            <div className="text-sm font-medium text-emerald-600 mb-2">Better: Shadow-based</div>
            <div className="space-y-2">
              <div className="rounded-lg border shadow-sm p-4">
                <div className="rounded-lg bg-muted/40 p-3">
                  <div className="rounded-lg bg-background shadow-sm p-2 text-sm">
                    Shadows + backgrounds = clean depth
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <Heading level="card" className="mb-3">
          Shadow Scale
        </Heading>
        <Inline gap={4}>
          <div className="p-4 rounded-lg border shadow-sm text-center text-sm">shadow-sm</div>
          <div className="p-4 rounded-lg border shadow-md text-center text-sm">shadow-md</div>
          <div className="p-4 rounded-lg border shadow-lg text-center text-sm">shadow-lg</div>
        </Inline>
      </div>
    </Stack>
  ),
}

export const TypographyHierarchy: Story = {
  render: () => (
    <Stack gap={8}>
      <div>
        <Heading level="section" className="mb-4">
          Typography Scale
        </Heading>
        <Text className="mb-6">
          Clear hierarchy guides the eye. Each size has a purpose - never shrink text below readable sizes.
        </Text>

        <Card className="max-w-lg">
          <CardHeader>
            <div className="text-2xl font-semibold tracking-tight">Page Title (2xl - 24px)</div>
            <Text className="text-sm text-muted-foreground">Used once per page</Text>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-xl font-semibold tracking-tight">Section Title (xl - 20px)</div>
              <Text className="text-sm text-muted-foreground">Major content divisions</Text>
            </div>
            <div>
              <div className="text-lg font-semibold tracking-tight">Card Title (lg - 18px)</div>
              <Text className="text-sm text-muted-foreground">Card headers, subsections</Text>
            </div>
            <div>
              <div className="text-base font-semibold">Subsection (base - 16px)</div>
              <Text className="text-sm text-muted-foreground">Minor headings</Text>
            </div>
            <div>
              <div className="text-sm font-medium">Label (sm - 14px)</div>
              <Text className="text-sm text-muted-foreground">Form labels, settings</Text>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Help text (xs - 12px)</div>
              <Text className="text-sm text-muted-foreground">Descriptions, captions</Text>
            </div>
          </CardContent>
        </Card>
      </div>
    </Stack>
  ),
}

export const CardPatterns: Story = {
  render: () => (
    <Stack gap={8}>
      <div>
        <Heading level="section" className="mb-4">
          Card Patterns
        </Heading>
        <Text className="mb-6">
          Cards are our primary container. Use shadows for depth, not excessive borders.
        </Text>

        <div className="grid grid-cols-2 gap-6 max-w-2xl">
          {/* Worker Card Pattern */}
          <div>
            <div className="text-sm font-medium mb-2">Worker Card</div>
            <div className="rounded-lg border shadow-sm hover:shadow-md transition-all bg-card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-base font-medium">Worker Name</div>
                  <div className="text-sm text-muted-foreground mt-0.5">Description text</div>
                </div>
                <Switch checked={true} />
              </div>
            </div>
          </div>

          {/* Settings Card Pattern */}
          <div>
            <div className="text-sm font-medium mb-2">Settings Card</div>
            <Card>
              <CardContent className="pt-4">
                <CardTitle className="text-base">Setting Name</CardTitle>
                <CardDescription>Configure this feature</CardDescription>
              </CardContent>
              <CardFooter>
                <Button size="sm">Save</Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </Stack>
  ),
}

export const InteractiveStates: Story = {
  render: () => (
    <Stack gap={8}>
      <div>
        <Heading level="section" className="mb-4">
          Interactive States
        </Heading>
        <Text className="mb-6">
          Focus rings use our brand color. Hover states add depth, not just color change.
        </Text>

        <div className="space-y-6 max-w-md">
          <div>
            <div className="text-sm font-medium mb-2">Input Focus</div>
            <Input placeholder="Click to see brand focus ring" />
          </div>

          <div>
            <div className="text-sm font-medium mb-2">Button Hover</div>
            <Text className="text-sm text-muted-foreground mb-2">
              Notice the shadow intensifies on hover
            </Text>
            <Inline gap={3}>
              <Button>Hover me</Button>
              <Button variant="outline">Outline</Button>
            </Inline>
          </div>

          <div>
            <div className="text-sm font-medium mb-2">Switch States</div>
            <Inline gap={4}>
              <Switch checked={false} />
              <Switch checked={true} />
            </Inline>
          </div>
        </div>
      </div>
    </Stack>
  ),
}

export const DoAndDont: Story = {
  render: () => (
    <Stack gap={8}>
      <div>
        <Heading level="section" className="mb-4">
          Quick Reference
        </Heading>

        <div className="grid grid-cols-2 gap-6">
          <InfoBox variant="success" title="Do">
            <ul className="text-sm space-y-1.5 mt-2">
              <li>Use brand color for primary actions</li>
              <li>Use shadows for depth hierarchy</li>
              <li>Use generous padding (px-4 py-3+)</li>
              <li>Use semantic color tokens</li>
              <li>Use rounded-lg for cards</li>
              <li>Use subtle backgrounds instead of borders</li>
              <li>Let content breathe with whitespace</li>
            </ul>
          </InfoBox>

          <InfoBox variant="error" title="Don't">
            <ul className="text-sm space-y-1.5 mt-2">
              <li>Nest borders within borders</li>
              <li>Use tiny text (below 12px)</li>
              <li>Cram controls together</li>
              <li>Hardcode neutral-500/600 colors</li>
              <li>Skip hover/focus states</li>
              <li>Use status colors decoratively</li>
              <li>Add borders to everything</li>
            </ul>
          </InfoBox>
        </div>
      </div>
    </Stack>
  ),
}
