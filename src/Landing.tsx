import { useState } from 'react';
import ChatBot from './ChatBot';
import ChatIcon from './ChatIcon';
import Icon from './Icon';
import Mascot from './Mascot';

type Side = 'client' | 'organizer';

// Only claim what works today; planned features are marked.
const CONTENT = {
  client: {
    title: ['Book your event host ', 'without the back and forth.'],
    lead: 'See which dates are open, choose a package and send your request in a few minutes.',
    main: { href: '#find', label: 'Find an organizer' },
    other: { href: '#client-signup', label: 'Create an account' },
    says: 'That Saturday is open. Want to pick a package?',
    why: [
      ['calendar', 'Real open dates', 'The calendar shows what is free before you ask.'],
      ['check', 'Three short steps', 'Pick a date, choose a package, send. That is all.'],
      ['chat', 'Help from AI', 'Ask about dates and booking in your own words.'],
    ],
    steps: [['Choose your organizer', 'Search by name or open the link they sent you.'], ['Send your request', 'Log in, pick an open date and a package.'], ['Get your answer', 'The status shows under My bookings.']],
  },
  organizer: {
    title: ['Run your event calendar ', 'in one clean place.'],
    lead: 'Decide which dates clients can see, answer requests and ask AI about your schedule.',
    main: { href: '#organizer-signup', label: 'Create organizer account' },
    other: { href: '#organizer-login', label: 'Log in' },
    says: 'You have a request waiting for that weekend.',
    why: [
      ['calendar', 'You control the calendar', 'Block days off. Confirmed dates close by themselves.'],
      ['check', 'Every request in one list', 'Approve or decline, then copy a ready reply.'],
      ['chat', 'Your own booking link', 'Share one link and clients see your calendar.'],
    ],
    steps: [['Sign up', 'An admin checks and approves your account.'], ['Set your availability', 'Block the days you cannot take.'], ['Share your link', 'Requests arrive on your dashboard.']],
  },
} as const;

const FAQ = [
  ['Do I need an account?', 'You can look at calendars without one. You need to log in to send a booking request.'],
  ['Is my date confirmed right away?', 'No. The organizer reviews your request and approves or declines it.'],
  ['Does Slotrr send reminders?', 'Not yet. Reminders ahead of your event are planned.'],
  ['Can the AI make mistakes?', 'Yes. Check the calendar, and treat a booking as confirmed only when its status says so.'],
];

const ICONS = {
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  check: 'M4 12.5 9.5 18 20 6.5',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
};

// An example month: taken days and the one being picked.
const TAKEN = [5, 11, 12, 18, 25];
const PICK = 20;

export default function Landing({ side }: { side: Side }) {
  const [chat, setChat] = useState(false);
  const c = CONTENT[side];

  return (
    <div className="landing">
      <div className="switch" data-side={side}>
        <a href="#" aria-current={side === 'client' ? 'page' : undefined}>For Clients</a>
        <a href="#organizers" aria-current={side === 'organizer' ? 'page' : undefined}>For Organizers</a>
      </div>

      {/* The key restarts the entrance animation when the side changes. */}
      <main key={side} className={`fade from-${side}`}>
        <section className="hero">
          <div>
            <p className="eyebrow">AI-powered event scheduling</p>
            <h1>{c.title[0]}<em>{c.title[1]}</em></h1>
            <p className="lead">{c.lead}</p>
            <div className="row">
              <a className="cta" href={c.main.href}>{c.main.label}</a>
              <a className="cta ghost" href={c.other.href}>{c.other.label}</a>
            </div>
          </div>
          <div className="preview" role="img" aria-label="Example calendar with the Slotrr assistant">
            <div className="sheet">
              <strong>Example month</strong>
              <div className="mini">
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="dow">{d}</span>)}
                {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                  <span key={d} className={d === PICK ? 'pick' : TAKEN.includes(d) ? 'off' : undefined}>{d}</span>
                ))}
              </div>
            </div>
            <div className="says">
              <span className="bot-icon"><ChatIcon size={22} /></span>
              <p>{c.says}</p>
            </div>
          </div>
        </section>

        <section aria-labelledby="why">
          <h2 id="why" className="title">Why choose Slotrr</h2>
          <div className="three">
            {c.why.map(([icon, title, text]) => (
              <div key={title} className="card">
                <span className="icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[icon]} /></svg>
                </span>
                <h3>{title}</h3>
                <p className="meta">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="how">
          <h2 id="how" className="title">How it works</h2>
          <ol className="three how">
            {c.steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p className="meta">{text}</p></li>)}
          </ol>
        </section>

        <section className="faq" aria-labelledby="faq">
          <h2 id="faq" className="title">Good to know</h2>
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </section>

        <section className="band">
          <Mascot size={80} />
          <h2>{side === 'client' ? 'Ready to find your date?' : 'Ready to open your calendar?'}</h2>
          <div className="row">
            <a className="cta" href={c.main.href}>{c.main.label}</a>
            <button type="button" onClick={() => setChat(true)}>Ask Slotrr</button>
          </div>
        </section>
        <p className="foot">Slotrr · Smart event scheduling</p>
      </main>

      <aside className="card drawer" hidden={!chat} aria-label="Slotrr assistant" onKeyDown={(e) => e.key === 'Escape' && setChat(false)}>
        <button type="button" className="close" onClick={() => setChat(false)} aria-label="Close chat"><Icon name="close" /></button>
        <ChatBot
          title="Ask Slotrr"
          hello="Hi, I'm Slotrr. Ask me how booking works."
          suggestions={['How do I book?', 'How do I become an organizer?']}
          context={{ mode: 'guide' }}
        />
      </aside>
      {!chat && (
        <button type="button" className="fab" onClick={() => setChat(true)} aria-label="Chat with Slotrr">
          <ChatIcon />
        </button>
      )}
    </div>
  );
}
