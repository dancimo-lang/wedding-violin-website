import Hero from '@/components/Hero';
import CTASection from '@/components/CTASection';
import GoldDivider from '@/components/GoldDivider';
import { Building2, Wifi, MapPin, FileAudio } from 'lucide-react';
import { createPageMetadata } from '@/lib/page-metadata';
import recording from '@/data/recording.json';

export const metadata = createPageMetadata({
  title: 'Studio Recording Services',
  description:
    'Add the warmth and expressiveness of live violin through in-studio, remote, or on-location sessions, with a quick turnaround. Share tracks for a quote.',
  path: '/services/recording',
  keywords: [
    'Studio Violinist',
    'Session Violin Recording',
    'Remote Violin Recording',
    'Film Score Violin',
  ],
});

const serviceIcons = {
  'In-Studio Sessions': Building2,
  'Remote Sessions': Wifi,
  'Live Tracking': MapPin,
};

export default function RecordingPage() {
  return (
    <>
      {/* Hero */}
      <Hero
        title={recording.hero.title}
        subtitle={recording.hero.subtitle}
        description={recording.hero.description}
        ctaText="Request a Quote"
        ctaHref="/booking?service=recording#booking-form"
        splitLayout={true}
        leftSideImage={undefined}
        rightSideImage="/images/newrecording-hero.jpg"
        rightSideImageAlt="Daniel seated in a studio playing violin into a microphone"
        imageClassName="object-[center_22%]"
        size="full"
      />

      {/* Services Section */}
      <section className="py-20 md:py-24 bg-cream">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {recording.services.map((service, index) => {
              const Icon = serviceIcons[service.title as keyof typeof serviceIcons] || Building2;
              return (
                <div
                  key={index}
                  className="text-center p-8 bg-cream-card rounded-2xl border border-cream-line"
                >
                  <div className="w-16 h-16 border border-gold rounded-full flex items-center justify-center mx-auto mb-6">
                    <Icon className="w-8 h-8 text-gold-deep" />
                  </div>
                  <h3 className="text-xl font-semibold text-ink mb-3">
                    {service.title}
                  </h3>
                  <p className="text-ink-body">{service.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="py-20 md:py-24 bg-cream-card">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <GoldDivider />
            <h2 className="text-3xl md:text-4xl font-semibold text-ink text-center mb-12">
              {recording.workflow.title}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {recording.workflow.steps.map((step) => (
                <div key={step.step} className="text-center">
                  <div className="w-12 h-12 bg-gold rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-xl font-semibold text-charcoal">{step.step}</span>
                  </div>
                  <h3 className="font-semibold text-ink mb-2">{step.title}</h3>
                  <p className="text-ink-body text-sm">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Deliverables Section */}
      <section className="py-20 md:py-24 bg-cream">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl md:text-4xl font-semibold text-ink mb-6">
                  {recording.deliverables.title}
                </h2>
                <ul className="space-y-4">
                  {recording.deliverables.items.map((item, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <FileAudio className="w-5 h-5 text-gold-deep mt-1 flex-shrink-0" />
                      <span className="text-ink-body">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-cream-card p-8 rounded-2xl border border-cream-line">
                <h3 className="font-semibold text-ink mb-4">
                  Supported Formats
                </h3>
                <div className="flex flex-wrap gap-3">
                  {recording.formats.map((format) => (
                    <span
                      key={format}
                      className="bg-cream px-4 py-2 rounded-full text-sm font-medium text-ink-body border border-gold/40"
                    >
                      {format}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <CTASection
        title={recording.cta.title}
        description={recording.cta.description}
        buttonText={recording.cta.buttonText}
        href={recording.cta.href}
        variant="primary"
      />
    </>
  );
}
