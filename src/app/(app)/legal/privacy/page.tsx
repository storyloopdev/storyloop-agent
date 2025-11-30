import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy - Storyloop',
  description: 'Privacy Policy for Storyloop - Azure DevOps backlog validation tool',
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      {children}
    </section>
  )
}

function Subsection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">{title}</h3>
      {children}
    </div>
  )
}

export default function PrivacyPolicyPage() {
  return (
    <article className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="text-muted-foreground">
          <span className="font-medium">Last Updated:</span> November 30, 2024
        </p>
      </header>

      <p className="text-base leading-relaxed text-muted-foreground">
        This Privacy Policy describes how Storyloop collects, uses, and protects your
        information when you use our service.
      </p>

      <Section title="1. Information We Collect">
        <Subsection title="Personal Data">
          <p className="text-base leading-relaxed text-muted-foreground">
            We collect the following personal information:
          </p>
          <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
            <li>
              <strong className="text-foreground">Name and Email</strong> — Used for account
              authentication, personalization, and communication about your account or service
              updates.
            </li>
            <li>
              <strong className="text-foreground">Azure DevOps Credentials</strong> — Personal
              Access Tokens (PATs) are collected to sync work items from your Azure DevOps
              organization. These tokens are encrypted using AES-256-GCM before storage.
            </li>
          </ul>
        </Subsection>

        <Subsection title="Work Item Data">
          <p className="text-base leading-relaxed text-muted-foreground">
            When you connect Storyloop to your Azure DevOps organization, we sync and store
            work item data including titles, descriptions, acceptance criteria, and metadata.
            This data is used to power the review interface.
          </p>
        </Subsection>

        <Subsection title="Usage Data">
          <p className="text-base leading-relaxed text-muted-foreground">
            We collect information about how you interact with the service, including review
            votes, session data, and feature usage patterns. This helps us improve the service.
          </p>
        </Subsection>

        <Subsection title="Non-Personal Data">
          <p className="text-base leading-relaxed text-muted-foreground">
            We automatically collect certain technical information through cookies and similar
            technologies:
          </p>
          <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
            <li>IP address and browser type</li>
            <li>Device information and operating system</li>
            <li>Pages visited and features used</li>
            <li>Time spent on pages</li>
          </ul>
        </Subsection>
      </Section>

      <Section title="2. Purpose of Data Collection">
        <p className="text-base leading-relaxed text-muted-foreground">We use your data to:</p>
        <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
          <li>Provide and maintain the Storyloop service</li>
          <li>Authenticate your identity and manage your account</li>
          <li>Sync work items from Azure DevOps for review</li>
          <li>Process and store your review votes and feedback</li>
          <li>Generate AI-powered suggestions for work item improvements</li>
          <li>Send important notifications about your account or service changes</li>
          <li>Improve and optimize the service based on usage patterns</li>
        </ul>
      </Section>

      <Section title="3. Third-Party Integrations">
        <Subsection title="Azure DevOps">
          <p className="text-base leading-relaxed text-muted-foreground">
            Storyloop integrates with Azure DevOps to fetch work items for review. Your PAT
            token is used to authenticate API requests. We only access the permissions necessary
            to read work items from your configured projects.
          </p>
        </Subsection>

        <Subsection title="Azure OpenAI">
          <p className="text-base leading-relaxed text-muted-foreground">
            When AI suggestions are enabled, work item content may be sent to Azure OpenAI for
            analysis. This data is processed according to{' '}
            <a
              href="https://learn.microsoft.com/en-us/legal/cognitive-services/openai/data-privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-muted-foreground/30 underline-offset-2 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              Microsoft&apos;s Azure OpenAI data privacy policies
            </a>
            .
          </p>
        </Subsection>

        <Subsection title="Authentication Providers">
          <p className="text-base leading-relaxed text-muted-foreground">
            We use OAuth providers (GitHub, Microsoft) for authentication. When you sign in with
            these providers, we receive basic profile information according to their respective
            privacy policies.
          </p>
        </Subsection>
      </Section>

      <Section title="4. Data Sharing">
        <p className="text-base leading-relaxed text-muted-foreground">
          We do not sell your personal data. We only share data in the following circumstances:
        </p>
        <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
          <li>With third-party services necessary to provide the Storyloop functionality</li>
          <li>When required by law or to protect our legal rights</li>
          <li>With your explicit consent</li>
        </ul>
      </Section>

      <Section title="5. Data Security">
        <p className="text-base leading-relaxed text-muted-foreground">
          We implement industry-standard security measures including:
        </p>
        <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
          <li>
            <strong className="text-foreground">Encryption at Rest</strong> — Azure DevOps PAT
            tokens are encrypted using AES-256-GCM before storage in our database.
          </li>
          <li>
            <strong className="text-foreground">Encryption in Transit</strong> — All data is
            transmitted over HTTPS/TLS.
          </li>
          <li>
            <strong className="text-foreground">Access Controls</strong> — Database access is
            restricted to authorized services only.
          </li>
          <li>
            <strong className="text-foreground">Authentication</strong> — We use secure session
            management via Supabase Auth.
          </li>
        </ul>
        <p className="text-base leading-relaxed text-muted-foreground">
          While we strive to protect your data, no method of transmission or storage is 100%
          secure. We cannot guarantee absolute security.
        </p>
      </Section>

      <Section title="6. Data Retention">
        <p className="text-base leading-relaxed text-muted-foreground">
          We retain your data for as long as your account is active or as needed to provide
          services. You may request deletion of your data at any time by contacting us.
        </p>
      </Section>

      <Section title="7. Your Rights">
        <p className="text-base leading-relaxed text-muted-foreground">
          Depending on your jurisdiction, you may have the right to:
        </p>
        <ul className="list-disc space-y-2 pl-6 text-base text-muted-foreground">
          <li>Access the personal data we hold about you</li>
          <li>Request correction of inaccurate data</li>
          <li>Request deletion of your data</li>
          <li>Object to or restrict certain processing</li>
          <li>Data portability</li>
        </ul>
        <p className="text-base leading-relaxed text-muted-foreground">
          To exercise these rights, please contact us at the address below.
        </p>
      </Section>

      <Section title="8. Children's Privacy">
        <p className="text-base leading-relaxed text-muted-foreground">
          Storyloop is not intended for use by individuals under the age of 16. We do not
          knowingly collect personal information from children. If you believe we have collected
          information from a child, please contact us immediately.
        </p>
      </Section>

      <Section title="9. Updates to This Policy">
        <p className="text-base leading-relaxed text-muted-foreground">
          We may update this Privacy Policy from time to time. We will notify you of any
          material changes via email or through the service. Your continued use of Storyloop
          after changes constitutes acceptance of the updated policy.
        </p>
      </Section>

      <Section title="10. Contact">
        <p className="text-base leading-relaxed text-muted-foreground">
          If you have any questions about this Privacy Policy or our data practices, please
          contact us at{' '}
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
