import { NavLink, Route, Routes } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { changeLanguage, type SupportedLanguage } from './i18n';

function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const currentLanguage = i18n.resolvedLanguage === 'lg' ? 'lg' : 'en';

  return (
    <label className="language-control">
      <span className="sr-only">{t('language')}</span>
      <select aria-label={t('language')} value={currentLanguage}
        onChange={(event) => changeLanguage(event.target.value as SupportedLanguage)}>
        <option value="en">{t('english')}</option>
        <option value="lg">{t('luganda')}</option>
      </select>
    </label>
  );
}

function HomePage() {
  const { t } = useTranslation();
  return (
    <main className="hero">
      <div className="hero-copy">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1>{t('headline')}</h1>
        <p className="hero-description">{t('intro')}</p>
        <NavLink className="primary-button" to="/dashboard">
          {t('getStarted')} <span aria-hidden="true">→</span>
        </NavLink>
        <p className="language-note">{t('languageNote')}</p>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
        <div className="art-card">
          <span className="art-card-label">BROILEROS</span>
          <span className="art-card-number">01</span>
          <span className="art-card-caption">Flock · Records · Growth</span>
        </div>
        <div className="art-leaf leaf-one" /><div className="art-leaf leaf-two" />
      </div>
    </main>
  );
}

function DashboardPage() {
  const { t } = useTranslation();
  return (
    <main className="dashboard-placeholder">
      <p className="eyebrow">{t('dashboard')}</p>
      <h1>{t('comingSoon')}</h1>
      <p className="hero-description">{t('dashboardIntro')}</p>
      <div className="foundation-panel"><span className="panel-dot" /><p>{t('foundationNote')}</p></div>
    </main>
  );
}

export default function App() {
  const { t } = useTranslation();
  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to="/" aria-label={t('brand')}>
          <span className="brand-mark">BS</span>
          <span><strong>{t('brand')}</strong><small>{t('tagline')}</small></span>
        </NavLink>
        <nav className="header-actions" aria-label="Main navigation">
          <NavLink className="nav-link" to="/">{t('home')}</NavLink>
          <NavLink className="nav-link" to="/dashboard">{t('dashboard')}</NavLink>
          <LanguageSwitcher />
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      <footer className="site-footer">
        <span>© {new Date().getFullYear()} BroilerOS</span>
        <span>Built for broiler farmers</span>
      </footer>
    </div>
  );
}
