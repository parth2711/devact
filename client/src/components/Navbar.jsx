import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion as Motion } from 'motion/react';
import {
  BarChart2, BookOpen, ChevronDown, Code2, FileEdit,
  Github, LayoutDashboard, Search, Settings, Trophy, User, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CardNav from './reactbits/CardNav';
import RubberSegment from './reactbits/RubberSegment';
import './Navbar.css';

const DESTINATIONS = [
  {
    path: '/dashboard',
    label: 'Dashboard',
    description: 'Overview, streak strip, footprint meter, and daily goals.',
    category: 'trackers',
    icon: LayoutDashboard,
    keywords: 'home workspace telemetry metrics streak goals',
  },
  {
    path: '/github',
    label: 'GitHub activity',
    description: 'Commits, pull requests, yearly calendar, and top languages.',
    category: 'trackers',
    icon: Github,
    keywords: 'commits contributions pull requests calendar',
  },
  {
    path: '/cp',
    label: 'Competitive programming',
    description: 'Codeforces rating curve, LeetCode stats, and skill decay.',
    category: 'trackers',
    icon: Code2,
    keywords: 'leetcode codeforces rating problems decay',
  },
  {
    path: '/repos',
    label: 'Repository visualizer',
    description: 'Interactive 3D wheel, file tree browser, language mix, and AI review.',
    category: 'trackers',
    icon: BarChart2,
    keywords: 'github languages repos visualizer architecture',
  },
  {
    path: '/practice',
    label: 'Practice review',
    description: 'Revisit unsolved attempts with direct editorial references.',
    category: 'tools',
    icon: FileEdit,
    keywords: 'failed problems editorials unsolved queue',
  },
  {
    path: '/contests',
    label: 'Contest calendar',
    description: 'Upcoming Codeforces and LeetCode rounds with timers.',
    category: 'tools',
    icon: Trophy,
    keywords: 'rounds schedule competitive contests',
  },
  {
    path: '/journal',
    label: 'Developer journal',
    description: 'Markdown work log with tags and keyword filtering.',
    category: 'tools',
    icon: BookOpen,
    keywords: 'notes markdown log diary',
  },
  {
    path: '/profile',
    label: 'Profile & handles',
    description: 'Connect GitHub, Codeforces, LeetCode, WakaTime, and packages.',
    category: 'settings',
    icon: User,
    keywords: 'connect accounts handles integrations',
  },
  {
    path: '/account',
    label: 'Account settings',
    description: 'Security, email credentials, and public profile URL.',
    category: 'settings',
    icon: Settings,
    keywords: 'password security preferences',
  },
];

const SEARCH_CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'trackers', label: 'Trackers' },
  { value: 'tools', label: 'Tools' },
  { value: 'settings', label: 'Settings' },
];

const ROUTE_LABELS = [
  ['/dashboard', 'Dashboard'],
  ['/github', 'GitHub'],
  ['/cp', 'CP Tracker'],
  ['/repos', 'Repos'],
  ['/practice', 'Practice'],
  ['/contests', 'Contests'],
  ['/journal', 'Journal'],
  ['/profile', 'Profile'],
  ['/account', 'Account'],
  ['/login', 'Sign in'],
  ['/register', 'Register'],
  ['/forgotpassword', 'Reset'],
  ['/preview', 'Preview'],
];

function getRouteLabel(pathname) {
  if (pathname === '/') return 'Overview';
  const match = ROUTE_LABELS.find(([prefix]) => pathname.startsWith(prefix));
  return match ? match[1] : 'Workspace';
}

function RouterLink({ href, to, children, ...rest }) {
  const target = to || href || '/';
  if (typeof target === 'string' && target.startsWith('/#')) {
    return <a href={target} {...rest}>{children}</a>;
  }
  return <Link to={target} {...rest}>{children}</Link>;
}

function PageSearch({ currentPath, onClose }) {
  const search = useRef(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selection, setSelection] = useState(0);
  const navigate = useNavigate();
  const listId = useId();

  const normalizedQuery = query.trim().toLowerCase();
  const matching = DESTINATIONS.filter((item) => {
    const matchesCat = category === 'all' || item.category === category;
    if (!matchesCat) return false;
    if (!normalizedQuery) return true;
    return `${item.label} ${item.description} ${item.path} ${item.keywords || ''}`
      .toLowerCase()
      .includes(normalizedQuery);
  });

  useEffect(() => {
    const frame = requestAnimationFrame(() => search.current?.focus());
    const onEscape = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onEscape, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onEscape, true);
    };
  }, [onClose]);

  const openPage = (item) => {
    if (!item) return;
    navigate(item.path);
    onClose();
  };

  const handleKeys = (event) => {
    if (!matching.length) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      openPage(matching[selection] || matching[0]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = (selection + step + matching.length) % matching.length;
      setSelection(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' });
    }
  };

  return createPortal(
    <div
      className="da-search-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <Motion.div
        className="da-nav-search-panel"
        initial={{ opacity: 0, y: -12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="da-nav-search-input">
          <Search aria-hidden="true" size={16} className="da-search-glyph" />
          <input
            ref={search}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelection(0);
            }}
            onKeyDown={handleKeys}
            placeholder="Jump to module, tracker, or setting..."
            role="combobox"
            aria-label="Find a page"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={matching.length ? `${listId}-${selection}` : undefined}
          />
          {query && (
            <button
              type="button"
              className="da-search-clear"
              onClick={() => {
                setQuery('');
                setSelection(0);
                search.current?.focus();
              }}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            className="da-search-close"
            onClick={(event) => {
              event.stopPropagation();
              onClose();
            }}
            aria-label="Close page search"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="da-search-filters">
          <RubberSegment
            ariaLabel="Filter destination category"
            size="sm"
            value={category}
            onChange={(val) => {
              setCategory(val);
              setSelection(0);
              search.current?.focus();
            }}
            items={SEARCH_CATEGORIES}
          />
          <span className="da-search-count">{matching.length} {matching.length === 1 ? 'route' : 'routes'}</span>
        </div>

        <ul className="da-nav-search-results" id={listId} role="listbox" aria-label="Workspace pages">
          {matching.map((item, index) => {
            const Icon = item.icon;
            const selected = index === selection;
            const isCurrent = currentPath === item.path;
            return (
              <li
                id={`${listId}-${index}`}
                key={item.path}
                role="option"
                aria-selected={selected}
                className={selected ? 'is-selected' : ''}
                onPointerMove={() => setSelection(index)}
                onClick={() => openPage(item)}
              >
                <span className="da-search-icon-box" aria-hidden="true">
                  <Icon size={15} />
                </span>
                <span className="da-search-meta">
                  <span className="da-search-title">{item.label}</span>
                  <span className="da-search-desc">{item.description}</span>
                </span>
                <span className={`da-search-tag ${isCurrent ? 'is-current' : ''}`}>
                  {isCurrent ? 'Current' : item.path}
                </span>
              </li>
            );
          })}
        </ul>

        {!matching.length && (
          <p className="da-nav-empty" role="status">
            No workspace modules match &ldquo;{query}&rdquo;.
          </p>
        )}

        <div className="da-search-footer">
          <span><kbd>↑↓</kbd> Navigate</span>
          <span><kbd>Enter</kbd> Open</span>
          <span><kbd>Esc</kbd> Dismiss</span>
        </div>
      </Motion.div>
    </div>,
    document.body,
  );
}

function Navigation({ pathname }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const headerRef = useRef(null);
  const closeTimerRef = useRef(0);

  const [expanded, setExpanded] = useState(false);
  const [pinnedByTap, setPinnedByTap] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const accountLabel = user?.name?.trim().split(/\s+/)[0] || 'Account';
  const routeLabel = getRouteLabel(pathname);
  const isShown = expanded || navOpen;

  useEffect(() => {
    if (!user) return;
    const shortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((current) => !current);
        setNavOpen(false);
        setPinnedByTap(false);
        setExpanded(false);
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, [user]);

  useEffect(() => () => window.clearTimeout(closeTimerRef.current), []);

  useEffect(() => {
    if (!isShown) return undefined;
    const onPointerDown = (event) => {
      const target = event.target;
      if (target instanceof Node && headerRef.current?.contains(target)) return;
      setNavOpen(false);
      setPinnedByTap(false);
      setExpanded(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setNavOpen(false);
      setPinnedByTap(false);
      setExpanded(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isShown]);

  const cancelRetract = () => {
    window.clearTimeout(closeTimerRef.current);
  };

  const scheduleRetract = () => {
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      if (!pinnedByTap && !navOpen) {
        setExpanded(false);
      }
    }, 300);
  };

  const handleHoverEnter = (e) => {
    if (e.pointerType === 'touch') return;
    cancelRetract();
    setExpanded(true);
  };

  const handleHoverLeave = (e) => {
    if (e.pointerType === 'touch') return;
    scheduleRetract();
  };

  const handleIslandTap = () => {
    cancelRetract();
    if (isShown) {
      setNavOpen(false);
      setPinnedByTap(false);
      setExpanded(false);
    } else {
      setPinnedByTap(true);
      setExpanded(true);
    }
  };

  const signOut = async () => {
    setNavOpen(false);
    setPinnedByTap(false);
    setExpanded(false);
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
        setPinnedByTap(false);
        setExpanded(false);
        setSearchOpen(true);
      }}
    >
      <Search size={14} aria-hidden="true" />
      <span>Search</span>
      <kbd>Ctrl K</kbd>
    </button>
  ) : null;

  return (
    <header
      ref={headerRef}
      className={`da-nav-shell ${isShown ? 'is-expanded' : ''}`}
      onPointerEnter={handleHoverEnter}
      onPointerLeave={handleHoverLeave}
    >
      <div className="da-nav-sensor" aria-hidden="true" />

      <button
        type="button"
        className="da-island-pill"
        onClick={handleIslandTap}
        aria-expanded={isShown}
        aria-label={isShown ? 'Retract navigation bar' : 'Expand navigation bar'}
      >
        <span className="da-nav-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        <span className="da-island-brand">DevAct</span>
        <span className="da-island-sep" aria-hidden="true" />
        <span className="da-island-route">{routeLabel}</span>
        <ChevronDown size={13} className="da-island-chevron" aria-hidden="true" />
      </button>

      <div className="da-island-drawer" aria-hidden={!isShown} inert={!isShown}>
        <CardNav
          logo={brandLogo}
          logoAlt="DevAct home"
          logoHref="/"
          items={navItems}
          cta={user ? { label: 'Dashboard', href: '/dashboard' } : { label: 'Create workspace', href: '/register' }}
          theme="dark"
          surface="glass"
          openOn="click"
          cardEffect="rise"
          showArrows={false}
          intro={false}
          maxWidth={960}
          cardHeight={156}
          open={navOpen}
          onOpenChange={(next) => {
            setNavOpen(next);
            if (!next && !pinnedByTap) scheduleRetract();
          }}
          linkComponent={RouterLink}
          onLinkClick={() => {
            setNavOpen(false);
            setPinnedByTap(false);
            setExpanded(false);
          }}
          rightSlot={searchTrigger}
        />
      </div>

      {searchOpen && user && <PageSearch currentPath={pathname} onClose={() => setSearchOpen(false)} />}
    </header>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  return <Navigation key={pathname} pathname={pathname} />;
}
