import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Gamepad2,
  BarChart3,
  Trophy,
  Settings,
  User,
  Search,
  Plus,
  Zap,
  Clock,
  Activity,
  ChevronRight,
  TrendingUp,
  Loader2
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---
interface Game {
  id: number;
  title: string;
  description: string;
  players: string;
  rating: number;
  status: 'Live' | 'Maintenance' | 'Development';
  image: string;
  link: string;
  snippet?: string;
  created_by?: string;
}

interface VisitPoint {
  day: string;
  visits: number;
}

interface VisitsData {
  chart: VisitPoint[];
  total: number;
  today: number;
}

interface Stats {
  new_followers: number;
  bug_reports: number;
  active_sessions: number;
}

type AppView = 'dashboard' | 'projects' | 'analytics' | 'auth';

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  age: number;
  sex?: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface AuthUser {
  id: number;
  name: string;
  email: string;
  age: number;
  sex?: string;
}

const AUTH_TOKEN_KEY = 'forge-auth-token';
const SEARCH_SUGGESTIONS_LIMIT = 6;

interface SearchSuggestion {
  gameId: number;
  gameTitle: string;
  createdBy: string;
  link: string;
  field: 'nombre' | 'creador' | 'enlace';
  completion: string;
  score: number;
}

const normalizeSearchValue = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

interface AnalyticsSummary {
  totalProjects: number;
  liveCount: number;
  livePercentage: number;
  totalVisits: number;
  todayVisits: number;
  avgDailyVisits: number;
  visitsByProject: { title: string; visits: number }[];
  statusBreakdown: { status: string; count: number; percentage: number }[];
  visitTrend: { day: string; visits: number }[];
}

// --- Components ---

const Navbar = ({
  activeView,
  onNavigate,
  onOpenAuth,
  searchQuery,
  onSearchQueryChange,
  suggestions,
  onSelectSuggestion,
}: {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  suggestions: SearchSuggestion[];
  onSelectSuggestion: (suggestion: SearchSuggestion) => void;
}) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [mobileSearchWidth, setMobileSearchWidth] = useState(220);
  const brandRef = useRef<HTMLDivElement | null>(null);
  const mobileSearchSlotRef = useRef<HTMLDivElement | null>(null);
  const hasSearchQuery = searchQuery.trim().length > 0;

  useEffect(() => {
    if (!isMobileSearchOpen) return;

    const updateMobileSearchWidth = () => {
      const brandRect = brandRef.current?.getBoundingClientRect();
      const slotRect = mobileSearchSlotRef.current?.getBoundingClientRect();
      if (!brandRect || !slotRect) return;

      const desiredWidth = slotRect.right - (brandRect.right + 8);
      const boundedWidth = Math.max(140, Math.min(desiredWidth, window.innerWidth - 24));
      setMobileSearchWidth(boundedWidth);
    };

    updateMobileSearchWidth();
    window.addEventListener('resize', updateMobileSearchWidth);
    return () => window.removeEventListener('resize', updateMobileSearchWidth);
  }, [isMobileSearchOpen]);

  const handleSearchChange = (value: string) => {
    onSearchQueryChange(value);
    if (value.trim().length > 0) {
      onNavigate('projects');
    }
  };

  const closeSearchPanels = () => {
    setIsSearchOpen(false);
    setIsMobileSearchOpen(false);
  };

  const handleSearchSubmit = () => {
    const firstSuggestion = suggestions[0];
    if (firstSuggestion) {
      onSelectSuggestion(firstSuggestion);
    } else {
      onNavigate('projects');
    }
    closeSearchPanels();
  };

  const suggestionsContent = suggestions.length === 0 ? (
    <div className="px-3 py-2 text-xs text-slate-400">
      Sin sugerencias. Prueba con nombre, creador o enlace.
    </div>
  ) : (
    <div className="space-y-1">
      {suggestions.map(suggestion => (
        <button
          type="button"
          key={`${suggestion.gameId}-${suggestion.field}-${suggestion.completion}`}
          onMouseDown={event => {
            event.preventDefault();
            onSelectSuggestion(suggestion);
            closeSearchPanels();
          }}
          className="w-full text-left px-3 py-2 rounded-xl hover:bg-white/10 transition-colors"
        >
          <p className="text-sm font-semibold text-white truncate">{suggestion.gameTitle}</p>
          <p className="text-xs text-slate-400 truncate">
            Autocompletar {suggestion.field}: {suggestion.completion}
          </p>
        </button>
      ))}
    </div>
  );

  return (
    <nav className="sticky top-0 z-50 h-[72px] glass flex items-center justify-between px-4 md:px-8">
      <div className="flex items-center gap-3" ref={brandRef}>
        <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center shadow-neon">
          <Gamepad2 className="text-white w-6 h-6" />
        </div>
        <span className="text-xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
          THE FORGE
        </span>
      </div>

      <div className="hidden md:flex items-center gap-8">
        <button
          onClick={() => onNavigate('dashboard')}
          className={cn('nav-link flex items-center gap-2', activeView === 'dashboard' && 'active text-white')}
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </button>
        <button
          onClick={() => onNavigate('projects')}
          className={cn('nav-link flex items-center gap-2', activeView === 'projects' && 'active text-white')}
        >
          <Gamepad2 className="w-4 h-4" />
          Projects
        </button>
        <button
          onClick={() => onNavigate('analytics')}
          className={cn('nav-link flex items-center gap-2', activeView === 'analytics' && 'active text-white')}
        >
          <BarChart3 className="w-4 h-4" />
          Analytics
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            value={searchQuery}
            placeholder="Buscar por nombre, creador o enlace..."
            onFocus={() => setIsSearchOpen(true)}
            onBlur={() => window.setTimeout(() => setIsSearchOpen(false), 120)}
            onChange={event => {
              handleSearchChange(event.target.value);
              setIsSearchOpen(true);
            }}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                closeSearchPanels();
                return;
              }
              if (event.key === 'Enter') {
                event.preventDefault();
                handleSearchSubmit();
              }
            }}
            className="bg-slate-800/50 border border-white/10 rounded-full pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all w-72"
          />

          {isSearchOpen && hasSearchQuery && (
            <div className="absolute top-full mt-2 w-full glass border border-white/10 rounded-2xl p-2 z-[60]">
              {suggestionsContent}
            </div>
          )}
        </div>
        <div className="sm:hidden relative w-10 h-10" ref={mobileSearchSlotRef}>
          {!isMobileSearchOpen && (
            <button
              type="button"
              onClick={() => {
                setIsMobileSearchOpen(true);
                setIsSearchOpen(false);
                if (searchQuery.trim().length > 0) {
                  onNavigate('projects');
                }
              }}
              className="w-10 h-10 rounded-full border border-white/10 bg-slate-800/50 text-slate-300 hover:text-white hover:border-primary/40 transition-colors flex items-center justify-center"
              aria-label="Abrir búsqueda"
            >
              <Search className="w-5 h-5" />
            </button>
          )}

          <AnimatePresence>
            {isMobileSearchOpen && (
              <motion.div
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                exit={{ opacity: 0, scaleX: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                style={{ width: mobileSearchWidth }}
                className="absolute right-0 top-1/2 -translate-y-1/2 origin-right z-[70]"
              >
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input
                    autoFocus
                    type="text"
                    value={searchQuery}
                    placeholder="Buscar proyectos..."
                    onFocus={() => setIsMobileSearchOpen(true)}
                    onBlur={() => window.setTimeout(() => setIsMobileSearchOpen(false), 120)}
                    onChange={event => handleSearchChange(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Escape') {
                        closeSearchPanels();
                        return;
                      }
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleSearchSubmit();
                      }
                    }}
                    className="w-full bg-slate-800/90 border border-white/15 rounded-full pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                  />
                </div>

                {hasSearchQuery && (
                  <div className="mt-2 glass border border-white/10 rounded-xl p-2 bg-background/70">
                    {suggestionsContent}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button
          onClick={onOpenAuth}
          className={cn(
            "w-10 h-10 rounded-full border-2 border-primary/30 p-0.5 hover:border-primary/70 transition-colors",
            isMobileSearchOpen && "hidden sm:block"
          )}
          aria-label="Abrir login"
        >
          <span className="w-full h-full rounded-full bg-slate-800 flex items-center justify-center text-slate-300 hover:text-white transition-colors">
            <User className="w-5 h-5" />
          </span>
        </button>
      </div>
    </nav>
  );
};

const PerformanceHUD: React.FC<{ visitsData: VisitsData }> = ({ visitsData }) => {
  const weekTotal = visitsData.chart.reduce((acc, d) => acc + d.visits, 0);

  return (
    <div className="glass p-6 rounded-radius-xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-display flex items-center gap-2">
            <Activity className="text-accent w-5 h-5" />
            Project Clicks
          </h3>
          <p className="text-sm text-slate-400">Veces que entraron a tus proyectos (últimos 7 días)</p>
        </div>
        <div className="flex gap-2">
          <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-medium border border-emerald-500/20 flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live
          </span>
        </div>
      </div>

      <div className="h-[180px] md:h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={visitsData.chart}>
            <defs>
              <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
            <XAxis
              dataKey="day"
              stroke="#94A3B8"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#94A3B8"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
              itemStyle={{ color: '#F8FAFC' }}
              formatter={(value: number) => [value, 'Clicks']}
            />
            <Area
              type="monotone"
              dataKey="visits"
              stroke="#6366F1"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorVisits)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-3 gap-4 mt-6">
        <div className="p-4 bg-white/5 rounded-xl border border-white/5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Total Clicks</p>
          <p className="text-xl font-display font-bold text-accent">{visitsData.total}</p>
        </div>
        <div className="p-4 bg-white/5 rounded-xl border border-white/5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Hoy</p>
          <p className="text-xl font-display font-bold text-primary">{visitsData.today}</p>
        </div>
        <div className="p-4 bg-white/5 rounded-xl border border-white/5">
          <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Esta Semana</p>
          <p className="text-xl font-display font-bold text-secondary">{weekTotal}</p>
        </div>
      </div>
    </div>
  );
};

const GameCard: React.FC<{ game: Game; onDelete: (id: number) => void; onVisit: (id: number) => void }> = ({ game, onDelete, onVisit }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      className="glass rounded-radius-xl overflow-hidden group cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ y: -5 }}
    >
      <div className="relative h-48 overflow-hidden">
        <AnimatePresence mode="wait">
          {!isHovered || !game.snippet ? (
            <motion.img
              key="static"
              src={game.image}
              alt={game.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          ) : (
            <motion.video
              key="video"
              src={game.snippet}
              autoPlay
              muted
              loop
              className="w-full h-full object-cover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>
        <div className="absolute top-3 right-3 flex gap-2">
          <span className={cn(
            "px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest",
            game.status === 'Live' ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" :
            game.status === 'Maintenance' ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30" :
            "bg-blue-500/20 text-blue-400 border border-blue-500/30"
          )}>
            {game.status}
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h4 className="text-lg font-display group-hover:text-primary transition-colors">{game.title}</h4>
            <p className="text-xs text-slate-400 line-clamp-1">{game.description}</p>
            <p className="text-[11px] text-slate-500 mt-1">Creado por: {game.created_by || 'Anonimo'}</p>
          </div>
          <div className="flex items-center gap-1 text-accent">
            <TrendingUp className="w-3 h-3" />
            <span className="text-xs font-bold">{game.players}</span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-4">
          <button
            onClick={() => onDelete(game.id)}
            className="text-xs text-slate-500 hover:text-red-400 transition-colors"
          >
            Eliminar
          </button>
          <a
            href={game.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onVisit(game.id)}
            className="flex items-center gap-1 text-xs font-bold text-accent hover:text-white transition-colors"
          >
            PLAY NOW <ChevronRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </motion.div>
  );
};

const StudioPanel: React.FC<{
  games: Game[];
  topProject: { title: string; visits: number } | null;
}> = ({ games, topProject }) => {
  const topGame = topProject ? games.find(g => g.title === topProject.title) : null;

  return (
    <div className="glass p-6 rounded-radius-xl">
      <h3 className="text-lg font-display flex items-center gap-2 mb-6">
        <Trophy className="text-yellow-400 w-5 h-5" />
        Dev Milestones
      </h3>

      <div className="p-4 bg-white/5 rounded-xl border border-white/5 mb-5">
        <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Proyectos en la plataforma</p>
        <p className="text-3xl font-display font-bold text-primary">{games.length}</p>
      </div>

      <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-3">Proyecto más popular</p>
      {topGame ? (
        <div className="rounded-xl overflow-hidden border border-white/5">
          <div className="relative h-32">
            <img src={topGame.image} alt={topGame.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <div className="absolute bottom-0 left-0 p-3">
              <h4 className="font-bold text-sm">{topGame.title}</h4>
            </div>
          </div>
          <div className="p-3 flex items-center justify-between bg-white/5">
            <span className="text-xs text-slate-400">Total clicks</span>
            <span className="text-accent font-bold text-sm flex items-center gap-1">
              <Zap className="w-3 h-3" />
              {topProject!.visits}
            </span>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500 text-center py-4">
          {games.length === 0 ? 'Agrega tu primer proyecto.' : 'Aún no hay clicks registrados.'}
        </p>
      )}
    </div>
  );
};

const BottomNav = ({
  activeView,
  onNavigate,
}: {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}) => (
  <nav
    className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-white/10 flex items-center justify-around"
    style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 12px)' }}
  >
    {(
      [
        { view: 'dashboard', icon: LayoutDashboard, label: 'Home' },
        { view: 'projects', icon: Gamepad2, label: 'Projects' },
        { view: 'analytics', icon: BarChart3, label: 'Analytics' },
      ] as { view: AppView; icon: React.FC<{ className?: string }>; label: string }[]
    ).map(({ view, icon: Icon, label }) => (
      <button
        key={view}
        onClick={() => onNavigate(view)}
        className={cn(
          'flex flex-col items-center gap-1 py-3 px-5 transition-colors',
          activeView === view ? 'text-primary' : 'text-slate-400'
        )}
      >
        <Icon className="w-5 h-5" />
        <span className="text-[10px] font-medium">{label}</span>
      </button>
    ))}
  </nav>
);

const ProjectsView = ({
  games,
  totalGames,
  searchQuery,
  loading,
  onCreateProject,
  onDelete,
  onVisit,
}: {
  games: Game[];
  totalGames: number;
  searchQuery: string;
  loading: boolean;
  onCreateProject: () => void;
  onDelete: (id: number) => void;
  onVisit: (id: number) => void;
}) => {
  const hasSearch = searchQuery.trim().length > 0;
  const live = games.filter(g => g.status === 'Live').length;
  const maintenance = games.filter(g => g.status === 'Maintenance').length;
  const development = games.filter(g => g.status === 'Development').length;

  return (
    <div className="space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-primary mb-3">Projects Workspace</p>
          <h1 className="text-4xl md:text-5xl font-display mb-3">Portfolio Planner</h1>
          <p className="text-slate-400 max-w-2xl">
            Todos tus proyectos reales — gestiona su estado y accede a ellos directamente.
          </p>
          {hasSearch && (
            <p className="text-xs text-accent mt-2">
              Mostrando resultados para: <span className="font-semibold">{searchQuery}</span>
            </p>
          )}
        </div>
        <button onClick={onCreateProject} className="btn-primary flex items-center justify-center gap-2 w-full lg:w-auto">
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Project list */}
        <div className="xl:col-span-2 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
          ) : games.length === 0 ? (
            hasSearch ? (
              <div className="glass rounded-radius-xl border border-white/10 flex flex-col items-center justify-center p-16">
                <p className="text-slate-300 font-display text-lg text-center mb-2">
                  No encontramos proyectos para "{searchQuery}".
                </p>
                <p className="text-sm text-slate-500 text-center">
                  Prueba autocompletar por nombre, creador o enlace.
                </p>
              </div>
            ) : (
              <div
                onClick={onCreateProject}
                className="glass rounded-radius-xl border-dashed border-2 border-white/10 flex flex-col items-center justify-center p-16 cursor-pointer hover:border-primary/50 transition-colors"
              >
                <Plus className="w-10 h-10 text-slate-500 mb-3" />
                <p className="text-slate-400 font-display">No tienes proyectos aún. Crea el primero.</p>
              </div>
            )
          ) : (
            games.map(game => (
              <div key={game.id} className="glass p-5 rounded-radius-xl">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                  <div className="flex items-start gap-4">
                    {game.image && (
                      <img
                        src={game.image}
                        alt={game.title}
                        className="w-16 h-16 rounded-xl object-cover flex-shrink-0 bg-slate-800"
                      />
                    )}
                     <div>
                       <span className="text-[10px] uppercase tracking-widest text-slate-500">#{game.id}</span>
                       <h3 className="text-xl font-display mb-1">{game.title}</h3>
                       {game.description && (
                         <p className="text-sm text-slate-400 line-clamp-2">{game.description}</p>
                       )}
                       <p className="text-xs text-slate-500 mt-1">Creado por: {game.created_by || 'Anonimo'}</p>
                     </div>
                  </div>

                  <span className={cn(
                    'self-start text-xs px-3 py-1 rounded-full font-semibold border flex-shrink-0',
                    game.status === 'Live' && 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
                    game.status === 'Maintenance' && 'text-yellow-300 border-yellow-500/30 bg-yellow-500/10',
                    game.status === 'Development' && 'text-blue-300 border-blue-500/30 bg-blue-500/10',
                  )}>
                    {game.status}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-accent" />
                      {game.players} players
                    </span>
                    <span>⭐ {game.rating.toFixed(1)}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => onDelete(game.id)}
                      className="text-xs text-slate-500 hover:text-red-400 transition-colors"
                    >
                      Eliminar
                    </button>
                    <a
                      href={game.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onVisit(game.id)}
                      className="flex items-center gap-1 text-xs font-bold text-accent hover:text-white transition-colors"
                    >
                      Abrir <ChevronRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="glass p-6 rounded-radius-xl">
            <h3 className="text-lg font-display mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-secondary" />
              Portfolio
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Total proyectos</span>
                <span className="font-semibold text-white">
                  {hasSearch ? `${games.length} / ${totalGames}` : totalGames}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Live</span>
                <span className="font-semibold text-emerald-300">{live}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">En desarrollo</span>
                <span className="font-semibold text-blue-300">{development}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Mantenimiento</span>
                <span className="font-semibold text-yellow-300">{maintenance}</span>
              </div>
            </div>
          </div>

          <div className="glass p-6 rounded-radius-xl bg-gradient-to-br from-primary/10 to-transparent">
            <h3 className="text-lg font-display mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent" />
              Últimos añadidos
            </h3>
            {games.length === 0 ? (
              <p className="text-slate-500 text-sm">Sin proyectos todavía.</p>
            ) : (
              <div className="space-y-3">
                {[...games].slice(0, 4).map(game => (
                  <div key={game.id} className="p-3 rounded-xl bg-white/5 border border-white/5">
                    <p className="text-sm font-semibold truncate">{game.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{game.status} · {game.created_by || 'Anonimo'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const STATUS_COLORS: Record<string, string> = {
  Live: 'text-emerald-400',
  Maintenance: 'text-yellow-400',
  Development: 'text-blue-400',
};

const AnalyticsView = () => {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/analytics/summary')
      .then(r => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const topVisits = data.visitsByProject[0]?.visits ?? 1;

  const kpis = [
    { label: 'Total Proyectos', value: String(data.totalProjects), sub: `${data.liveCount} en vivo`, positive: true },
    { label: 'Proyectos Live', value: `${data.livePercentage}%`, sub: `del portafolio`, positive: data.livePercentage > 0 },
    { label: 'Clicks Totales', value: String(data.totalVisits), sub: 'todas las visitas', positive: true },
    { label: 'Promedio Diario', value: String(data.avgDailyVisits), sub: 'clicks/día (7d)', positive: data.avgDailyVisits > 0 },
  ];

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs uppercase tracking-[0.2em] text-accent mb-3">Analytics Console</p>
        <h1 className="text-4xl md:text-5xl font-display mb-3">Growth Intelligence</h1>
        <p className="text-slate-400 max-w-2xl">
          Datos reales de tus proyectos — clicks, distribución de status y tendencia de visitas.
        </p>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(kpi => (
          <div key={kpi.label} className="glass p-5 rounded-radius-xl">
            <p className="text-xs uppercase tracking-widest text-slate-500 mb-2">{kpi.label}</p>
            <p className="text-3xl font-display mb-1">{kpi.value}</p>
            <p className={cn('text-xs font-semibold', kpi.positive ? 'text-emerald-300' : 'text-slate-500')}>
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Visit Trend Chart */}
        <div className="xl:col-span-2 glass p-6 rounded-radius-xl">
          <h3 className="text-lg font-display mb-1">Tendencia de Clicks</h3>
          <p className="text-sm text-slate-400 mb-6">Últimos 7 días · {data.totalVisits} clicks totales</p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.visitTrend}>
                <defs>
                  <linearGradient id="visitsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="day" stroke="#94A3B8" tickLine={false} axisLine={false} />
                <YAxis stroke="#94A3B8" tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                  itemStyle={{ color: '#F8FAFC' }}
                  formatter={(v: number) => [v, 'Clicks']}
                />
                <Area type="monotone" dataKey="visits" stroke="#22D3EE" fillOpacity={1} fill="url(#visitsFill)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="glass p-6 rounded-radius-xl">
          <h3 className="text-lg font-display mb-1">Estado del Portafolio</h3>
          <p className="text-sm text-slate-400 mb-6">{data.totalProjects} proyecto{data.totalProjects !== 1 ? 's' : ''} en total</p>
          {data.statusBreakdown.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">Agrega proyectos para ver el breakdown.</p>
          ) : (
            <div className="space-y-5">
              {data.statusBreakdown.map(s => (
                <div key={s.status}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={cn('text-sm font-semibold', STATUS_COLORS[s.status] ?? 'text-slate-300')}>{s.status}</span>
                    <span className="text-sm text-slate-400">{s.count} · <span className="text-white font-bold">{s.percentage}%</span></span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-primary to-accent"
                      initial={{ width: 0 }}
                      animate={{ width: `${s.percentage}%` }}
                      transition={{ duration: 0.8 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clicks by Project */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="glass p-6 rounded-radius-xl">
          <h3 className="text-lg font-display mb-1">Clicks por Proyecto</h3>
          <p className="text-sm text-slate-400 mb-6">Ranking de visitas acumuladas</p>
          {data.visitsByProject.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">No hay proyectos aún.</p>
          ) : (
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.visitsByProject} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                  <XAxis type="number" stroke="#94A3B8" tickLine={false} axisLine={false} allowDecimals={false} />
                  <YAxis type="category" dataKey="title" stroke="#94A3B8" tickLine={false} axisLine={false} width={110} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ color: '#F8FAFC' }}
                    formatter={(v: number) => [v, 'Clicks']}
                  />
                  <Bar dataKey="visits" fill="#6366F1" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Per-project detail table */}
        <div className="glass p-6 rounded-radius-xl">
          <h3 className="text-lg font-display mb-1">Detalle por Proyecto</h3>
          <p className="text-sm text-slate-400 mb-6">% del total de clicks</p>
          {data.visitsByProject.length === 0 ? (
            <p className="text-slate-500 text-sm text-center py-8">Sin datos todavía.</p>
          ) : (
            <div className="space-y-3">
              {data.visitsByProject.map((p, i) => {
                const pct = data.totalVisits > 0 ? +((p.visits / data.totalVisits) * 100).toFixed(1) : 0;
                return (
                  <div key={p.title} className="p-3 rounded-xl bg-white/5 border border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 w-4">#{i + 1}</span>
                        <span className="text-sm font-semibold truncate max-w-[160px]">{p.title}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400">{p.visits} clicks</span>
                        <span className="text-xs font-bold text-accent">{pct}%</span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-accent to-primary"
                        style={{ width: `${topVisits > 0 ? (p.visits / topVisits) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AuthView = ({
  onRegister,
  onLogin,
  onBack,
}: {
  onRegister: (user: RegisterInput) => Promise<void>;
  onLogin: (credentials: LoginInput) => Promise<AuthUser>;
  onBack: () => void;
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    password: '',
    age: '',
    sex: '',
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = registerData.name.trim();
    const email = registerData.email.trim().toLowerCase();
    const password = registerData.password;
    const age = Number(registerData.age);
    const sex = registerData.sex.trim();

    if (!name || !email || !password || !registerData.age) {
      setMessage({ type: 'error', text: 'Completa nombre, mail, contraseña y edad.' });
      return;
    }

    if (!Number.isInteger(age) || age < 1) {
      setMessage({ type: 'error', text: 'La edad debe ser un número válido mayor a 0.' });
      return;
    }

    setLoading(true);
    try {
      await onRegister({
        name,
        email,
        password,
        age,
        sex: sex || undefined,
      });
      setMessage({ type: 'success', text: 'Registro creado. Ahora inicia sesión.' });
      setMode('login');
      setLoginData({ email, password: '' });
      setRegisterData({ name: '', email: '', password: '', age: '', sex: '' });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'No se pudo registrar la cuenta.' });
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginData.email.trim().toLowerCase();
    const password = loginData.password;

    if (!email || !password) {
      setMessage({ type: 'error', text: 'Ingresa mail y contraseña.' });
      return;
    }

    setLoading(true);
    try {
      const user = await onLogin({ email, password });
      setMessage({ type: 'success', text: `Bienvenido, ${user.name}.` });
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Credenciales inválidas.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="glass p-8 rounded-radius-xl">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-accent mb-2">Cuenta</p>
            <h1 className="text-3xl font-display">{mode === 'login' ? 'Iniciar sesión' : 'Registro'}</h1>
          </div>
          <button onClick={onBack} className="text-sm text-slate-400 hover:text-white transition-colors">
            Volver
          </button>
        </div>

        <div className="flex gap-2 bg-slate-900/40 p-1 rounded-xl mb-6 border border-white/10">
          <button
            onClick={() => {
              setMode('login');
              setMessage(null);
            }}
            disabled={loading}
            className={cn(
              'flex-1 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60',
              mode === 'login' ? 'bg-primary/20 text-white' : 'text-slate-400 hover:text-white'
            )}
          >
            Login
          </button>
          <button
            onClick={() => {
              setMode('register');
              setMessage(null);
            }}
            disabled={loading}
            className={cn(
              'flex-1 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-60',
              mode === 'register' ? 'bg-primary/20 text-white' : 'text-slate-400 hover:text-white'
            )}
          >
            Registro
          </button>
        </div>

        {message && (
          <div
            className={cn(
              'mb-5 p-3 rounded-xl text-sm border',
              message.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                : 'bg-red-500/10 border-red-500/20 text-red-300'
            )}
          >
            {message.text}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Mail</label>
              <input
                type="email"
                value={loginData.email}
                onChange={e => setLoginData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="tu@mail.com"
                required
              />
            </div>
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Contraseña</label>
              <input
                type="password"
                value={loginData.password}
                onChange={e => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="********"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
              {loading ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Nombre</label>
              <input
                type="text"
                value={registerData.name}
                onChange={e => setRegisterData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="Tu nombre"
                required
              />
            </div>
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Mail</label>
              <input
                type="email"
                value={registerData.email}
                onChange={e => setRegisterData(prev => ({ ...prev, email: e.target.value }))}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="tu@mail.com"
                required
              />
            </div>
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Contraseña</label>
              <input
                type="password"
                value={registerData.password}
                onChange={e => setRegisterData(prev => ({ ...prev, password: e.target.value }))}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="********"
                required
              />
            </div>
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Edad</label>
              <input
                type="number"
                min={1}
                value={registerData.age}
                onChange={e => setRegisterData(prev => ({ ...prev, age: e.target.value }))}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                placeholder="18"
                required
              />
            </div>
            <div>
              <label className="text-sm text-slate-300 mb-1 block">Sexo (opcional)</label>
              <select
                value={registerData.sex}
                onChange={e => setRegisterData(prev => ({ ...prev, sex: e.target.value }))}
                className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="">Prefiero no decirlo</option>
                <option value="Femenino">Femenino</option>
                <option value="Masculino">Masculino</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
              {loading ? 'Registrando...' : 'Registrarme'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

const CreateProjectModal = ({
  isOpen,
  onClose,
  onCreated,
  createdBy,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (game: Game) => void;
  createdBy: string;
}) => {
  const [formData, setFormData] = useState({ title: '', description: '', imageUrl: '', link: '' });
  const [imageData, setImageData] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [imageLabel, setImageLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLocalImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxImageSizeBytes = 5 * 1024 * 1024;
    if (!file.type.startsWith('image/')) {
      setError('Selecciona un archivo de imagen valido.');
      return;
    }
    if (file.size > maxImageSizeBytes) {
      setError('La imagen debe pesar menos de 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('No se pudo procesar la imagen seleccionada.');
        return;
      }
      setImageData(reader.result);
      setImagePreview(reader.result);
      setImageLabel(file.name);
      setFormData(prev => ({ ...prev, imageUrl: '' }));
      setError('');
    };
    reader.onerror = () => {
      setError('No se pudo leer la imagen seleccionada.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
      const res = await fetch('/api/games', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          image: imageData || formData.imageUrl || undefined,
          link: formData.link,
          createdBy,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al crear el proyecto');
      }
      const game: Game = await res.json();
      onCreated(game);
      setFormData({ title: '', description: '', imageUrl: '', link: '' });
      setImageData('');
      setImagePreview('');
      setImageLabel('');
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Error al crear el proyecto');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center sm:justify-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-background/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 60 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full sm:max-w-lg glass p-6 sm:p-8 rounded-t-2xl sm:rounded-radius-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-5 sm:hidden" />
            <h2 className="text-2xl font-display mb-6 flex items-center gap-2">
              <Plus className="text-primary" />
              Add New Web Project
            </h2>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Project Name</label>
                <input
                  required
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g. Cyber Strike"
                  className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Description</label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  placeholder="Tell us about your game..."
                  className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Game URL (Link)</label>
                <input
                  required
                  type="url"
                  value={formData.link}
                  onChange={e => setFormData({...formData, link: e.target.value})}
                  placeholder="https://yourgame.com"
                  className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Project Image (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLocalImageSelected}
                  className="w-full text-sm file:mr-4 file:rounded-xl file:border-0 file:bg-primary/20 file:px-4 file:py-2 file:text-primary hover:file:bg-primary/30 text-slate-300"
                />
                <p className="text-xs text-slate-500 mt-2">
                  Puedes subir una imagen desde tu dispositivo o pegar una URL.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Image URL (Optional)</label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={e => {
                    const value = e.target.value;
                    setFormData(prev => ({ ...prev, imageUrl: value }));
                    if (value.trim().length > 0) {
                      setImageData('');
                      setImagePreview(value);
                      setImageLabel('URL externa');
                    } else {
                      setImagePreview('');
                      setImageLabel('');
                    }
                  }}
                  placeholder="https://image-host.com/cover.png"
                  className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>

              {imagePreview && (
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <p className="text-xs text-slate-400 mb-2">Preview: {imageLabel}</p>
                  <img
                    src={imagePreview}
                    alt="Project preview"
                    className="h-36 w-full rounded-lg object-cover"
                  />
                </div>
              )}

              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-6 py-3 rounded-xl font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 btn-primary flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {loading ? 'Guardando...' : 'Create Project'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default function App() {
  const [games, setGames] = useState<Game[]>([]);
  const [visitsData, setVisitsData] = useState<VisitsData>({ chart: [], total: 0, today: 0 });
  const [stats, setStats] = useState<Stats | null>(null);
  const [topProject, setTopProject] = useState<{ title: string; visits: number } | null>(null);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loadingGames, setLoadingGames] = useState(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const currentUserName = currentUser?.name || 'Creator';
  const normalizedSearchQuery = useMemo(() => normalizeSearchValue(searchQuery), [searchQuery]);

  const fetchVisits = () =>
    fetch('/api/analytics/visits').then(r => r.json()).then(setVisitsData).catch(console.error);

  useEffect(() => {
    Promise.all([
      fetch('/api/games').then(r => r.json()),
      fetch('/api/analytics/visits').then(r => r.json()),
      fetch('/api/analytics/stats').then(r => r.json()),
      fetch('/api/analytics/summary').then(r => r.json()),
    ]).then(([gamesData, visitsRes, statsRes, summaryRes]) => {
      setGames(gamesData);
      setVisitsData(visitsRes);
      setStats(statsRes);
      const top = (summaryRes as AnalyticsSummary)?.visitsByProject?.[0];
      setTopProject(top ?? null);
    }).catch(console.error).finally(() => setLoadingGames(false));
  }, []);

  useEffect(() => {
    const token = window.localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) return;

    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async res => {
        const data = await res.json() as { user?: AuthUser; error?: string };
        if (!res.ok || !data.user) {
          throw new Error(data.error || 'Sesión inválida');
        }
        return data.user;
      })
      .then(setCurrentUser)
      .catch(() => {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
      });
  }, []);

  const handleGameCreated = (game: Game) => {
    setGames(prev => [game, ...prev]);
  };

  const handleDeleteGame = async (id: number) => {
    await fetch(`/api/games/${id}`, { method: 'DELETE' });
    setGames(prev => prev.filter(g => g.id !== id));
  };

  const handleVisit = (id: number) => {
    fetch(`/api/games/${id}/visit`, { method: 'POST' })
      .then(() => fetchVisits())
      .catch(console.error);
  };

  const handleRegister = async (user: RegisterInput) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
    });
    const data = await res.json() as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'No se pudo registrar la cuenta');
    }
  };

  const handleLogin = async (credentials: LoginInput): Promise<AuthUser> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const data = await res.json() as { token?: string; user?: AuthUser; error?: string };
    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || 'Credenciales inválidas');
    }
    window.localStorage.setItem(AUTH_TOKEN_KEY, data.token);
    setCurrentUser(data.user);
    setActiveView('dashboard');
    return data.user;
  };

  const filteredGames = useMemo(() => {
    if (!normalizedSearchQuery) return games;
    return games.filter(game =>
      [game.title, game.created_by || 'Anonimo', game.link]
        .some(value => normalizeSearchValue(value).includes(normalizedSearchQuery))
    );
  }, [games, normalizedSearchQuery]);

  const searchSuggestions = useMemo(() => {
    if (!normalizedSearchQuery) return [] as SearchSuggestion[];

    return games
      .map(game => {
        const fields: { field: SearchSuggestion['field']; value: string }[] = [
          { field: 'nombre', value: game.title },
          { field: 'creador', value: game.created_by || 'Anonimo' },
          { field: 'enlace', value: game.link },
        ];

        let bestMatch: SearchSuggestion | null = null;

        for (const item of fields) {
          const normalizedValue = normalizeSearchValue(item.value);
          if (!normalizedValue.includes(normalizedSearchQuery)) continue;

          const tokens = normalizedValue.split(/[\s./:_?#=&-]+/).filter(Boolean);
          const score = normalizedValue.startsWith(normalizedSearchQuery)
            ? 3
            : tokens.some(token => token.startsWith(normalizedSearchQuery))
              ? 2
              : 1;

          const candidate: SearchSuggestion = {
            gameId: game.id,
            gameTitle: game.title,
            createdBy: game.created_by || 'Anonimo',
            link: game.link,
            field: item.field,
            completion: item.value,
            score,
          };

          if (!bestMatch || candidate.score > bestMatch.score) {
            bestMatch = candidate;
            continue;
          }

          if (
            bestMatch &&
            candidate.score === bestMatch.score &&
            candidate.completion.length < bestMatch.completion.length
          ) {
            bestMatch = candidate;
          }
        }

        return bestMatch;
      })
      .filter((item): item is SearchSuggestion => item !== null)
      .sort((a, b) =>
        b.score - a.score ||
        a.completion.length - b.completion.length ||
        a.gameTitle.localeCompare(b.gameTitle)
      )
      .slice(0, SEARCH_SUGGESTIONS_LIMIT);
  }, [games, normalizedSearchQuery]);

  const handleSelectSuggestion = (suggestion: SearchSuggestion) => {
    setSearchQuery(suggestion.completion);
    setActiveView('projects');
  };

  return (
    <div className="min-h-screen bg-background selection:bg-primary/30">
      <Navbar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenAuth={() => setActiveView('auth')}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        suggestions={searchSuggestions}
        onSelectSuggestion={handleSelectSuggestion}
      />

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10 pb-28 md:pb-10">
        {activeView === 'dashboard' && (
          <>
            <header className="mb-12">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <h1 className="text-4xl md:text-5xl font-display mb-4">
                  Welcome back, <span className="text-primary">{currentUserName}</span>
                </h1>
                <p className="text-slate-400 max-w-2xl text-lg">
                  Your studio is ready. {games.filter(g => g.status === 'Live').length} projects are live and performing smoothly.
                  Let's build something extraordinary today.
                </p>
              </motion.div>
            </header>

            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-12 lg:col-span-8 space-y-6">
                <PerformanceHUD visitsData={visitsData} />

                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-display">Active Projects</h2>
                  <button
                    onClick={() => setActiveView('projects')}
                    className="flex items-center gap-2 text-sm text-accent hover:text-white transition-colors"
                  >
                    View all projects <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {loadingGames ? (
                  <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {games.map(game => (
                      <GameCard key={game.id} game={game} onDelete={handleDeleteGame} onVisit={handleVisit} />
                    ))}
                    <motion.div
                      onClick={() => setIsModalOpen(true)}
                      className="glass rounded-radius-xl border-dashed border-2 border-white/10 flex flex-col items-center justify-center p-8 group cursor-pointer hover:border-primary/50 transition-colors"
                      whileHover={{ scale: 0.98 }}
                    >
                      <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                        <Plus className="text-slate-400 group-hover:text-primary transition-colors" />
                      </div>
                      <h4 className="font-display text-slate-400 group-hover:text-white transition-colors">Create New Project</h4>
                    </motion.div>
                  </div>
                )}
              </div>

              <div className="col-span-12 lg:col-span-4 space-y-6">
                <StudioPanel games={games} topProject={topProject} />
              </div>
            </div>
          </>
        )}

        {activeView === 'projects' && (
          <ProjectsView
            games={filteredGames}
            totalGames={games.length}
            searchQuery={searchQuery}
            loading={loadingGames}
            onCreateProject={() => setIsModalOpen(true)}
            onDelete={handleDeleteGame}
            onVisit={handleVisit}
          />
        )}

        {activeView === 'analytics' && <AnalyticsView />}

        {activeView === 'auth' && (
          <AuthView
            onRegister={handleRegister}
            onLogin={handleLogin}
            onBack={() => setActiveView('dashboard')}
          />
        )}
      </main>

      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleGameCreated}
        createdBy={currentUser?.name || 'Anonimo'}
      />

      {/* Footer */}
      <footer className="hidden md:block border-t border-white/5 mt-20 py-10 px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <Gamepad2 className="text-primary w-5 h-5" />
            <span className="font-display font-bold text-sm tracking-tight">THE FORGE</span>
          </div>
          <p className="text-slate-500 text-xs">
            © 2026 The Forge Dev Hub. All rights reserved. Built for creators.
          </p>
          <div className="flex gap-6">
            <a href="#" className="text-slate-500 hover:text-white text-xs transition-colors">Terms</a>
            <a href="#" className="text-slate-500 hover:text-white text-xs transition-colors">Privacy</a>
            <a href="#" className="text-slate-500 hover:text-white text-xs transition-colors">Support</a>
          </div>
        </div>
      </footer>

      <BottomNav activeView={activeView} onNavigate={setActiveView} />
    </div>
  );
}
