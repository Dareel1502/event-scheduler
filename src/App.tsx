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
      <nav>
        <span className="brand">{BUSINESS.name}</span>
        <a href={admin ? '#' : '#admin'}>{admin ? 'Client page' : 'Host dashboard'}</a>
      </nav>
      <header>
        <h1>{admin ? 'Your schedule' : 'Book your date'}</h1>
        {!admin && <p>Three short steps. The host confirms every request.</p>}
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
