import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useBurgerStory } from '@/lib/use-burger-story';
import { CLIPS, PLATE } from '@/lib/story-timeline';
import { languageOf, storyCopy } from '@/lib/story-language';
import { z } from 'zod';

const page = getRouteApi('/');

export const Route = createFileRoute("/")({
  validateSearch: z.object({ lang: z.string().optional() }),
  component: Index,
  head: ({ match }) => {
    const copy = storyCopy[languageOf(match.search.lang)];
    return { meta: [
      { title: copy.title }, { name: 'description', content: copy.description },
      { property: 'og:title', content: copy.title }, { property: 'og:description', content: copy.description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ], links: Object.values(CLIPS).map(href => ({ rel: 'preload', as: 'fetch', href, crossOrigin: 'anonymous' })) };
  },
});

function Flame() { return <svg className="flame" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 0c1 3 5 5 5 9.5A5 5 0 0 1 1 9.5C1 7 3 6 3 3.5 4.5 5 4.8 6 5 7 6 5 6.5 3 6 0z" /></svg>; }
function Wordmark({ small = false }: { small?: boolean }) { return <span className={small ? 'wordmark small-wordmark' : 'wordmark logo'}>EMB<span className="flame-letter">E{!small && <Flame />}</span>R <span className="flame-letter">&<Flame /></span> BUN</span>; }
function Arrow() { return <svg viewBox="0 0 22 12" aria-hidden="true"><path d="M0 6h20M15 1l5 5-5 5" /></svg>; }
function OrderButton({ filled = false, className = '' }: { filled?: boolean; className?: string }) { const copy = storyCopy[languageOf(page.useSearch().lang)]; return <a href="/" onClick={e => e.preventDefault()} className={`btn ${filled ? 'filled' : ''} ${className}`}>{filled ? copy.seeMenu : copy.order}<Arrow /></a>; }
function Index() {
  const { stageRef, ready } = useBurgerStory();
  const lang = languageOf(page.useSearch().lang);
  const copy = storyCopy[lang];
  return (
    <main lang={lang} className={`locale-${lang}`}>
      <nav id="nav" aria-label={copy.navigation}>
        <button className="menu-icon" aria-label={copy.menu}><span /><span /><span /></button>
        <Wordmark small /><Wordmark />
        <div className="nav-links">{copy.nav.map(text => <a key={text} href="/" onClick={e => e.preventDefault()}>{text}</a>)}</div>
        <a className="nav-order" href="/" onClick={e => e.preventDefault()}>{copy.order}</a>
        <button className="search-icon" aria-label={copy.search}><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7" /><path d="M16 16l6 6" /></svg></button>
      </nav>
      <div className="language-switch" role="group" aria-label="Language / Язык">
        <Link to="/" search={{ lang: 'ru' }} resetScroll={false} aria-label="Русский" aria-current={lang === 'ru' ? 'true' : undefined}>RU</Link>
        <span aria-hidden="true">/</span>
        <Link to="/" search={{ lang: 'en' }} resetScroll={false} aria-label="English" aria-current={lang === 'en' ? 'true' : undefined}>EN</Link>
      </div>
      <section id="story" aria-label={copy.story}>
        <div id="stage" ref={stageRef} data-testid="burger-stage" data-ready={ready}>
          <img id="plate" src={PLATE} alt={copy.plate} loading="eager" fetchPriority="high" />
          <canvas id="cv" aria-label={copy.film} role="img" />
          <div className="ui" id="u1">
            <div id="s1a"><p className="eb reveal">{copy.section1}</p><h1 className="h reveal">{copy.headline1[0]}<br />{copy.headline1[1]}<br />{copy.headline1[2]}</h1><div className="reveal desktop-order"><OrderButton /></div></div>
            <div id="s1b"><h2 className="h reveal">{copy.headlineRight[0]}<br />{copy.headlineRight[1]}</h2><p className="p reveal">{copy.paragraph.map((line, i) => <span key={i}>{i > 0 && <> <br className="desktop-break" /></>}{line}</span>)}</p><OrderButton className="mobile-order" /></div>
          </div>
          <div className="ui" id="u2">
            <div id="s2t"><p className="eb">{copy.section2}</p><h2 className="h">{copy.headline2}</h2></div>
            {copy.layers.map((text, i) => <div className="lab" id={`lab${i}`} key={text}><span className="leader" /><span>{text}</span></div>)}
            <div id="arrows"><button aria-label={copy.previous} data-progress=".30"><svg viewBox="0 0 26 44"><path d="M24 2L3 22l21 20" /></svg></button><button aria-label={copy.next} data-progress=".40"><svg viewBox="0 0 26 44"><path d="M2 2l21 20L2 42" /></svg></button></div>
          </div>
          <div className="ui" id="u3">
            <div id="s3t"><h2 className="h">{copy.headline3[0]}<br />{copy.headline3[1]}</h2><p className="menu-italic">{copy.italic}</p><OrderButton filled /></div>
            {copy.tags.map(text => <div className="tag" key={text}>{text}<span /></div>)}
          </div>
          <div id="dash" aria-hidden="true"><span className="dash-bar active" /><span className="dash-bar" /><span className="dash-bar" /></div>
        </div>
      </section>
      <button id="chat" aria-label={copy.chat}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" /></svg></button>
    </main>
  );
}
