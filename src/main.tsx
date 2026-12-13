import { lazy, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './page-loading.css';
import { getCurrentRoutePath, withBasePath } from './lib/routes.ts';
import { applyPageSeo } from './lib/seo.ts';
import Footer from './components/layout/Footer.tsx';
import AppErrorBoundary from './components/AppErrorBoundary.tsx';
import AccessibilityEnhancements from './components/AccessibilityEnhancements.tsx';
import { initializeAdvertising } from './lib/membership.ts';

const RelatedReading = lazy(() => import('./components/RelatedReading.tsx'));
const VocationalComparePage = lazy(() => import('./components/VocationalComparePage.tsx'));
const App = lazy(() => import('./App.tsx'));
const AdvantagesPage = lazy(() => import('./components/AdvantagesPage.tsx'));
const ChangelogPage = lazy(() => import('./components/ChangelogPage.tsx'));
const CategoryOverviewPage = lazy(() => import('./components/CategoryOverviewPage.tsx'));
const DisclaimerPage = lazy(() => import('./components/DisclaimerPage.tsx'));
const FaqGlossaryPage = lazy(() => import('./components/FaqGlossaryPage.tsx'));
const FiveYearCollegeRulesPage = lazy(() => import('./components/FiveYearCollegeRulesPage.tsx'));
const HollandPage = lazy(() => import('./components/HollandPage.tsx'));
const GradeLevelPage = lazy(() => import('./components/GradeLevelPage.tsx'));
const Grade11PathwaysPage = lazy(() => import('./components/Grade11PathwaysPage.tsx'));
const FuturePathwaysPage = lazy(() => import('./components/FuturePathwaysPage.tsx'));
const LifeFeasibilityPage = lazy(() => import('./components/LifeFeasibilityPage.tsx'));
const GeneralComprehensiveHighSchoolPage = lazy(() => import('./components/GeneralComprehensiveHighSchoolPage.tsx'));
const HistoricalStatsPage = lazy(() => import('./components/HistoricalStatsPage.tsx'));
const ImportantDatesPage = lazy(() => import('./components/ImportantDatesPage.tsx'));
const InstructionsPage = lazy(() => import('./components/InstructionsPage.tsx'));
const LegalPage = lazy(() => import('./components/LegalPage.tsx'));
const LatestNewsPage = lazy(() => import('./components/LatestNewsPage.tsx'));
const NewsArticlePage = lazy(() => import('./components/NewsArticlePage.tsx'));
const MockVolunteerPage = lazy(() => import('./components/MockVolunteerPage.tsx'));
const SearchPage = lazy(() => import('./components/SearchPage.tsx'));
const ResultsPage = lazy(() => import('./components/ResultsPage.tsx'));
const ScoreChangePage = lazy(() => import('./components/ScoreChangePage.tsx'));
const ScoreRecordsPage = lazy(() => import('./components/ScoreRecordsPage.tsx'));
const ScoreInquiryPage = lazy(() => import('./components/ScoreInquiryPage.tsx'));
const ComparisonPage = lazy(() => import('./components/ComparisonPage.tsx'));
const ReportErrorPage = lazy(() => import('./components/ReportErrorPage.tsx'));
const SharedReportPage = lazy(() => import('./components/SharedReportPage.tsx'));
const SiteMapPage = lazy(() => import('./components/SiteMapPage.tsx'));
const SchoolTypesPage = lazy(() => import('./components/SchoolTypesPage.tsx'));
const StrategyPage = lazy(() => import('./components/StrategyPage.tsx'));
const SupportPage = lazy(() => import('./components/SupportPage.tsx'));
const SupportPaymentFailedPage = lazy(() => import('./components/SupportPaymentFailedPage.tsx'));
const SupportPaymentSuccessPage = lazy(() => import('./components/SupportPaymentSuccessPage.tsx'));
const SupportPolicyPage = lazy(() => import('./components/SupportPolicyPage.tsx'));
const MembershipPage = lazy(() => import('./components/MembershipPage.tsx'));
const MembershipAccountPage = lazy(() => import('./components/MembershipAccountPage.tsx'));
const PrivacyCenterPage = lazy(() => import('./components/PrivacyCenterPage.tsx'));
const VocationalEncyclopediaPage = lazy(() => import('./components/VocationalEncyclopediaPage.tsx'));
const VocationalDepartmentsPage = lazy(() => import('./components/VocationalDepartmentsPage.tsx'));
const VocationalDepartmentDetailPage = lazy(() => import('./components/VocationalDepartmentDetailPage.tsx'));
const RegionScoringRulesPage = lazy(() => import('./components/RegionScoringRulesPage.tsx'));
const AreaPage = lazy(() => import('./components/AreaPage.tsx'));

const rawPath = getCurrentRoutePath();
const isAcademicGroupRoute = rawPath === '/vocational-encyclopedia' && new URLSearchParams(window.location.search).get('group') === '學術群';
const path = isAcademicGroupRoute ? '/general-comprehensive-high-school' : rawPath;
if (isAcademicGroupRoute) window.history.replaceState(null, '', withBasePath('/general-comprehensive-high-school'));
const sharedReportToken = path.match(/^\/shared\/([0-9a-f-]+)$/i)?.[1];
const scoringRulesRegionId = path.match(/^\/scoring-rules\/([a-z-]+)$/)?.[1];
const areaSlug = path.match(/^\/area\/([a-z-]+)$/)?.[1];
const newsArticleId = path.match(/^\/news\/(\d+)$/)?.[1];
const departmentRouteSegment = path.match(/^\/departments\/([^/]+)$/)?.[1];
const redirectedRoute = new URLSearchParams(window.location.search).get('route');
if (redirectedRoute) {
  // GitHub Pages redirects deep links through ?route=… . Keep any other
  // query values (notably the collaboration key on shared volunteer lists)
  // when restoring the clean route, otherwise an editable share degrades to
  // read-only immediately after the page loads.
  const query = new URLSearchParams(window.location.search);
  query.delete('route');
  const remainingQuery = query.toString();
  window.history.replaceState(null, '', `${withBasePath(path)}${remainingQuery ? `?${remainingQuery}` : ''}${window.location.hash}`);
}
void applyPageSeo(path).catch((error) => console.error('Page metadata unavailable', error));

const page =
  path === '/privacy' ? <LegalPage kind="privacy" /> :
  path === '/terms' ? <LegalPage kind="terms" /> :
  path === '/advantages' ? <AdvantagesPage /> :
  path === '/changelog' ? <ChangelogPage /> :
  path === '/guide/find' ? <CategoryOverviewPage categoryId="find" /> :
  path === '/guide/choose' ? <CategoryOverviewPage categoryId="choose" /> :
  path === '/guide/scoring' ? <CategoryOverviewPage categoryId="scoring" /> :
  path === '/guide/plan' ? <CategoryOverviewPage categoryId="plan" /> :
  path === '/guide/member' ? <CategoryOverviewPage categoryId="member" /> :
  path === '/guide/help' ? <CategoryOverviewPage categoryId="help" /> :
  path === '/disclaimer' ? <DisclaimerPage /> :
  path === '/faq-glossary' ? <FaqGlossaryPage /> :
  path === '/five-year-college-rules' ? <FiveYearCollegeRulesPage /> :
  path === '/grade-level' ? <GradeLevelPage /> :
  path === '/grade-11-pathways' ? <Grade11PathwaysPage /> :
  path === '/future-pathways' ? <FuturePathwaysPage /> :
  path === '/life-feasibility' ? <LifeFeasibilityPage /> :
  path === '/general-comprehensive-high-school' ? <GeneralComprehensiveHighSchoolPage /> :
  path === '/historical-stats' ? <HistoricalStatsPage /> :
  path === '/important-dates' ? <ImportantDatesPage /> :
  path === '/mock-volunteer' ? <MockVolunteerPage /> :
  path === '/search' ? <SearchPage /> :
  path === '/results' ? <ResultsPage /> :
  path === '/score-change' ? <ScoreChangePage /> :
  path === '/score-records' ? <ScoreRecordsPage /> :
  path === '/score-inquiry' ? <ScoreInquiryPage /> :
  path === '/compare' ? <ComparisonPage /> :
  path === '/report-error' ? <ReportErrorPage /> :
  sharedReportToken ? <SharedReportPage token={sharedReportToken} /> :
  path === '/site-map' ? <SiteMapPage /> :
  path === '/instructions' ? <InstructionsPage /> :
  path === '/news' ? <LatestNewsPage /> :
  newsArticleId ? <NewsArticlePage articleId={newsArticleId} /> :
  path === '/holland' ? <HollandPage /> :
  path === '/school-types' ? <SchoolTypesPage /> :
  path === '/strategy' ? <StrategyPage /> :
  path === '/support' ? <SupportPage /> :
  path === '/support/failed' ? <SupportPaymentFailedPage /> :
  path === '/support/success' ? <SupportPaymentSuccessPage /> :
  path === '/membership/account' ? <MembershipAccountPage /> :
  path === '/privacy-center' ? <PrivacyCenterPage /> :
  path === '/membership' || path === '/membership/success' ? <MembershipPage /> :
  path === '/after-sales-service' ? <SupportPolicyPage kind="after-sales" /> :
  path === '/refund-cancellation-policy' ? <SupportPolicyPage kind="refund-cancellation" /> :
  path === '/vocational-compare' ? <VocationalComparePage /> :
  path === '/vocational-encyclopedia' ? <VocationalEncyclopediaPage /> :
  path === '/departments' ? <VocationalDepartmentsPage /> :
  departmentRouteSegment ? <VocationalDepartmentDetailPage segment={departmentRouteSegment} /> :
  scoringRulesRegionId ? <RegionScoringRulesPage regionId={scoringRulesRegionId} /> :
  areaSlug ? <AreaPage slug={areaSlug} /> :
  <App />;

const informationalPaths = new Set(['/advantages', '/disclaimer', '/faq-glossary', '/five-year-college-rules', '/grade-level', '/grade-11-pathways', '/future-pathways', '/life-feasibility', '/general-comprehensive-high-school', '/historical-stats', '/important-dates', '/instructions', '/holland', '/school-types', '/strategy', '/vocational-encyclopedia', '/departments']);
const showRelatedReading = informationalPaths.has(path) || Boolean(newsArticleId) || path.startsWith('/scoring-rules/') || path.startsWith('/area/');
const pagesWithoutSharedFooter = new Set(['/', '/results', '/compare', '/holland', '/support/success', '/support/failed']);
const showSharedFooter = !pagesWithoutSharedFooter.has(path) && !sharedReportToken;

// Keep the HTML loading screen until the route is ready. A single commit
// replaces it with the page, including its accessibility landmarks.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <AccessibilityEnhancements />
      {page}
      {showRelatedReading && <RelatedReading path={path} />}
      {showSharedFooter && <Footer />}
    </AppErrorBoundary>
  </StrictMode>,
);

function startAdvertising() {
  window.dispatchEvent(new Event('admission-third-party-ready'));
  void initializeAdvertising();
}

function scheduleHomeServices() {
  // First taps on mobile used to download and run all three third-party
  // scripts in the same frames the menu needed. Use one cancellable timer.
  let menuOpen = false;
  let timer = window.setTimeout(start, 5_000);
  let queued = false;

  function start() {
    if (menuOpen) return;
    window.removeEventListener('pageshow', onRestore);
    window.removeEventListener('admission-menu-change', onMenuChange);
    window.removeEventListener('pointerdown', onInteraction);
    window.removeEventListener('keydown', onInteraction);
    startAdvertising();
  }

  function onInteraction() {
    if (menuOpen || queued) return;
    queued = true;
    window.clearTimeout(timer);
    timer = window.setTimeout(start, 650);
  }

  function onRestore(event: PageTransitionEvent) {
    // A timer frozen on the way out may otherwise fire on the first frame back.
    if (event.persisted && !menuOpen) {
      window.clearTimeout(timer);
      queued = false;
      timer = window.setTimeout(start, 5_000);
    }
  }

  function onMenuChange(event: Event) {
    menuOpen = (event as CustomEvent<boolean>).detail;
    window.clearTimeout(timer);
    queued = false;
    if (!menuOpen) onInteraction();
  }

  window.addEventListener('pageshow', onRestore);
  window.addEventListener('pointerdown', onInteraction, { passive: true });
  window.addEventListener('keydown', onInteraction);
  window.addEventListener('admission-menu-change', onMenuChange);
}

if (path === '/') scheduleHomeServices();
else startAdvertising();
