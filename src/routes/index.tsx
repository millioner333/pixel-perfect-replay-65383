import { createFileRoute } from "@tanstack/react-router";
import { useBurgerStory } from '@/lib/use-burger-story';
import { PLATE, STILL } from '@/lib/story-timeline';

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({ meta: [
    { title: 'Ember & Bun — Stacked one layer at a time' },
    { name: 'description', content: 'Fresh beef. Real ingredients. Discover the Ember & Bun smash burger, one delicious layer at a time.' },
    { property: 'og:title', content: 'Ember & Bun — Stacked one layer at a time' },
    { property: 'og:description', content: 'A burger for every craving. Explore our cinematic smash-burger story.' },
    { property: 'og:type', content: 'website' },
    { property: 'og:image', content: STILL },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:image', content: STILL },
  ] }),
});

function Flame() { return <svg className="flame" viewBox="0 0 12 16" aria-hidden="true"><path d="M6 0c1 3 5 5 5 9.5A5 5 0 0 1 1 9.5C1 7 3 6 3 3.5 4.5 5 4.8 6 5 7 6 5 6.5 3 6 0z" /></svg>; }
function Wordmark({ small = false }: { small?: boolean }) { return <span className={small ? 'wordmark small-wordmark' : 'wordmark logo'}>EMB<span className="flame-letter">E{!small && <Flame />}</span>R <span className="flame-letter">&<Flame /></span> BUN</span>; }
function Arrow() { return <svg viewBox="0 0 22 12" aria-hidden="true"><path d="M0 6h20M15 1l5 5-5 5" /></svg>; }
function OrderButton({ filled = false, className = '' }: { filled?: boolean; className?: string }) { return <a href="/" onClick={e => e.preventDefault()} className={`btn ${filled ? 'filled' : ''} ${className}`}>{filled ? 'SEE THE MENU' : 'ORDER NOW'}<Arrow /></a>; }
function Index() {
  const { stageRef, ready } = useBurgerStory();
  return (
    <main>
      <nav id="nav" aria-label="Main navigation">
        <button className="menu-icon" aria-label="Menu"><span /><span /><span /></button>
        <Wordmark small /><Wordmark />
        <div className="nav-links">{['BURGERS', 'SIDES', 'DRINKS'].map(text => <a key={text} href="/" onClick={e => e.preventDefault()}>{text}</a>)}</div>
        <a className="nav-order" href="/" onClick={e => e.preventDefault()}>ORDER NOW</a>
        <button className="search-icon" aria-label="Search"><svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7" /><path d="M16 16l6 6" /></svg></button>
      </nav>
      <section id="story" aria-label="The Ember & Bun burger story">
        <div id="stage" ref={stageRef} data-testid="burger-stage" data-ready={ready}>
          <img id="plate" src={PLATE} alt="Six house burgers on dark stone plinths" fetchPriority="high" />
          <canvas id="cv" aria-label="A smash burger assembling, opening into layers, and landing on the house menu" role="img" />
          <div className="ui" id="u1">
            <div id="s1a"><p className="eb reveal">SECTION 1 — THE BURGER</p><h1 className="h reveal">Burgers,<br />stacked one<br />layer at a time.</h1><div className="reveal desktop-order"><OrderButton /></div></div>
            <div id="s1b"><h2 className="h reveal">Smashed<br />to order.</h2><p className="p reveal">Fresh beef, real ingredients,<br className="desktop-break" /> thoughtfully layered and<br className="desktop-break" /> smash-seared for maximum<br className="desktop-break" /> flavour in every bite.</p><OrderButton className="mobile-order" /></div>
          </div>
          <div className="ui" id="u2">
            <div id="s2t"><p className="eb">SECTION 2 — THE BUILD</p><h2 className="h">Flavour in every layer.</h2></div>
            {['BRIOCHE', 'HOUSE SAUCE', 'DOUBLE SMASH', 'PICKLES'].map((text, i) => <div className="lab" id={`lab${i}`} key={text}><span className="leader" /><span>{text}</span></div>)}
            <div id="arrows"><button aria-label="Previous" data-progress=".30"><svg viewBox="0 0 26 44"><path d="M24 2L3 22l21 20" /></svg></button><button aria-label="Next" data-progress=".40"><svg viewBox="0 0 26 44"><path d="M2 2l21 20L2 42" /></svg></button></div>
          </div>
          <div className="ui" id="u3">
            <div id="s3t"><h2 className="h">A burger for<br />every craving.</h2><p className="menu-italic">The house menu.</p><OrderButton filled /></div>
            {['CLASSIC', 'BACON', 'TRUFFLE', 'CHICKEN', 'FIRE', 'GARDEN'].map(text => <div className="tag" key={text}>{text}<span /></div>)}
          </div>
          <div id="dash" aria-hidden="true"><span className="dash-bar active" /><span className="dash-bar" /><span className="dash-bar" /></div>
        </div>
      </section>
      <button id="chat" aria-label="Chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" /></svg></button>
    </main>
  );
}
