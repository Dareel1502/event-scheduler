import { useEffect, useState } from 'react';
import { BUSINESS } from '../shared/schedule';
import Admin from './Admin';
import BookingForm from './BookingForm';
import ChatBot from './ChatBot';
import { unavailableOf, useData } from './store';

export default function App() {
  const [admin, setAdmin] = useState(location.hash === '#admin');
  const [date, setDate] = useState('');
  const [chat, setChat] = useState(false);
  const unavailable = unavailableOf(useData());

  useEffect(() => {
    const onHash = () => setAdmin(location.hash === '#admin');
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
          <div className="tabs">
            <a href="#" aria-current={admin ? undefined : 'page'}>Book</a>
            <a href="#admin" aria-current={admin ? 'page' : undefined}>Dashboard</a>
          </div>
        </nav>
      </div>
      <header>
        <h1>{admin ? 'Dashboard' : 'Book your event'}</h1>
        <p>{admin ? 'Review requests and manage your availability.' : 'Choose a date, pick a package and send your request.'}</p>
      </header>
      {admin ? (
        <Admin />
      ) : (
        <main className="client">
          <BookingForm date={date} onDateChange={setDate} />
          {/* Stays mounted so the conversation is kept when closed. */}
          <aside id="assistant" className="card drawer" hidden={!chat} onKeyDown={(e) => e.key === 'Escape' && setChat(false)}>
            <button type="button" className="close" onClick={() => setChat(false)} aria-label="Close assistant">×</button>
            <ChatBot
              title="Booking assistant"
              hello="Hi! Which date do you have in mind for your event?"
              suggestions={['Next free Saturday?', 'What packages are there?']}
              context={{ unavailable }}
              onPickDate={(iso) => { setDate(iso); setChat(false); }}
            />
          </aside>
          {!chat && <button type="button" className="primary launcher" aria-controls="assistant" aria-expanded="false" onClick={() => setChat(true)}>Ask the assistant</button>}
        </main>
      )}
    </>
  );
}
