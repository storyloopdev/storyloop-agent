import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms of Service - Storyloop',
  description: 'Terms of Service for Storyloop - Azure DevOps backlog validation tool',
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      {children}
    </section>
  )
}

export default function TermsOfServicePage() {
  return (
    <article className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Terms of Service
        </h1>
        <p className="text-muted-foreground">
          <span className="font-medium">Effective Date:</span> November 30, 2024
        </p>
      </header>

      <p className="text-base leading-relaxed text-muted-foreground">
        Welcome to Storyloop. By accessing or using our service, you agree to be bound by
        these Terms of Service.
      </p>

      <Section title="1. Description of Service">
        <p className="text-base leading-relaxed text-muted-foreground">
          Storyloop is a micro-validation tool for Azure DevOps backlogs. The service allows
          teams to review and validate work item fields (Title, Description, Acceptance
          Criteria) through a streamlined interface, with optional AI-powered suggestions
          for improvement.
        </p>
      </Section>

      <Section title="2. Third-Party API Compliance">
        <p className="text-base leading-relaxed text-muted-foreground">
          Storyloop integrates with third-party services including Azure DevOps and Azure OpenAI.
          By using Storyloop, you agree to comply with the terms of service of these providers:
        </p>
        <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
          <li>
            <a
              href="https://azure.microsoft.com/en-us/support/legal/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-muted-foreground/30 underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              Microsoft Azure Terms of Service
            </a>
          </li>
          <li>
            <a
              href="https://learn.microsoft.com/en-us/azure/devops/user-guide/services"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-muted-foreground/30 underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              Azure DevOps Services Agreement
            </a>
          </li>
        </ul>
      </Section>

      <Section title="3. Data Collection and Privacy">
        <p className="text-base leading-relaxed text-muted-foreground">
          We collect and store information necessary to provide our service, including:
        </p>
        <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
          <li>Name and email address (for authentication and communication)</li>
          <li>Azure DevOps Personal Access Tokens (encrypted at rest)</li>
          <li>Work item data synced from your Azure DevOps organization</li>
          <li>Review votes and feedback provided through the service</li>
        </ul>
        <p className="text-base leading-relaxed text-muted-foreground">
          For complete details on how we handle your data, please review our{' '}
          <Link
            href="/legal/privacy"
            className="underline decoration-muted-foreground/30 underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </Section>

      <Section title="4. Non-Personal Data">
        <p className="text-base leading-relaxed text-muted-foreground">
          We use cookies and similar technologies to improve your experience and analyze
          service usage. This may include browser type, device information, and browsing
          patterns.
        </p>
      </Section>

      <Section title="5. Content Ownership">
        <p className="text-base leading-relaxed text-muted-foreground">
          You retain full ownership of all content, including work items and data, that you
          sync or create through Storyloop. By using our service, you grant us a limited license
          to access and display your content solely for the purpose of providing the service.
        </p>
      </Section>

      <Section title="6. User Responsibilities">
        <p className="text-base leading-relaxed text-muted-foreground">You agree to:</p>
        <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
          <li>Provide accurate and complete information when creating your account</li>
          <li>Maintain the security of your account credentials</li>
          <li>Use the service in compliance with all applicable laws and regulations</li>
          <li>Not use the service for any unlawful or unauthorized purpose</li>
        </ul>
      </Section>

      <Section title="7. Service Availability">
        <p className="text-base leading-relaxed text-muted-foreground">
          We strive to maintain high availability but do not guarantee uninterrupted access
          to the service. We may perform maintenance or updates that temporarily affect
          availability.
        </p>
      </Section>

      <Section title="8. Limitation of Liability">
        <p className="text-base leading-relaxed text-muted-foreground">
          To the maximum extent permitted by law, Storyloop and its operators shall not be liable
          for any indirect, incidental, special, consequential, or punitive damages arising
          from your use of the service.
        </p>
      </Section>

      <Section title="9. Updates to Terms">
        <p className="text-base leading-relaxed text-muted-foreground">
          We may update these Terms of Service from time to time. We will notify you of any
          material changes via email or through the service. Continued use of the service
          after changes constitutes acceptance of the updated terms.
        </p>
      </Section>

      <Section title="10. Governing Law">
        <p className="text-base leading-relaxed text-muted-foreground">
          These Terms of Service shall be governed by and construed in accordance with the
          laws of Canada, without regard to its conflict of law provisions.
        </p>
      </Section>

      <Section title="11. Contact">
        <p className="text-base leading-relaxed text-muted-foreground">
          If you have any questions about these Terms of Service, please contact us at{' '}
          <a
            href="mailto:support@storyloop.dev"
            className="underline decoration-muted-foreground/30 underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            support@storyloop.dev
          </a>
          .
        </p>
      </Section>
    </article>
  )
}
