import { useEffect, useState } from 'react';
import { BUSINESS } from '../shared/schedule';
import Admin from './Admin';
import BookingForm from './BookingForm';
import ChatBot from './ChatBot';
import Landing from './Landing';
import HostGate from './HostGate';
import { useAvailability } from './store';

export default function App() {
  const [route, setRoute] = useState(location.hash);
  const admin = route === '#admin';
  const [date, setDate] = useState('');
  const [chat, setChat] = useState(false);
  const availability = useAvailability();

  useEffect(() => {
    const onHash = () => {
      setRoute(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  return (
    <>
      <div className="topbar">
        <nav aria-label="Main">
          <span className="logo">
            <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#3448e0" />
              <path fill="#fff" opacity=".5" d="M7 7h8v8H7zM17 7h8v8h-8zM7 17h8v8H7z" />
              <path fill="#fff" d="M17 17h8v8h-8z" />
            </svg>
            {BUSINESS.name}
          </span>
          {(admin || route === '#book') && <a href="#">Home</a>}
        </nav>
      </div>
      {!admin && route !== '#book' ? (
        <Landing side={route === '#organizers' ? 'organizer' : 'client'} />
      ) : (
        <>
          <header>
            <h1>{admin ? 'Dashboard' : 'Book your event'}</h1>
            <p>{admin ? 'Review requests and manage your availability.' : 'Choose a date, pick a package and send your request.'}</p>
          </header>
          {admin ? (
            <HostGate>
              <Admin />
            </HostGate>
          ) : (
            <main className="client">
              <BookingForm date={date} onDateChange={setDate} availability={availability} />
              {/* Stays mounted so the conversation is kept when closed. */}
              <aside id="assistant" className="card drawer" hidden={!chat} onKeyDown={(e) => e.key === 'Escape' && setChat(false)}>
                <button type="button" className="close" onClick={() => setChat(false)} aria-label="Close Amir">×</button>
                <ChatBot
                  title="Amir"
                  hello="Hi, I'm Amir. Which date do you have in mind for your event?"
                  suggestions={['Next free Saturday?', 'What packages are there?']}
                  context={{}}
                  onPickDate={(iso) => { setDate(iso); setChat(false); }}
                />
              </aside>
              {!chat && <button type="button" className="primary launcher" aria-controls="assistant" aria-expanded="false" onClick={() => setChat(true)}>Ask Amir</button>}
            </main>
          )}
        </>
      )}
    </>
  );
}
