import { useTranslation } from 'react-i18next'
import annotationDemo from '@/assets/ner_demo.png'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader } from '@/components/ui/card'

export function HomePage() {
  const { t } = useTranslation()
  const features = [
    {
      title: t('home.featuresTitle1', 'Team collaboration'),
      description: t(
        'react.work-with-your-team-on-shared-annotation-projects',
        'Work with your team on shared annotation projects.',
      ),
    },
    {
      title: t('home.featuresTitle2', 'Any language'),
      description: t(
        'react.annotate-text-in-the-languages-your-datasets-use',
        'Annotate text in the languages your datasets use.',
      ),
    },
    {
      title: t('home.featuresTitle3', 'Open source'),
      description: t(
        'react.run-doccano-yourself-and-adapt-it-to-your-workflow',
        'Run doccano yourself and adapt it to your workflow.',
      ),
    },
  ]
  return (
    <main>
      <section
        className="mx-auto grid max-w-page items-center gap-[clamp(2rem,5vw,4rem)] px-gutter py-[clamp(3rem,8vw,7rem)] md:grid-cols-2"
        aria-labelledby="home-heading"
      >
        <div>
          <h1
            id="home-heading"
            className="text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.06] font-bold tracking-tight"
          >
            {t('home.mainTitle', 'Open-source text annotation')}
          </h1>
          <p className="mt-5 mb-7 max-w-[36ch] text-lg text-muted-foreground">
            {t(
              'react.label-text-with-your-team-and-build-datasets-for-machine-learning',
              'Label text with your team and build datasets for machine learning.',
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <a href="/auth/">{t('home.getStarted', 'Get started')}</a>
            </Button>
          </div>
        </div>
        <img
          className="h-auto w-full rounded-lg border shadow-lg"
          src={annotationDemo}
          alt={t(
            'react.named-entity-recognition-in-doccano-with-labeled-spans-in-a-sample-document',
            'Named entity recognition in doccano with labeled spans in a sample document',
          )}
          width="1582"
          height="711"
        />
      </section>

      <section className="mx-auto max-w-page px-gutter pb-12" aria-labelledby="features-heading">
        <h2 id="features-heading" className="mb-4 text-2xl font-semibold">
          {t('react.features', 'Features')}
        </h2>
        <ul className="grid gap-4 md:grid-cols-3" role="list">
          {features.map(({ title, description }) => (
            <li key={title}>
              <Card className="h-full">
                <CardHeader>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
