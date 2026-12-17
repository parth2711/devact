import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart2, BookOpen, Code2, FileEdit,
  Github, LayoutDashboard, Search, Settings, Trophy, User, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CardNav from './reactbits/CardNav';
import './Navbar.css';

const DESTINATIONS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/github', label: 'GitHub activity', icon: Github, keywords: 'commits contributions' },
  { path: '/cp', label: 'Competitive programming', icon: Code2, keywords: 'leetcode codeforces rating problems' },
  { path: '/repos', label: 'Repository visualizer', icon: BarChart2, keywords: 'github languages repos' },
  { path: '/practice', label: 'Practice review', icon: FileEdit },
  { path: '/contests', label: 'Contests', icon: Trophy },
  { path: '/journal', label: 'Developer journal', icon: BookOpen },
  { path: '/profile', label: 'Profile', icon: User, keywords: 'connect accounts' },
  { path: '/account', label: 'Account settings', icon: Settings },
];

function RouterLink({ href, to, children, ...rest }) {
  const target = to || href || '/';
  if (typeof target === 'string' && target.startsWith('/#')) {
    return <a href={target} {...rest}>{children}</a>;
  }
  return <Link to={target} {...rest}>{children}</Link>;
}

function PageSearch({ onClose }) {
  const dialog = useRef(null);
  const search = useRef(null);
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState(0);
  const navigate = useNavigate();
  const listId = useId();
  const matching = DESTINATIONS.filter((item) =>
    (item.label + ' ' + (item.keywords || '')).toLowerCase().includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    search.current?.focus();
    return () => node.close();
  }, []);

  const openPage = (item) => {
    if (!item) return;
    navigate(item.path);
    onClose();
  };

  const handleKeys = (event) => {
    if (!matching.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      openPage(matching[selection]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = (selection + step + matching.length) % matching.length;
      setSelection(next);
      document.getElementById(listId + '-' + next)?.scrollIntoView({ block: 'nearest' });
    }
  };

  return (
    <dialog
      className="da-nav-dialog"
      ref={dialog}
      aria-label="Find a page"
      onCancel={onClose}
      onClick={(event) => { if (event.target === dialog.current) onClose(); }}
    >
      <div className="da-nav-search-panel">
        <div className="da-nav-search-input">
          <Search aria-hidden="true" size={17} />
          <input
            ref={search}
            value={query}
            onChange={(event) => { setQuery(event.target.value); setSelection(0); }}
            onKeyDown={handleKeys}
            placeholder="Search pages..."
            role="combobox"
            aria-label="Find a page"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={matching.length ? listId + '-' + selection : undefined}
          />
          <button type="button" onClick={onClose} aria-label="Close page search">
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <ul className="da-nav-search-results" id={listId} role="listbox" aria-label="Workspace pages">
          {matching.map((item, index) => {
            const Icon = item.icon;
            return (
              <li
                id={listId + '-' + index}
                key={item.path}
                role="option"
                aria-selected={index === selection}
                onPointerMove={() => setSelection(index)}
                onClick={() => openPage(item)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{item.label}</span>
              </li>
            );
          })}
        </ul>
        {!matching.length && <p className="da-nav-empty" role="status">No pages match &ldquo;{query}&rdquo;.</p>}
      </div>
    </dialog>
  );
}

function Navigation() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const accountLabel = user?.name?.trim().split(/\s+/)[0] || 'Account';

  useEffect(() => {
    if (!user) return;
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((current) => !current);
        setNavOpen(false);
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [user]);

  const signOut = async () => {
    setNavOpen(false);
    await logout();
    navigate('/');
  };

  const navItems = user
    ? [
        {
          label: 'Trackers',
          description: 'Synced telemetry across repositories and competitive judges.',
          links: [
            { label: 'GitHub activity', href: '/github' },
            { label: 'Competitive programming', href: '/cp' },
            { label: 'Repository visualizer', href: '/repos' },
          ],
        },
        {
          label: 'Tools',
          description: 'Practice queues, contest schedules, and engineering notes.',
          links: [
            { label: 'Practice review', href: '/practice' },
            { label: 'Contest calendar', href: '/contests' },
            { label: 'Developer journal', href: '/journal' },
          ],
        },
        {
          label: accountLabel,
          description: 'Connected accounts, public profile, and security.',
          links: [
            { label: 'Dashboard', href: '/dashboard' },
            { label: 'Profile settings', href: '/profile' },
            { label: 'Account settings', href: '/account' },
            { label: 'Sign out', onClick: signOut },
          ],
        },
      ]
    : [
        {
          label: 'Platform',
          description: 'Centralized developer telemetry and daily snapshots.',
          links: [
            { label: 'Overview', href: '/' },
            { label: 'How it works', href: '/#workflow' },
            { label: 'Workspace preview', href: '/preview/workspace' },
          ],
        },
        {
          label: 'Integrations',
          description: 'Connect version control, judges, and editor timers.',
          links: [
            { label: 'GitHub and Repositories', href: '/preview/workspace' },
            { label: 'Codeforces and LeetCode', href: '/preview/workspace' },
            { label: 'WakaTime and Packages', href: '/preview/workspace' },
          ],
        },
        {
          label: 'Account',
          description: 'Access an existing workspace or register a new profile.',
          links: [
            { label: 'Sign in', href: '/login' },
            { label: 'Create workspace', href: '/register' },
          ],
        },
      ];

  const brandLogo = (
    <span className="da-nav-brand">
      <span className="da-nav-mark" aria-hidden="true"><i /><i /><i /><i /></span>
      <span>DevAct</span>
    </span>
  );

  const searchTrigger = user ? (
    <button
      type="button"
      className="da-nav-search-trigger"
      aria-label="Find a page"
      aria-keyshortcuts="Control+K Meta+K"
      onClick={() => {
        setNavOpen(false);
        setSearchOpen(true);
      }}
    >
      <Search size={14} aria-hidden="true" />
      <span>Search</span>
      <kbd>Ctrl K</kbd>
    </button>
  ) : null;

  return (
    <header className="da-nav-shell">
      <CardNav
        logo={brandLogo}
        logoAlt="DevAct home"
        logoHref="/"
        items={navItems}
        cta={user ? { label: 'Dashboard', href: '/dashboard' } : { label: 'Create workspace', href: '/register' }}
        theme="dark"
        surface="solid"
        openOn="click"
        cardEffect="rise"
        showArrows={false}
        intro={false}
        maxWidth={1120}
        cardHeight={156}
        open={navOpen}
        onOpenChange={setNavOpen}
        linkComponent={RouterLink}
        rightSlot={searchTrigger}
      />
      {searchOpen && user && <PageSearch onClose={() => setSearchOpen(false)} />}
    </header>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  return <Navigation key={pathname} />;
}
