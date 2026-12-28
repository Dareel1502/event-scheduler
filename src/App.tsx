import { useState } from 'react';
import { BUSINESS } from '../shared/schedule';
import BookingForm from './BookingForm';
import Calendar from './Calendar';
import ChatBot from './ChatBot';

export default function App() {
  const [date, setDate] = useState('');

  function pickFromChat(iso: string) {
    setDate(iso);
    document.getElementById('request')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <>
      <header>
        <p className="brand">{BUSINESS.name}</p>
        <h1>Find your date</h1>
        <p>Pick an open day, or ask the assistant. The host confirms every request.</p>
      </header>
      <main>
        <Calendar selected={date} onSelect={setDate} />
        <BookingForm date={date} onDateChange={setDate} />
        <ChatBot onPickDate={pickFromChat} />
      </main>
    </>
  );
}
