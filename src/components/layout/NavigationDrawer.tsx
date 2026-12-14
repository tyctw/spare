import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, Instagram, Menu, Search, X } from 'lucide-react';
import { withBasePath } from '../../lib/routes';
import { menuCategories, ThreadsIcon, type MenuAction, type MenuCategory } from './menuData';
import { watchNavigationInsets } from './navigationInsets';
import './navigation-drawer.css';

interface NavigationDrawerProps {
  isCompact: boolean;
  isScrolled: boolean;
  setActiveModal: (modal: 'rating') => void;
}

type DrawerView = 'root' | MenuCategory | null;

// A tap updates the visible menu immediately. Browser back gestures still
// unwind one level at a time. Only history writes wait for a pending traversal.
function useDrawerNavigation() {
  // Keep the last panel intact while it leaves the screen.
  const [panel, setPanel] = useState<{ open: boolean; category: MenuCategory | null }>({ open: false, category: null });
  const setView = useCallback((next: DrawerView) => {
    setPanel(current => {
      const open = next !== null;
      const category = next === null ? current.category : next === 'root' ? null : next;
      return open === current.open && category === current.category ? current : { open, category };
    });
  }, []);
  const depth = useRef(0);
  const leaving = useRef<(() => void) | null>(null);
  const pending = useRef<DrawerView | undefined>(undefined);
  const savedRestoration = useRef<ScrollRestoration>('auto');

  const navigate = useCallback((next: DrawerView) => {
    setView(next);
    if (pending.current !== undefined) {
      pending.current = next;
      return;
    }

    const targetDepth = next === null ? 0 : next === 'root' ? 1 : 2;
    if (depth.current > targetDepth) {
      pending.current = next;
      window.history.go(targetDepth - depth.current);
      return;
    }

    if (depth.current === 0 && next !== null) {
      savedRestoration.current = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
      window.history.pushState({ ...window.history.state, navigationDrawerOpen: true, navigationDrawerLevel: 'root' }, '');
      depth.current = 1;
    }
    if (depth.current === 1 && targetDepth === 2) {
      window.history.pushState({ ...window.history.state, navigationDrawerLevel: 'category' }, '');
      depth.current = 2;
    }
  }, [setView]);

  // Navigate from the actual homepage entry. Otherwise Back can restore a
  // category entry with manual scroll restoration and a closed React menu.
  const openRoute = useCallback((href: string) => {
    if (leaving.current) return;
    const commit = () => {
      window.clearTimeout(fallback);
      leaving.current = null;
      window.location.assign(withBasePath(href));
    };
    // Some embedded browsers suppress a requested history traversal.
    const fallback = window.setTimeout(commit, 400);
    leaving.current = commit;
    navigate(null);
  }, [navigate]);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      if (depth.current === 0) return;
      const atRoot = event.state?.navigationDrawerOpen && event.state.navigationDrawerLevel === 'root';
      depth.current = atRoot ? 1 : 0;
      if (!atRoot) window.history.scrollRestoration = savedRestoration.current;

      const requested = pending.current;
      pending.current = undefined;
      if (leaving.current && !atRoot) {
        leaving.current();
        return;
      }
      if (requested !== undefined) {
        // A second tap may have reopened or closed the menu in the meantime.
        navigate(requested);
      } else {
        setView(atRoot ? 'root' : null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [navigate, setView]);

  return { panel, navigate, openRoute };
}

const CategoryButtons = memo(function CategoryButtons({ onSelect }: {
  onSelect: (category: MenuCategory, button: HTMLButtonElement) => void;
}) {
  return <>
    {menuCategories.map((category) => {
      const Icon = category.icon;
      return (
        <button
          key={category.id}
          type="button"
          onClick={(event) => onSelect(category, event.currentTarget)}
          className="group flex min-h-[104px] w-full items-stretch justify-between overflow-hidden rounded-[1.8rem] bg-slate-100 text-left transition-colors hover:bg-indigo-50 focus-visible:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 active:bg-indigo-100"
        >
          <span className="min-w-0 flex-1 self-center py-4 pl-7 pr-3">
            <span className="block text-xl font-black text-slate-900">{category.label}</span>
            <span className="mt-1 line-clamp-1 text-sm font-bold text-slate-500">{category.description}</span>
          </span>
          <span className={`flex w-24 shrink-0 items-center justify-center ${category.bg} ${category.color}`}>
            <Icon className="h-10 w-10" />
          </span>
        </button>
      );
    })}
    <SocialLinks />
  </>;
});

function SocialLinks() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <a href="https://www.instagram.com/exam.tw/" target="_blank" rel="noreferrer" className="group flex items-stretch overflow-hidden rounded-[1.8rem] bg-slate-100 transition hover:bg-indigo-50 focus-visible:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600">
        <div className="flex w-14 shrink-0 items-center justify-center bg-pink-100 text-pink-600 transition-colors group-hover:brightness-95">
          <Instagram className="h-5 w-5 transition-transform group-hover:scale-110" />
        </div>
        <div className="flex flex-1 items-center justify-center py-3.5 pr-3">
          <span className="text-[15px] font-black text-slate-700">Instagram</span>
        </div>
      </a>
      <a href="https://www.threads.com/@exam.tw" target="_blank" rel="noreferrer" className="group flex items-stretch overflow-hidden rounded-[1.8rem] bg-slate-100 transition hover:bg-indigo-50 focus-visible:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600">
        <div className="flex w-14 shrink-0 items-center justify-center bg-slate-200 text-slate-700 transition-colors group-hover:brightness-95">
          <ThreadsIcon className="h-5 w-5 transition-transform group-hover:scale-110" />
        </div>
        <div className="flex flex-1 items-center justify-center py-3.5 pr-3">
          <span className="text-[15px] font-black text-slate-700">Threads</span>
        </div>
      </a>
    </div>
  );
}

const listClass = 'custom-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain rounded-t-[2rem] bg-white p-4';

function NavigationDrawer({ isCompact, isScrolled, setActiveModal }: NavigationDrawerProps) {
  useEffect(() => {
    if (isCompact) return watchNavigationInsets();
  }, [isCompact]);

  const { panel, navigate, openRoute } = useDrawerNavigation();
  const { open: isOpen, category: mobileCategory } = panel;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const backButtonRef = useRef<HTMLButtonElement>(null);
  const rootListRef = useRef<HTMLDivElement>(null);
  const selectedButton = useRef<HTMLButtonElement | null>(null);
  const rootScroll = useRef(0);
  const closeDrawer = useCallback(() => navigate(null), [navigate]);

  const openCategory = useCallback((category: MenuCategory, button: HTMLButtonElement) => {
    rootScroll.current = rootListRef.current?.scrollTop ?? 0;
    selectedButton.current = button;
    navigate(category);
  }, [navigate]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    if (!isCompact) {
      closeDrawer();
      return;
    }
    if (mobileCategory) {
      backButtonRef.current?.focus({ preventScroll: true });
    } else if (selectedButton.current?.isConnected) {
      // Some mobile browsers reset scrollTop when a list is hidden.
      if (rootListRef.current) rootListRef.current.scrollTop = rootScroll.current;
      selectedButton.current.focus({ preventScroll: true });
    } else {
      closeButtonRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen, isCompact, mobileCategory, closeDrawer]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    // Keep third-party startup outside opening, closing and back gestures.
    window.dispatchEvent(new CustomEvent('admission-menu-change', { detail: true }));
    const trigger = triggerRef.current;
    return () => {
      selectedButton.current = null;
      window.dispatchEvent(new CustomEvent('admission-menu-change', { detail: false }));
      trigger?.focus({ preventScroll: true });
    };
  }, [isOpen]);

  const runAction = (action: MenuAction) => {
    if (action.type === 'route') {
      openRoute(action.href);
    } else if (action.type === 'external') {
      window.open(action.href, '_blank', 'noreferrer');
    } else if (action.id === 'rating') {
      closeDrawer();
      setActiveModal(action.id);
    }
  };

  const handleDrawerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDrawer();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!isCompact) return null;
  return <>
    <button
      type="button"
      ref={triggerRef}
      onClick={() => navigate('root')}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls="main-navigation-drawer"
      aria-label="開啟全站選單"
      className={`bg-sky-200 flex touch-manipulation items-center justify-center border-slate-900 transition-colors hover:bg-sky-300 active:bg-sky-300 ${isScrolled ? 'w-10 h-10 rounded-xl border-2 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]' : 'w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border-2 sm:border-3 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)]'}`}
    >
      <Menu className={`text-slate-900 ${isScrolled ? 'w-5 h-5' : 'w-6 h-6 sm:w-7 sm:h-7'}`} />
    </button>
    {createPortal(
      <div
        id="main-navigation-drawer"
        role="dialog"
        inert={!isOpen}
        aria-modal={isOpen || undefined}
        aria-labelledby="main-navigation-title"
        aria-describedby="main-navigation-description"
        onKeyDown={handleDrawerKeyDown}
        className="navigation-drawer-panel fixed inset-0 z-[110] flex w-full flex-col overflow-hidden bg-slate-900"
      >
        <div className="navigation-drawer-toolbar flex shrink-0 items-center gap-3 bg-slate-900 px-3 py-4">
          <h2 id="main-navigation-title" className="sr-only">主選單</h2>
          <div className="flex min-w-0 flex-1 items-center justify-between rounded-[1.8rem] bg-white px-5 py-3 text-slate-900">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-slate-900 bg-indigo-600 text-sm font-black text-white">會</span>
              <span className="truncate text-base font-black">會考落點分析</span>
            </div>
            <button
              type="button"
              onClick={() => {
                closeDrawer();
                window.dispatchEvent(new Event('open-site-search'));
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition hover:bg-indigo-100 hover:text-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              aria-label="搜尋全站功能"
            >
              <Search className="h-6 w-6" />
            </button>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeDrawer}
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[1.6rem] border-2 border-blue-700 bg-blue-600 text-white transition-colors hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="關閉主選單"
          >
            <X className="h-8 w-8" />
          </button>
          <p id="main-navigation-description" className="sr-only">可使用搜尋、分類與常用捷徑找到網站功能；按 Escape 可關閉選單。</p>
        </div>
        <div ref={rootListRef} hidden={!!mobileCategory} className={listClass}>
          <CategoryButtons onSelect={openCategory} />
        </div>
        {mobileCategory && (
          <div className={listClass} key={mobileCategory.id}>
            <section aria-labelledby="drawer-category-heading">
              <div className="sticky top-[-1rem] z-10 -mx-4 -mt-4 mb-5 flex items-center gap-3 rounded-t-[2rem] bg-white px-5 py-3 shadow-[0_3px_8px_rgba(15,23,42,0.06)]">
                <button type="button" ref={backButtonRef} onClick={() => navigate('root')} className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 text-slate-900 transition hover:bg-indigo-100 hover:text-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600" aria-label="返回主選單">
                  <ChevronRight className="h-6 w-6 rotate-180" />
                </button>
                <div>
                  <p className="text-xs font-black text-slate-500">{mobileCategory.description}</p>
                  <h3 id="drawer-category-heading" className="text-2xl font-black text-slate-900">{mobileCategory.label}</h3>
                </div>
              </div>
              <div className="space-y-3">
                {mobileCategory.items.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <button key={item.id} type="button" onClick={() => runAction(item.action)} className="group flex w-full items-stretch justify-between overflow-hidden rounded-[1.8rem] border-2 border-transparent bg-slate-100 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50 focus-visible:border-indigo-600 focus-visible:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 active:bg-indigo-100">
                      <div className="flex min-w-0 items-center">
                        <div className={`flex w-16 shrink-0 items-center justify-center self-stretch transition-colors group-hover:brightness-95 ${item.bg} ${item.color}`}>
                          <ItemIcon className="h-6 w-6" />
                        </div>
                        <span className="min-w-0 py-4 pl-4 pr-3">
                           <span className="block text-lg font-black text-slate-900">{item.label}</span>
                           <span className="mt-1 block text-sm font-bold leading-snug text-slate-600">{item.description}</span>
                        </span>
                      </div>
                      <div className="flex items-center pr-4">
                         <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-indigo-600 group-focus-visible:translate-x-1 group-focus-visible:text-indigo-600" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
            <SocialLinks />
          </div>
        )}
      </div>,
      document.body,
    )}
  </>;
}

export default memo(NavigationDrawer);
