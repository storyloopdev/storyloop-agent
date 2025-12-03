import {
  MarketingNav,
  HeroSection,
  ProblemSection,
  HowItWorks,
  FeaturesSection,
  PricingSection,
  FAQSection,
  CTASection,
  MarketingFooter,
} from '@/components/marketing'

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav />
      <main className="flex-1">
        <HeroSection />
        <ProblemSection />
        <HowItWorks />
        <FeaturesSection />
        <PricingSection />
        <FAQSection />
        <CTASection />
      </main>
      <MarketingFooter />
    </div>
  )
}
