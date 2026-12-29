import { useState } from 'react';
import Amir from './Amir';
import ChatBot from './ChatBot';

type Side = 'client' | 'organizer';

// Only claim what works today; planned features are marked.
const CONTENT = {
  client: {
    title: 'Book your event host without the back and forth.',
    lead: 'See which dates are open, choose a package and send your request in three short steps.',
    action: { href: '#find', label: 'Find an organizer' },
    signup: '#client-signup',
    why: [
      ['Real open dates', 'The calendar shows what is free before you ask.'],
      ['Three short steps', 'Date, package, your details. That is all.'],
      ['Ask Amir', 'Our AI assistant answers questions about dates and booking.'],
    ],
    steps: ['Choose your organizer', 'Pick an open date', 'Wait for confirmation'],
  },
  organizer: {
    title: 'Run your event calendar in one clean place.',
    lead: 'Decide which dates clients can see, approve requests and ask AI about your schedule.',
    action: { href: '#organizer-signup', label: 'Create organizer account' },
    signup: '#organizer-login',
    why: [
      ['You control the calendar', 'Block days off. Confirmed dates close by themselves.'],
      ['Every request in one list', 'Approve or decline, then copy a ready reply.'],
      ['Your own booking link', 'Share one link and clients see your calendar.'],
    ],
    steps: ['Sign up and get approved', 'Set your availability', 'Share your link'],
  },
} as const;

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
            <h1>{c.title}</h1>
            <p className="lead">{c.lead}</p>
            <div className="row">
              <a className="cta" href={c.action.href}>{c.action.label}</a>
              <a href={c.signup}>{side === 'client' ? 'Create an account' : 'Log in'}</a>
            </div>
          </div>
          <div className="preview card">
            <p className="meta">Example schedule</p>
            {[['14', 'Birthday party', 'Confirmed'], ['20', 'Company dinner', 'Pending'], ['27', 'Wedding reception', 'Confirmed']].map(([day, name, status]) => (
              <div key={day} className="slot">
                <span className="date">{day}</span>
                <strong>{name}</strong>
                <span className={`badge ${status.toLowerCase()}`}>{status}</span>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="why">
          <h2 id="why">Why Slotrr</h2>
          <div className="three">
            {c.why.map(([title, text]) => (
              <div key={title} className="card"><h3>{title}</h3><p className="meta">{text}</p></div>
            ))}
          </div>
        </section>

        <section aria-labelledby="how">
          <h2 id="how">How it works</h2>
          <ol className="three how">
            {c.steps.map((s) => <li key={s}>{s}</li>)}
          </ol>
        </section>

        <section className="meet card">
          <Amir size={96} />
          <div>
            <h2>Meet Amir</h2>
            <p className="meta">Your guide to Slotrr, powered by AI. Amir can make mistakes, so the organizer always confirms bookings.</p>
          </div>
        </section>
      </main>

      <aside className="card drawer" hidden={!chat} aria-label="Amir" onKeyDown={(e) => e.key === 'Escape' && setChat(false)}>
        <button type="button" className="close" onClick={() => setChat(false)} aria-label="Close Amir">×</button>
        <ChatBot
          title="Amir"
          hello="Hi, I'm Amir. Ask me how Slotrr works."
          suggestions={['How do I book?', 'How do I become an organizer?']}
          context={{ mode: 'guide' }}
        />
      </aside>
      {!chat && (
        <button type="button" className="fab" onClick={() => setChat(true)} aria-label="Chat with Amir">
          <Amir size={56} />
        </button>
      )}
    </div>
  );
}
