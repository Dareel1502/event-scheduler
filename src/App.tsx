import { useEffect, useRef, useState } from 'react';
import { BUSINESS } from '../shared/schedule';
import { useAccount } from './account';
import Admin from './Admin';
import Auth from './Auth';
import ClientHome from './ClientHome';
import HostGate from './HostGate';
import Landing from './Landing';
import OrganizerDashboard from './OrganizerDashboard';
import OrganizerPage from './OrganizerPage';
import { supabase } from './supabase';

export default function App() {
  const [route, setRoute] = useState(location.hash.slice(1));
  const account = useAccount();
  const back = useRef(''); // where to return after logging in

  useEffect(() => {
    const onHash = () => {
      setRoute(location.hash.slice(1));
      scrollTo(0, 0);
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  const auth = route.match(/^(client|organizer)-(login|signup)$/);
  const page = route.match(/^o\/([a-z0-9-]{1,60})$/);
  if (page) back.current = route;

  // Leave the login screen once logged in.
  useEffect(() => {
    if (!auth || !account) return;
    location.hash = account.role === 'client' && back.current ? back.current : 'dashboard';
  }, [route, account]);

  async function logOut() {
    await supabase?.auth.signOut();
    sessionStorage.clear();
    back.current = '';
    location.hash = '';
  }

  let screen;
  if (route === 'admin') screen = <HostGate><Admin /></HostGate>;
  else if (account === undefined) screen = <main className="gate"><p role="status">Loading…</p></main>;
  else if (auth) screen = <Auth key={route} role={auth[1] as 'client' | 'organizer'} mode={auth[2] as 'login' | 'signup'} />;
  else if (page) screen = <OrganizerPage key={page[1]} slug={page[1]} account={account} />;
  else if (route === 'find') screen = <ClientHome account={account} />;
  else if (route === 'dashboard') {
    if (!account) screen = <Auth role="client" mode="login" />;
    else if (account.role === 'organizer') screen = <OrganizerDashboard key={account.id} userId={account.id} />;
    else screen = <ClientHome account={account} />;
  } else screen = <Landing side={route === 'organizers' ? 'organizer' : 'client'} />;

  return (
    <>
      <div className="topbar">
        <nav aria-label="Main">
          <a className="logo" href="#">
            <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#3448e0" />
              <path fill="#fff" opacity=".5" d="M7 7h8v8H7zM17 7h8v8h-8zM7 17h8v8H7z" />
              <path fill="#fff" d="M17 17h8v8h-8z" />
            </svg>
            {BUSINESS.name}
          </a>
          {route !== 'admin' && (
            <div className="row">
              {account ? (
                <>
                  <a href="#dashboard">{account.role === 'organizer' ? 'Dashboard' : 'My bookings'}</a>
                  <button type="button" onClick={logOut}>Log out</button>
                </>
              ) : (
                <a href={route.startsWith('organizer') ? '#organizer-login' : '#client-login'}>Log in</a>
              )}
            </div>
          )}
        </nav>
      </div>
      {screen}
    </>
  );
}
