/**
 * FAQSection - Client Component
 *
 * Must be client: uses useState for accordion open/close state in FAQItem.
 */
'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@shared/utils'

const faqs = [
  {
    question: 'Does it write back to Azure DevOps?',
    answer:
      'AI suggestions require team approval before applying. Once a suggestion reaches consensus (multiple YES votes), it can be applied back to your Azure DevOps work items.',
  },
  {
    question: 'How does AI scoring work?',
    answer:
      'You define the rules. Choose which fields to review and write your own quality criteria. We provide some starter rules to get you going, but you\'re in control.',
  },
  {
    question: 'Can I configure what "good" looks like?',
    answer:
      'Absolutely. Customise quality rules for your workspace. Define what makes a good title, description, or acceptance criteria based on your team\'s standards.',
  },
  {
    question: 'Is my data secure?',
    answer:
      'Your PAT tokens are encrypted at rest. Each workspace is isolated. Work item data is fetched on-demand and not stored.',
  },
  {
    question: 'What Azure DevOps permissions are needed?',
    answer:
      'Work Items: Read and Write. We read your work items for review, and write access is needed to apply approved suggestions back to Azure DevOps.',
  },
  {
    question: 'What happens after the trial?',
    answer:
      '7 days free, then $49/month per workspace. Cancel anytime. No credit card required to start.',
  },
]

function FAQItem({
  question,
  answer,
}: {
  question: string
  answer: string
}) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="border-b border-border/50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between py-5 text-left"
      >
        <span className="font-medium text-foreground">{question}</span>
        <ChevronDown
          className={cn(
            'size-5 text-muted-foreground transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
        />
      </button>
      <div
        className={cn(
          'grid transition-all duration-200',
          isOpen ? 'grid-rows-[1fr] pb-5' : 'grid-rows-[0fr]'
        )}
      >
        <div className="overflow-hidden">
          <p className="text-muted-foreground">{answer}</p>
        </div>
      </div>
    </div>
  )
}

export function FAQSection() {
  return (
    <section className="border-t border-border/40 bg-muted/30">
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
        {/* Header */}
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Everything you need to know
          </p>
        </div>

        {/* FAQ list */}
        <div className="mt-12">
          {faqs.map((faq) => (
            <FAQItem key={faq.question} {...faq} />
          ))}
        </div>
      </div>
    </section>
  )
}
