import { useState } from 'react';
import type { Account } from './account';
import ChatIcon from './ChatIcon';
import Icon from './Icon';
import BookingForm from './BookingForm';
import ChatBot from './ChatBot';
import { useOrganizers } from './store';

/** The shareable page: /#o/<slug> */
export default function OrganizerPage({ slug, account }: { slug: string; account: Account | null }) {
  const { data, state } = useOrganizers();
  const [date, setDate] = useState('');
  const [chat, setChat] = useState(false);
  const organizer = data.find((o) => o.slug === slug);

  if (!organizer)
    return (
      <main className="gate">
        <section className="card">
          {state === 'loading' ? <p role="status">Loading…</p> : (<><p>{state === 'error' ? 'Could not load this page.' : 'This organizer is not available.'}</p><a href="#find">Find another organizer</a></>)}
        </section>
      </main>
    );

  return (
    <main className="page wide-page">
      <h1 className="small">Book {organizer.name}</h1>
      <BookingForm organizer={organizer} account={account} date={date} onDateChange={setDate} />
      <aside className="card drawer" hidden={!chat} aria-label="Slotrr assistant" onKeyDown={(e) => e.key === 'Escape' && setChat(false)}>
        <button type="button" className="close" onClick={() => setChat(false)} aria-label="Close chat"><Icon name="close" /></button>
        <ChatBot
          title="Ask Slotrr"
          hello={`Hi, I'm Slotrr. Which date do you have in mind for ${organizer.name}?`}
          suggestions={['Next free Saturday?', 'What packages are there?']}
          context={{ organizer: organizer.slug }}
          onPickDate={(iso) => { setDate(iso); setChat(false); }}
        />
      </aside>
      {!chat && <button type="button" className="fab" onClick={() => setChat(true)} aria-label="Chat with Slotrr"><ChatIcon /></button>}
    </main>
  );
}
