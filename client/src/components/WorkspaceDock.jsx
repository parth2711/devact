import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Code2,
  FileEdit,
  FolderGit2,
  Github,
  GripVertical,
  LayoutDashboard,
  Trophy,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Dock from './reactbits/Dock';

const PUBLIC_PATHS = ['/', '/login', '/register', '/forgotpassword'];
const STORAGE_KEY = 'devact-dock-pos';
const MARGIN = 8;

function loadStoredPosition() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
      return { x: parsed.x, y: parsed.y };
    }
  } catch {
    /* ignore storage errors */
  }
  return null;
}

function clampPosition(x, y, el) {
  const width = el?.offsetWidth || 440;
  const height = el?.offsetHeight || 58;
  const maxX = Math.max(MARGIN, window.innerWidth - width - MARGIN);
  const maxY = Math.max(MARGIN, window.innerHeight - height - MARGIN);
  return {
    x: Math.min(Math.max(MARGIN, x), maxX),
    y: Math.min(Math.max(MARGIN, y), maxY),
  };
}

export default function WorkspaceDock() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const dragStateRef = useRef(null);
  const suppressClickRef = useRef(false);

  const [pos, setPos] = useState(loadStoredPosition);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setPos((prev) => (prev ? clampPosition(prev.x, prev.y, wrapperRef.current) : null));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const onPointerMove = (e) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        suppressClickRef.current = true;
        setDragging(true);
      }
      if (!drag.moved) return;
      const clamped = clampPosition(drag.originX + dx, drag.originY + dy, wrapperRef.current);
      setPos(clamped);
    };

    const onPointerUp = () => {
      const drag = dragStateRef.current;
      if (!drag) return;
      dragStateRef.current = null;
      setDragging(false);
      if (drag.moved) {
        setPos((current) => {
          if (current) {
            try {
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
            } catch {
              /* ignore storage errors */
            }
          }
          return current;
        });
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 50);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  if (!user) return null;
  if (
    PUBLIC_PATHS.includes(location.pathname) ||
    location.pathname.startsWith('/resetpassword') ||
    location.pathname.startsWith('/oauth') ||
    location.pathname.startsWith('/u/') ||
    location.pathname.startsWith('/preview')
  ) {
    return null;
  }

  const handlePointerDownCapture = (e) => {
    if (e.button !== 0) return;
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
  };

  const handleClickCapture = (e) => {
    if (!suppressClickRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    suppressClickRef.current = false;
  };

  const resetPosition = () => {
    setPos(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore storage errors */
    }
  };

  const items = [
    {
      icon: <LayoutDashboard size={18} />,
      label: 'Dashboard',
      active: location.pathname === '/dashboard',
      onClick: () => navigate('/dashboard'),
    },
    {
      icon: <Github size={18} />,
      label: 'GitHub',
      active: location.pathname === '/github',
      onClick: () => navigate('/github'),
    },
    {
      icon: <Code2 size={18} />,
      label: 'CP Tracker',
      active: location.pathname === '/cp',
      onClick: () => navigate('/cp'),
    },
    {
      icon: <FolderGit2 size={18} />,
      label: 'Repositories',
      active: location.pathname === '/repos',
      onClick: () => navigate('/repos'),
    },
    {
      icon: <FileEdit size={18} />,
      label: 'Practice Review',
      active: location.pathname === '/practice',
      onClick: () => navigate('/practice'),
    },
    {
      icon: <Trophy size={18} />,
      label: 'Contests',
      active: location.pathname === '/contests',
      onClick: () => navigate('/contests'),
    },
    {
      icon: <BookOpen size={18} />,
      label: 'Journal',
      active: location.pathname === '/journal',
      onClick: () => navigate('/journal'),
    },
    { separator: true },
    {
      icon: <User size={18} />,
      label: 'Profile',
      active: location.pathname === '/profile' || location.pathname === '/account',
      onClick: () => navigate('/profile'),
    },
  ];

  const wrapperStyle = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px`, bottom: 'auto', transform: 'none' }
    : undefined;

  return (
    <div
      ref={wrapperRef}
      className={`da-floating-dock${dragging ? ' is-dragging' : ''}`}
      style={wrapperStyle}
      onPointerDownCapture={handlePointerDownCapture}
      onClickCapture={handleClickCapture}
    >
      <button
        type="button"
        className="da-dock-grip"
        title="Drag dock anywhere (double-click to reset)"
        aria-label="Drag dock anywhere. Double-click to reset position."
        onDoubleClick={resetPosition}
      >
        <GripVertical size={14} aria-hidden="true" />
      </button>
      <Dock
        items={items}
        position="bottom"
        theme="dark"
        baseItemSize={42}
        magnification={58}
        distance={160}
        panelHeight={56}
        gap={8}
        accentColor="#3b82f6"
      />
    </div>
  );
}
