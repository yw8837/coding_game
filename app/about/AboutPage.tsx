import { type AboutLanguage } from './content';
import { demoCopy as aboutCopy, trailerCopy } from './demo-content';
import { aboutPaths } from './metadata';
import { POSTER_PATH, SITE_ORIGIN } from '../site-preview';
import { DemoStoreLink } from '@/components/game/DemoStoreLink';
import styles from './about.module.css';

const languageNames: Record<AboutLanguage, string> = { ko: '한국어', en: 'English', ja: '日本語', zh: '简体中文' };

export default function AboutPage({ language }: { language: AboutLanguage }) {
  const copy = aboutCopy[language];
  const demoHref = `/?lang=${language}`;
  const trailer = trailerCopy[language];
  const playLinks = (campaign: 'about' | 'about_faq') => (
    <div className={styles.actions}>
      <a className={styles.play} href={demoHref} hrefLang={language} data-testid={campaign === 'about' ? 'about-play' : 'about-faq-play'}>{copy.play}<span aria-hidden="true">→</span></a>
      <DemoStoreLink language={language} campaign={campaign} className={styles.store} />
    </div>
  );
  const structuredData = {
    '@context': 'https://schema.org', '@type': 'VideoGame',
    '@id': SITE_ORIGIN + '/#game', name: 'Localhost Hero',
    description: copy.overview, url: SITE_ORIGIN + '/',
    genre: 'Coding puzzle', gamePlatform: 'Web browser',
    inLanguage: ['ko', 'en', 'ja', 'zh-Hans'], isAccessibleForFree: true,
  };

  return (
    <div className={styles.page} lang={language}>
      <a className={styles.skip} href="#about-main">{copy.skip}</a>
      <header className={styles.header}>
        <a className={styles.brand} href={demoHref} hrefLang={language} aria-label="Localhost Hero">Localhost <span>Hero</span></a>
        <nav className={styles.navigation} aria-label={copy.navLabel}>
          <a href="#requests">{copy.nav[0]}</a>
          <a href="#how-to-play">{copy.nav[1]}</a>
          <a href="#questions">{copy.nav[2]}</a>
        </nav>
        <nav className={styles.languages} aria-label={copy.languageLabel}>
          {(Object.keys(languageNames) as AboutLanguage[]).map((key) => (
            <a key={key} href={aboutPaths[key]} hrefLang={key} lang={key} aria-current={key === language ? 'page' : undefined}>{languageNames[key]}</a>
          ))}
        </nav>
      </header>

      <main id="about-main" className={styles.main}>
        <div className={styles.intro}>
          <section className={styles.hero} aria-labelledby="game-heading">
            <p className={styles.workingTitle}>{copy.workingTitle}</p>
            <h1 id="game-heading">{copy.hero}</h1>
            <p className={styles.lead}>{copy.lead}</p>
            {playLinks('about')}
          </section>

          <section className={styles.trailer} aria-labelledby="trailer-title">
            <h2 id="trailer-title">{trailer.title}</h2>
            <p id="trailer-scope">{trailer.scope}</p>
            <video controls playsInline preload="none" width={1920} height={1080} poster={POSTER_PATH}
              aria-labelledby="trailer-title" aria-describedby="trailer-scope trailer-summary">
              <source src={`/media/localhost-hero-${language}.mp4`} type="video/mp4"/>
            </video>
            <p id="trailer-summary">{trailer.summary}</p>
            <p>{trailer.capture}</p>
            <p lang="en">Music: “Voxel Revolution” — Kevin MacLeod (<a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2000025">incompetech.com</a>), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Edited excerpt with fades and volume adjustments.</p>
          </section>
        </div>

        <dl className={styles.facts}>
          {copy.facts.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
        </dl>

        <section className={styles.overview} aria-labelledby="overview-heading">
          <h2 id="overview-heading">{copy.overviewTitle}</h2>
          <p>{copy.overview}</p>
        </section>

        <section id="requests" className={styles.requests} aria-labelledby="requests-heading">
          <h2 id="requests-heading">{copy.chaptersTitle}</h2>
          <ol className={styles.chapterList}>
            {copy.chapters.map((chapter, index) => (
              <li key={chapter.code}>
                <span className={styles.chapterNumber} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div className={styles.chapterText}>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.problem}</p>
                  <p>{chapter.action}</p>
                </div>
                <code className={styles.excerpt}>{chapter.code}</code>
              </li>
            ))}
          </ol>
        </section>

        <section id="how-to-play" className={styles.how} aria-labelledby="how-heading">
          <div className={styles.instructions}>
            <h2 id="how-heading">{copy.howTitle}</h2>
            <p>{copy.how}</p>
            <h3>{copy.helpTitle}</h3>
            <p>{copy.help}</p>
          </div>
          <div className={styles.controls}>
            <h3>{copy.controlsTitle}</h3>
            <dl>{copy.controls.map((control) => <div key={control.key}><dt><kbd>{control.key}</kbd></dt><dd>{control.action}</dd></div>)}</dl>
          </div>
        </section>

        <section className={styles.requirements} aria-labelledby="requirements-heading">
          <h2 id="requirements-heading">{copy.requirementsTitle}</h2>
          <ul>{copy.requirements.map((requirement) => <li key={requirement}>{requirement}</li>)}</ul>
        </section>

        <section id="questions" className={styles.questions} aria-labelledby="questions-heading">
          <h2 id="questions-heading">{copy.faqTitle}</h2>
          {copy.faq.map((item, index) => (
            <details key={item.question} open={index === 0}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
          {playLinks('about_faq')}
        </section>
      </main>

      <footer className={styles.footer}><p>{copy.footer}</p></footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    </div>
  );
}
