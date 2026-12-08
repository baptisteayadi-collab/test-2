const { useState, useEffect, useMemo } = React;
const {
  TONES, THEMES, CONTRACTS, COMP_TYPES, KANBAN, HIDE_REASONS, REPORT_REASONS,
  DEFAULT_CHECKLIST, PROFILES, JOBS, CONTACTS, SPONTANEOUS, INIT_APPS,
  INIT_ALERTS, INIT_EMAILS, INIT_SOURCES, INIT_LOGS, INIT_THREADS
} = window.CF_DATA;
const { projectSummary, completionScore, parseNL, matchOffer, genPrep } = window.CF_UTILS;

const Badge = ({ tone = 'neutral', children }) => {
  const cls = {
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
    navy: 'bg-[#0F1E3A] text-white border-[#0F1E3A]',
    violet: 'bg-violet-50 text-violet-800 border-violet-200',
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    amber: 'bg-amber-50 text-amber-900 border-amber-200',
    rose: 'bg-rose-50 text-rose-800 border-rose-200'
  }[tone];
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>{children}</span>;
};

function App() {
  const [tab, setTab] = useState('landing');
  const [profiles, setProfiles] = useState(() => JSON.parse(localStorage.getItem('cf2_profiles') || 'null') || PROFILES);
  const [activePid, setActivePid] = useState(() => localStorage.getItem('cf2_pid') || 'p1');
  const [apps, setApps] = useState(() => JSON.parse(localStorage.getItem('cf2_apps') || 'null') || INIT_APPS);
  const [saved, setSaved] = useState(['j1', 'j2']);
  const [hidden, setHidden] = useState([]);
  const [compare, setCompare] = useState([]);
  const [selOfferId, setSelOfferId] = useState('j1');

  const [loginModal, setLoginModal] = useState(false);
  const [compareModal, setCompareModal] = useState(false);
  const [hideTarget, setHideTarget] = useState(null);
  const [hideReason, setHideReason] = useState(HIDE_REASONS[0]);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNote, setReportNote] = useState('');
  const [reports, setReports] = useState([]);

  const [step, setStep] = useState(0);
  const [showQSummary, setShowQSummary] = useState(false);
  const [cvEditing, setCvEditing] = useState(false);
  const [cvError, setCvError] = useState('');

  const [query, setQuery] = useState('');
  const [fContract, setFContract] = useState('');
  const [fCity, setFCity] = useState('');
  const [fSector, setFSector] = useState('');
  const [fRemote, setFRemote] = useState('');
  const [fMinScore, setFMinScore] = useState(0);
  const [fSpontOnly, setFSpontOnly] = useState(false);
  const [showExpired, setShowExpired] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');

  const [tone, setTone] = useState('Formel');
  const [prepKind, setPrepKind] = useState('');
  const [draft, setDraft] = useState('');
  const [prevDraft, setPrevDraft] = useState('');
  const [showPrevCompare, setShowPrevCompare] = useState(false);
  const [applyStep, setApplyStep] = useState(0);
  const [applyCvMode, setApplyCvMode] = useState('adapted');
  const [applyFollowUp, setApplyFollowUp] = useState('2026-12-16');

  const [trackerMode, setTrackerMode] = useState('kanban');
  const [selApp, setSelApp] = useState(null);

  const [alerts, setAlerts] = useState(INIT_ALERTS);
  const [emails, setEmails] = useState(INIT_EMAILS);
  const [emailPrefs, setEmailPrefs] = useState({ consent: false, freq: 'Quotidien', minScore: 75, hour: '08:30', maxWeek: 5, addr: PROFILES[0].email });
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [consents, setConsents] = useState([{ id: 'c0', action: 'Sauvegarde locale navigateur (démo)', ok: true, at: 'Session courante' }]);

  const [sources, setSources] = useState(INIT_SOURCES);
  const [logs, setLogs] = useState(INIT_LOGS);
  const [threads, setThreads] = useState(INIT_THREADS);
  const [activeTh, setActiveTh] = useState('t1');
  const [chatIn, setChatIn] = useState('');
  const [toast, setToast] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('cf2_profiles', JSON.stringify(profiles));
    localStorage.setItem('cf2_pid', activePid);
    localStorage.setItem('cf2_apps', JSON.stringify(apps));
  }, [profiles, activePid, apps]);

  const notify = (m) => { setToast(m); setTimeout(() => setToast(''), 3800); };
  const profile = profiles.find(p => p.id === activePid) || profiles[0];
  const patchQ = (ov) => setProfiles(ps => ps.map(p => p.id === profile.id ? { ...p, q: { ...p.q, ...ov } } : p));
  const patchCV = (cv) => setProfiles(ps => ps.map(p => p.id === profile.id ? { ...p, cv } : p));

  const offer = JOBS.find(j => j.id === selOfferId) || JOBS[0];
  const offerMatch = useMemo(() => matchOffer(profile, offer), [profile, offer]);
  const existingApp = apps.find(a => a.offerId === offer.id);

  const searchResults = useMemo(() => {
    const parsed = parseNL(query);
    const list = JOBS
      .filter(j => !hidden.includes(j.id))
      .filter(j => showExpired ? true : j.status !== 'Expirée')
      .map(j => ({ j, m: matchOffer(profile, j) }))
      .filter(({ j, m }) => {
        if (fContract && j.contract !== fContract) return false;
        if (fCity && !j.city.toLowerCase().includes(fCity.toLowerCase())) return false;
        if (fSector && j.sector !== fSector) return false;
        if (fRemote && j.remote !== fRemote) return false;
        if (fSpontOnly && !j.spont) return false;
        if (m.score < fMinScore) return false;
        if (query.trim()) {
          const hay = `${j.title} ${j.company} ${j.sector} ${j.city} ${j.summary} ${j.skills.join(' ')}`.toLowerCase();
          const terms = parsed.keywords.toLowerCase().split(' ').filter(w => w.length > 2);
          if (terms.length && !terms.some(t => hay.includes(t))) return false;
        }
        return true;
      });
    list.sort((a, b) => {
      if (sortBy === 'relevance') return b.m.score - a.m.score;
      if (sortBy === 'screening') return (b.m.screening || 0) - (a.m.screening || 0);
      if (sortBy === 'date') return b.j.pub.localeCompare(a.j.pub);
      if (sortBy === 'salary') return (b.j.salNum || 0) - (a.j.salNum || 0);
      return a.j.company.localeCompare(b.j.company);
    });
    return list;
  }, [profile, hidden, showExpired, fContract, fCity, fSector, fRemote, fSpontOnly, fMinScore, query, sortBy]);

  const applyNL = () => {
    const p = parseNL(query);
    if (p.contract) setFContract(p.contract);
    if (p.city) setFCity(p.city);
  };

  const upsertApp = (ov) => {
    const base = existingApp || {
      id: 'app-' + offer.id, offerId: offer.id, company: offer.company, roleTitle: offer.title,
      source: offer.source, url: offer.url, status: 'À étudier', nextAction: 'Adapter le CV et vérifier les prérequis',
      docs: profile.cv ? [profile.cv.fileName] : [], contacts: CONTACTS.filter(c => c.offerId === offer.id).map(c => c.name),
      notes: '', checklist: DEFAULT_CHECKLIST(), history: [{ date: new Date().toLocaleDateString('fr-FR'), note: 'Ajoutée au suivi.' }]
    };
    const next = { ...base, ...ov };
    setApps(prev => prev.some(a => a.id === next.id || a.offerId === next.offerId)
      ? prev.map(a => (a.id === next.id || a.offerId === next.offerId) ? next : a)
      : [next, ...prev]
    );
  };

  const navItems = [
    ['landing','Accueil'], ['dashboard','Dashboard'], ['onboarding','Mon Projet (11)'], ['cv','Mon CV & Diagnostic'],
    ['search','Offres vérifiées'], ['tracker','Suivi Kanban'], ['spontaneous','Spontanées'],
    ['assistant','Assistant IA'], ['alerts','Alertes & E-mails'], ['admin','Veille & Admin'], ['privacy','Vie privée']
  ];

  const movePriority = (idx, dir) => {
    const t = idx + dir;
    if (t < 0 || t >= profile.q.priorities.length) return;
    const cp = [...profile.q.priorities];
    [cp[idx], cp[t]] = [cp[t], cp[idx]];
    patchQ({ priorities: cp });
  };

  const split = (v) => v.split(',').map(s => s.trim()).filter(Boolean);
  const toggleArr = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-[#0F1E3A] text-slate-100 text-xs px-4 py-1.5 flex flex-wrap justify-between items-center gap-2">
        <span><strong>CareerFlow</strong> • Prototype SaaS — <em>Données de démonstration simulées (sauvegarde locale)</em></span>
        <button onClick={() => setLoginModal(true)} className="underline hover:text-white cursor-pointer">
          Profil actif : {profile.name} (Changer parmi 5 profils)
        </button>
      </div>

      <header className="lg:hidden bg-white border-b px-4 py-3 flex justify-between items-center">
        <button onClick={() => setTab('landing')} className="font-bold text-lg text-[#0F1E3A]">CareerFlow</button>
        <button onClick={() => setMenuOpen(!menuOpen)} className="px-3 py-1.5 border rounded-lg text-xs">{menuOpen ? 'Fermer' : 'Menu'}</button>
      </header>

      <div className="flex flex-1">
        <aside className={`${menuOpen ? 'block fixed inset-y-0 left-0 z-40 w-60' : 'hidden'} lg:block lg:w-60 bg-white border-r border-slate-200 p-3 space-y-1 shrink-0`}>
          <div className="hidden lg:flex items-center justify-between px-3 py-2 mb-2">
            <button onClick={() => setTab('landing')} className="text-xl font-bold text-[#0F1E3A] cursor-pointer">CareerFlow</button>
            <Badge tone="violet">Bêta</Badge>
          </div>
          {navItems.map(([id, label]) => (
            <button key={id} onClick={() => { setTab(id); setMenuOpen(false); }} className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${tab === id || (id === 'search' && tab === 'detail') ? 'bg-[#0F1E3A] text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
              {label}
            </button>
          ))}
        </aside>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {tab === 'landing' && (
            <div className="space-y-8">
              <div className="bg-gradient-to-br from-[#0F1E3A] to-[#1D3557] text-white rounded-3xl p-8 sm:p-11 space-y-4 shadow-lg">
                <Badge tone="violet">Assistant personnel de recherche d’emploi • Prototype</Badge>
                <h1 className="text-3xl sm:text-5xl font-bold leading-tight">Clarifiez votre projet, analysez chaque offre et pilotez vos candidatures avec méthode.</h1>
                <p className="text-slate-200 max-w-3xl text-base">Contrairement à un simple job board, CareerFlow vous guide à chaque étape : questionnaire approfondi en 11 thèmes, analyse transparente de CV, veille multi-sources dédupliquée, estimation prudente de compatibilité, préparation de candidature, contacts publics et suivi Kanban avec relances.</p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button onClick={() => { setShowQSummary(false); setTab('onboarding'); }} className="px-5 py-2.5 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-sm cursor-pointer">Créer mon profil</button>
                  <button onClick={() => setTab('cv')} className="px-5 py-2.5 rounded-lg bg-white/15 border border-white/25 text-sm cursor-pointer">Importer mon CV</button>
                  <button onClick={() => setTab('dashboard')} className="px-5 py-2.5 rounded-lg bg-white text-slate-900 font-medium text-sm cursor-pointer">Découvrir la plateforme</button>
                  <button onClick={() => setLoginModal(true)} className="px-5 py-2.5 rounded-lg text-slate-200 hover:bg-white/10 text-sm cursor-pointer">Se connecter</button>
                </div>
              </div>
              <div className="grid md:grid-cols-3 gap-4 text-sm">
                <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-1"><h2 className="font-bold text-base">Pour qui ?</h2><p className="text-slate-600">Étudiants (stage, alternance, VIE, graduate), jeunes diplômés, personnes en reconversion, cadres, freelances et entrepreneurs.</p></div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-1"><h2 className="font-bold text-base">Problème résolu</h2><p className="text-slate-600">Fini les offres dispersées, expirées ou en triple, l’incertitude sur votre adéquation et les oublis de relance.</p></div>
                <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-1"><h2 className="font-bold text-base">Fiabilité & contrôle</h2><p className="text-slate-600">Original du CV préservé, zéro compétence inventée, consentement e-mail explicite et aucune action envoyée à votre insu.</p></div>
              </div>
            </div>
          )}

          {tab === 'dashboard' && (() => {
            const activeJobs = JOBS.filter(j => j.status !== 'Expirée');
            const scored = activeJobs.map(j => ({ j, m: matchOffer(profile, j) })).sort((a, b) => b.m.score - a.m.score);
            const comp = completionScore(profile);
            const followUps = apps.filter(a => a.followUpDate && a.status !== 'Refusée');
            return (
              <div className="space-y-6">
                <div className="flex flex-wrap justify-between items-start gap-3">
                  <div>
                    <h1 className="text-2xl font-bold">Bonjour {profile.name.split(' ')[0]}</h1>
                    <p className="text-sm text-slate-600 mt-1">{projectSummary(profile.q)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setTab('onboarding')} className="px-3 py-2 rounded-lg border text-xs bg-white cursor-pointer">Ajuster projet</button>
                    <button onClick={() => setTab('search')} className="px-4 py-2 rounded-lg bg-[#0F1E3A] text-white text-xs cursor-pointer">Explorer {activeJobs.length} offres</button>
                  </div>
                </div>
                <div className="grid lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex justify-between items-center"><h2 className="font-semibold">Votre prochaine meilleure action</h2><Badge tone="violet">Pilotage intelligent</Badge></div>
                    {scored[0] && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border flex flex-wrap justify-between items-center gap-2 text-sm">
                        <span>Adaptez votre CV pour « {scored[0].j.title} » : compatibilité de <strong>{scored[0].m.score} %</strong>.</span>
                        <button onClick={() => { setSelOfferId(scored[0].j.id); setTab('detail'); setDraft(''); }} className="px-3 py-1.5 rounded-lg bg-[#0F1E3A] text-white text-xs cursor-pointer">Préparer cette offre</button>
                      </div>
                    )}
                    <div className="p-3.5 rounded-xl bg-slate-50 border flex flex-wrap justify-between items-center gap-2 text-sm">
                      <span>Vous avez <strong>{followUps.length}</strong> candidature(s) avec relance planifiée.</span>
                      <button onClick={() => setTab('tracker')} className="px-3 py-1.5 rounded-lg border bg-white text-xs cursor-pointer">Voir mon suivi</button>
                    </div>
                    {!profile.cv && (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap justify-between items-center gap-2 text-sm">
                        <span>Votre profil est complété à {comp} %. Importez votre CV pour débloquer la comparaison détaillée.</span>
                        <button onClick={() => setTab('cv')} className="px-3 py-1.5 rounded-lg bg-[#0F1E3A] text-white text-xs cursor-pointer">Importer CV</button>
                      </div>
                    )}
                  </div>
                  <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3 text-xs">
                    <div className="flex justify-between font-semibold"><span>Complétion du profil</span><span>{comp} %</span></div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full"><div className="h-full bg-[#0F1E3A] rounded-full" style={{ width: `${comp}%` }} /></div>
                    <div className="p-3 rounded-lg bg-slate-50 border space-y-1">
                      <p className="font-semibold">État du CV : {profile.cv ? 'Analysé' : 'Non importé'}</p>
                      {profile.cv && <p className="text-slate-600 truncate">{profile.cv.fileName}</p>}
                      <button onClick={() => setTab('cv')} className="mt-1 px-2.5 py-1 border rounded bg-white cursor-pointer">Gérer mon CV</button>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
                  {[
                    [activeJobs.length, 'Offres pertinentes', 'search'],
                    [activeJobs.filter(j=>j.isNew).length, 'Nouvelles détectées', 'search'],
                    [scored.filter(s=>s.m.score>=80).length, 'Reco ≥ 80 %', 'search'],
                    [apps.length, 'Candidatures suivies', 'tracker'],
                    [apps.filter(a=>a.status==='Entretien'||a.status==='Test technique').length, 'Entretiens / Tests', 'tracker'],
                    [activeJobs.filter(j=>j.spont).length, 'Spontanées', 'spontaneous']
                  ].map(([v, l, t]) => (
                    <button key={l} onClick={() => setTab(t)} className="bg-white p-4 rounded-xl border border-slate-200 hover:border-slate-400 cursor-pointer">
                      <p className="text-2xl font-bold">{v}</p><p className="text-xs text-slate-600">{l}</p>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {tab === 'onboarding' && (showQSummary ? (
            <div className="bg-white p-6 rounded-2xl border space-y-4 max-w-3xl mx-auto">
              <div className="flex justify-between items-center"><Badge tone="emerald">Résumé avant validation</Badge><button onClick={() => setShowQSummary(false)} className="px-3 py-1 border rounded-lg text-xs cursor-pointer">Modifier</button></div>
              <div className="p-5 rounded-xl bg-[#0F1E3A] text-white"><p className="text-xs text-slate-300 mb-1">Synthèse de votre objectif</p><p className="text-lg font-semibold">« {projectSummary(profile.q)} »</p></div>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-lg border"><strong>Situation :</strong> {profile.q.currentStatus} ({profile.q.school})</div>
                <div className="p-3 bg-slate-50 rounded-lg border"><strong>Contrats & Métiers :</strong> {profile.q.targetContracts.join(', ')} • {profile.q.primaryRoles.join(', ')}</div>
                <div className="p-3 bg-slate-50 rounded-lg border"><strong>Villes & Mode :</strong> {profile.q.desiredCities.join(', ')} ({profile.q.remote})</div>
                <div className="p-3 bg-slate-50 rounded-lg border"><strong>Top 3 Priorités :</strong> {profile.q.priorities.slice(0, 3).join(' > ')}</div>
              </div>
              <button onClick={() => { setProfiles(ps => ps.map(p => p.id === profile.id ? { ...p, completed: true } : p)); notify('Projet enregistré.'); setTab('dashboard'); }} className="px-5 py-2.5 rounded-lg bg-[#0F1E3A] text-white text-sm font-medium cursor-pointer">Valider et voir mes offres</button>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-2xl border space-y-5 max-w-4xl mx-auto">
              <div className="flex justify-between items-center"><div><h1 className="text-xl font-bold">Questionnaire projet approfondi</h1><p className="text-xs text-slate-500">Sauvegarde automatique • Modifiable à tout moment</p></div><Badge tone="violet">Thème {step + 1} / 11</Badge></div>
              <div className="w-full h-2 bg-slate-100 rounded-full"><div className="h-full bg-[#0F1E3A] rounded-full transition-all" style={{ width: `${((step + 1) / 11) * 100}%` }} /></div>
              <div className="flex gap-1 overflow-x-auto pb-1">{THEMES.map((t, i) => <button key={t} onClick={() => setStep(i)} className={`px-2.5 py-1 rounded text-xs whitespace-nowrap border cursor-pointer ${i === step ? 'bg-[#0F1E3A] text-white' : 'bg-white text-slate-600'}`}>{t}</button>)}</div>

              {step === 0 && <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs font-medium">Statut actuel</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.currentStatus} onChange={e => patchQ({ currentStatus: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Niveau d’études</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.educationLevel} onChange={e => patchQ({ educationLevel: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Formation / Diplôme</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.degreeName} onChange={e => patchQ({ degreeName: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">École / Université</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.school} onChange={e => patchQ({ school: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Domaine d’études</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.studyField} onChange={e => patchQ({ studyField: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Droit au travail (pays, virgules)</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.workAuth.join(', ')} onChange={e => patchQ({ workAuth: split(e.target.value) })} /></label>
              </div>}
              {step === 1 && <div className="flex flex-wrap gap-2">{CONTRACTS.map(c => <button key={c} onClick={() => patchQ({ targetContracts: toggleArr(profile.q.targetContracts, c) })} className={`px-3 py-2 rounded-lg text-sm border cursor-pointer ${profile.q.targetContracts.includes(c) ? 'bg-[#0F1E3A] text-white' : 'bg-white'}`}>{c}</button>)}</div>}
              {step === 2 && <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs font-medium">Métiers principaux</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.primaryRoles.join(', ')} onChange={e => patchQ({ primaryRoles: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Métiers secondaires</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.secondaryRoles.join(', ')} onChange={e => patchQ({ secondaryRoles: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Intitulés acceptés</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.acceptedTitles.join(', ')} onChange={e => patchQ({ acceptedTitles: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Intitulés refusés</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.rejectedTitles.join(', ')} onChange={e => patchQ({ rejectedTitles: split(e.target.value) })} /></label>
              </div>}
              {step === 3 && <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs font-medium">Secteurs souhaités</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.desiredSectors.join(', ')} onChange={e => patchQ({ desiredSectors: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Secteurs prioritaires</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.prioritySectors.join(', ')} onChange={e => patchQ({ prioritySectors: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Secteurs refusés</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.rejectedSectors.join(', ')} onChange={e => patchQ({ rejectedSectors: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Secteurs à découvrir</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.discoverSectors.join(', ')} onChange={e => patchQ({ discoverSectors: split(e.target.value) })} /></label>
              </div>}
              {step === 4 && <div className="space-y-3">
                <div className="flex flex-wrap gap-2">{COMP_TYPES.map(ct => <button key={ct} onClick={() => patchQ({ companyTypes: toggleArr(profile.q.companyTypes, ct) })} className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${profile.q.companyTypes.includes(ct) ? 'bg-indigo-600 text-white' : 'bg-white'}`}>{ct}</button>)}</div>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="Taille préférée..." value={profile.q.companySize} onChange={e => patchQ({ companySize: e.target.value })} />
              </div>}
              {step === 5 && <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs font-medium">Villes souhaitées</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.desiredCities.join(', ')} onChange={e => patchQ({ desiredCities: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Pays souhaités</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.desiredCountries.join(', ')} onChange={e => patchQ({ desiredCountries: split(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Télétravail</span><select className="w-full border rounded-lg px-3 py-2" value={profile.q.remote} onChange={e => patchQ({ remote: e.target.value })}><option>Hybride</option><option>Présentiel</option><option>Full remote</option></select></label>
                <label className="space-y-1"><span className="text-xs font-medium">Contraintes visa / transport</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.visaNote} onChange={e => patchQ({ visaNote: e.target.value })} /></label>
              </div>}
              {step === 6 && <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs font-medium">Date de début</span><input type="date" className="w-full border rounded-lg px-3 py-2" value={profile.q.startDate} onChange={e => patchQ({ startDate: e.target.value })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Durée min (mois)</span><input type="number" className="w-full border rounded-lg px-3 py-2" value={profile.q.minDur} onChange={e => patchQ({ minDur: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Rythme</span><select className="w-full border rounded-lg px-3 py-2" value={profile.q.schedule} onChange={e => patchQ({ schedule: e.target.value })}><option>Temps plein</option><option>Temps partiel</option></select></label>
                <label className="space-y-1"><span className="text-xs font-medium">Dates impératives</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.mandatoryDates} onChange={e => patchQ({ mandatoryDates: e.target.value })} /></label>
              </div>}
              {step === 7 && <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs font-medium">Rémunération min</span><input type="number" className="w-full border rounded-lg px-3 py-2" value={profile.q.minSalary} onChange={e => patchQ({ minSalary: Number(e.target.value) })} /></label>
                <label className="space-y-1"><span className="text-xs font-medium">Devise</span><select className="w-full border rounded-lg px-3 py-2" value={profile.q.currency} onChange={e => patchQ({ currency: e.target.value })}><option>EUR</option><option>GBP</option><option>USD</option><option>CHF</option></select></label>
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={profile.q.negotiable} onChange={e => patchQ({ negotiable: e.target.checked })} /> Rémunération négociable</label>
                <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={profile.q.unpaidOk} onChange={e => patchQ({ unpaidOk: e.target.checked })} /> Accepter non rémunéré uniquement si pertinent</label>
              </div>}
              {step === 8 && <div className="space-y-2 text-sm">
                {profile.q.languages.map((l, i) => (
                  <div key={i} className="flex gap-2">
                    <input className="border rounded-lg px-3 py-1.5" value={l.lang} onChange={e => { const n=[...profile.q.languages]; n[i]={...l, lang:e.target.value}; patchQ({languages:n}); }} />
                    <select className="border rounded-lg px-3 py-1.5" value={l.level} onChange={e => { const n=[...profile.q.languages]; n[i]={...l, level:e.target.value}; patchQ({languages:n}); }}>{['A2','B1','B2','C1','C2','Natif'].map(lv=><option key={lv}>{lv}</option>)}</select>
                  </div>
                ))}
                <button onClick={() => patchQ({ languages: [...profile.q.languages, { lang: 'Allemand', level: 'B1' }] })} className="px-3 py-1.5 border rounded-lg text-xs cursor-pointer">+ Ajouter langue</button>
              </div>}
              {step === 9 && <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <label className="space-y-1"><span className="text-xs font-medium">Travail équipe / individuel</span><select className="w-full border rounded-lg px-3 py-2" value={profile.q.teamPref} onChange={e => patchQ({ teamPref: e.target.value })}><option>Équipe</option><option>Équilibré</option><option>Individuel</option></select></label>
                <label className="space-y-1"><span className="text-xs font-medium">Autonomie</span><select className="w-full border rounded-lg px-3 py-2" value={profile.q.autonomy} onChange={e => patchQ({ autonomy: e.target.value })}><option>Encadré</option><option>Modéré</option><option>Fort</option></select></label>
                <label className="sm:col-span-2 space-y-1"><span className="text-xs font-medium">Culture recherchée</span><input className="w-full border rounded-lg px-3 py-2" value={profile.q.culture} onChange={e => patchQ({ culture: e.target.value })} /></label>
              </div>}
              {step === 10 && <div className="space-y-1.5 text-sm">
                {profile.q.priorities.map((pr, idx) => (
                  <div key={pr} className="flex justify-between items-center px-3 py-2 rounded-lg bg-slate-50 border">
                    <span><strong>#{idx + 1}</strong> {pr}</span>
                    <div className="flex gap-1">
                      <button onClick={() => movePriority(idx, -1)} disabled={idx === 0} className="px-2 py-0.5 border rounded bg-white cursor-pointer">↑</button>
                      <button onClick={() => movePriority(idx, 1)} disabled={idx === profile.q.priorities.length - 1} className="px-2 py-0.5 border rounded bg-white cursor-pointer">↓</button>
                    </div>
                  </div>
                ))}
              </div>}

              <div className="flex justify-between pt-3 border-t">
                <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className="px-4 py-2 border rounded-lg text-sm cursor-pointer disabled:opacity-40">Précédent</button>
                <div className="flex gap-2">
                  {step < 10 ? (
                    <>
                      <button onClick={() => setStep(step + 1)} className="px-3 py-2 text-sm text-slate-600 cursor-pointer">Passer</button>
                      <button onClick={() => setStep(step + 1)} className="px-4 py-2 bg-[#0F1E3A] text-white rounded-lg text-sm cursor-pointer">Suivant</button>
                    </>
                  ) : (
                    <button onClick={() => setShowQSummary(true)} className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm cursor-pointer">Voir le résumé</button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {tab === 'cv' && (
            <div className="space-y-5">
              <div className="bg-white p-6 rounded-xl border border-slate-200 flex flex-wrap justify-between items-center gap-3">
                <div><h1 className="text-2xl font-bold">Importation & Diagnostic du CV</h1><p className="text-xs text-slate-600">Formats PDF / DOCX (max 5 Mo) • Original jamais altéré • Zéro compétence inventée</p></div>
                <div className="flex gap-2">
                  <label className="px-4 py-2 rounded-lg bg-[#0F1E3A] text-white text-sm cursor-pointer">
                    {profile.cv ? 'Remplacer le CV' : 'Importer mon CV'}
                    <input type="file" accept=".pdf,.docx" className="hidden" onChange={e => {
                      const f = e.target.files?.[0]; if (!f) return; setCvError('');
                      const ext = f.name.split('.').pop()?.toUpperCase();
                      if (ext !== 'PDF' && ext !== 'DOCX') return setCvError('Format refusé : PDF ou DOCX uniquement.');
                      if (f.size > 5 * 1024 * 1024) return setCvError('Fichier > 5 Mo refusé.');
                      patchCV({
                        fileName: f.name, format: ext, sizeKb: Math.max(40, Math.round(f.size / 1024)),
                        analyzedAt: new Date().toLocaleString('fr-FR'), confirmed: false,
                        location: profile.q.desiredCities[0] || 'France', seniority: profile.q.currentStatus,
                        experiences: ['Expérience extraite (à confirmer)'], education: [profile.q.degreeName],
                        skills: [...profile.q.primaryRoles, 'Gestion de projet', 'Analyse'], tools: ['Excel'],
                        langs: profile.q.languages.map(l => `${l.lang} (${l.level})`),
                        diag: { strengths:['Positionnement clair'], weaknesses:['Quantifier vos résultats réels'], highlights:['Expérience principale en haut'], missingSkills:['Vérifier outils des offres'], missingKeywords:['Mots-clés métier si maîtrisés'], weakPhrasing:['Utiliser verbes d’action'], inconsistencies:['RAS'], quantify:['Volumes / budgets gérés'], priorities:['Confirmer les données détectées'] }
                      });
                      notify('CV importé et analysé. Merci de confirmer les infos extraites.');
                    }} />
                  </label>
                  {profile.cv && <button onClick={() => { patchCV(null); notify('CV supprimé.'); }} className="px-3 py-2 rounded-lg bg-rose-600 text-white text-sm cursor-pointer">Supprimer</button>}
                </div>
              </div>
              {cvError && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">{cvError}</div>}
              {profile.cv ? (
                <div className="grid lg:grid-cols-2 gap-5 text-sm">
                  <div className="bg-white p-6 rounded-xl border space-y-3">
                    <div className="flex justify-between items-center">
                      <div><p className="font-bold">{profile.cv.fileName}</p><p className="text-xs text-slate-500">{profile.cv.format} • {profile.cv.sizeKb} Ko • {profile.cv.analyzedAt}</p></div>
                      {profile.cv.confirmed ? <Badge tone="emerald">Confirmé</Badge> : <button onClick={() => { patchCV({ ...profile.cv, confirmed: true }); notify('Informations confirmées.'); }} className="px-3 py-1.5 rounded bg-emerald-600 text-white text-xs cursor-pointer">Confirmer</button>}
                    </div>
                    <button onClick={() => setCvEditing(!cvEditing)} className="px-3 py-1 border rounded text-xs cursor-pointer">{cvEditing ? 'Fermer édition' : 'Corriger les données extraites'}</button>
                    {cvEditing ? (
                      <div className="space-y-2">
                        <label className="block text-xs">Compétences (virgules)<input className="w-full border rounded p-2 mt-1" value={profile.cv.skills.join(', ')} onChange={e => patchCV({ ...profile.cv, skills: split(e.target.value) })} /></label>
                        <label className="block text-xs">Outils (virgules)<input className="w-full border rounded p-2 mt-1" value={profile.cv.tools.join(', ')} onChange={e => patchCV({ ...profile.cv, tools: split(e.target.value) })} /></label>
                      </div>
                    ) : (
                      <div className="space-y-2 text-xs">
                        <p><strong>Séniorité :</strong> {profile.cv.seniority}</p>
                        <p><strong>Formation :</strong> {profile.cv.education.join(', ')}</p>
                        <p><strong>Expériences :</strong> {profile.cv.experiences.join(' • ')}</p>
                        <p><strong>Compétences :</strong> {profile.cv.skills.join(', ')}</p>
                        <p><strong>Outils & Langues :</strong> {profile.cv.tools.join(', ')} | {profile.cv.langs.join(', ')}</p>
                      </div>
                    )}
                  </div>
                  <div className="bg-white p-6 rounded-xl border space-y-2.5 text-xs">
                    <h2 className="font-bold text-base">Diagnostic du profil ({completionScore(profile)} %)</h2>
                    <p><strong className="text-emerald-800">Forces :</strong> {profile.cv.diag.strengths.join(' • ')}</p>
                    <p><strong className="text-amber-800">Points faibles :</strong> {profile.cv.diag.weaknesses.join(' • ')}</p>
                    <p><strong>À valoriser :</strong> {profile.cv.diag.highlights.join(' • ')}</p>
                    <p><strong>Éléments à quantifier :</strong> {profile.cv.diag.quantify.join(' • ')}</p>
                    <p><strong>Formulations faibles :</strong> {profile.cv.diag.weakPhrasing.join(' • ')}</p>
                    <p><strong>Mots-clés / compétences absents :</strong> {profile.cv.diag.missingSkills.join(', ')} ({profile.cv.diag.missingKeywords.join(', ')})</p>
                    <p><strong>Cohérence :</strong> {profile.cv.diag.inconsistencies.join(' • ')}</p>
                    <p className="p-2.5 rounded bg-indigo-50 border border-indigo-200"><strong>Priorités :</strong> {profile.cv.diag.priorities.join(' • ')}</p>
                  </div>
                </div>
              ) : <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm">Importez un CV PDF ou DOCX pour obtenir son analyse et son diagnostic.</div>}
            </div>
          )}

          {tab === 'search' && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div><h1 className="text-2xl font-bold">Offres d’emploi vérifiées</h1><p className="text-xs text-slate-500">Dernière mise à jour : aujourd’hui 16h30 • Sources ATS/APIs autorisées (simulées)</p></div>
                <div className="flex gap-2">
                  {compare.length > 0 && <button onClick={() => setCompareModal(true)} className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-medium cursor-pointer">Comparer ({compare.length}/3)</button>}
                  <button onClick={() => { setAlerts(al => [{ id: 'al-' + Date.now(), title: `Alerte créée : ${query || fContract || 'Ma recherche'}`, desc: 'Notification dès qu’une offre dépasse votre seuil.', type: 'Nouvelle offre', date: 'À l’instant', read: false }, ...al]); notify('Alerte sauvegardée.'); }} className="px-3 py-1.5 rounded-lg border bg-white text-xs cursor-pointer">Créer une alerte</button>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input className="flex-1 border rounded-lg px-3 py-2 text-sm" placeholder='Ex : "Je cherche un stage de 6 mois en finance à Londres, à partir de septembre, dans une entreprise internationale."' value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && applyNL()} />
                  <button onClick={applyNL} className="px-4 py-2 rounded-lg bg-[#0F1E3A] text-white text-sm cursor-pointer">Analyser & Chercher</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                  <select className="border rounded-lg p-2" value={fContract} onChange={e => setFContract(e.target.value)}><option value="">Tous contrats</option>{CONTRACTS.map(c => <option key={c}>{c}</option>)}</select>
                  <input className="border rounded-lg p-2" placeholder="Ville (Paris, Londres...)" value={fCity} onChange={e => setFCity(e.target.value)} />
                  <select className="border rounded-lg p-2" value={fSector} onChange={e => setFSector(e.target.value)}><option value="">Tous secteurs</option>{['E-commerce','Technologie / SaaS','Luxe & Retail','Banque & Finance','Santé / MedTech','FinTech','CleanTech','Médias'].map(s => <option key={s}>{s}</option>)}</select>
                  <select className="border rounded-lg p-2" value={fRemote} onChange={e => setFRemote(e.target.value)}><option value="">Mode travail</option><option>Hybride</option><option>Présentiel</option><option>Full remote</option></select>
                  <select className="border rounded-lg p-2" value={fMinScore} onChange={e => setFMinScore(Number(e.target.value))}><option value={0}>Score : Tous</option><option value={60}>Score ≥ 60%</option><option value={75}>Score ≥ 75%</option><option value={85}>Score ≥ 85%</option></select>
                  <select className="border rounded-lg p-2 font-medium" value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="relevance">Tri : Pertinence</option><option value="screening">Tri : Screening</option><option value="date">Tri : Date</option><option value="salary">Tri : Salaire</option><option value="company">Tri : Entreprise</option></select>
                </div>
                <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                  <div className="flex gap-3">
                    <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={fSpontOnly} onChange={e => setFSpontOnly(e.target.checked)} /> Spontanée possible</label>
                    <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={showExpired} onChange={e => setShowExpired(e.target.checked)} /> Afficher les 5 expirées</label>
                  </div>
                  <span className="font-semibold">{searchResults.length} résultat(s)</span>
                </div>
                {(fContract || fCity || fSector || fRemote || fMinScore > 0 || fSpontOnly) && (
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {fContract && <button onClick={() => setFContract('')} className="px-2 py-0.5 rounded-full bg-slate-100 cursor-pointer">Contrat : {fContract} ×</button>}
                    {fCity && <button onClick={() => setFCity('')} className="px-2 py-0.5 rounded-full bg-slate-100 cursor-pointer">Ville : {fCity} ×</button>}
                    {fSector && <button onClick={() => setFSector('')} className="px-2 py-0.5 rounded-full bg-slate-100 cursor-pointer">Secteur : {fSector} ×</button>}
                    {fRemote && <button onClick={() => setFRemote('')} className="px-2 py-0.5 rounded-full bg-slate-100 cursor-pointer">Mode : {fRemote} ×</button>}
                    {fMinScore > 0 && <button onClick={() => setFMinScore(0)} className="px-2 py-0.5 rounded-full bg-slate-100 cursor-pointer">Score ≥ {fMinScore}% ×</button>}
                    {fSpontOnly && <button onClick={() => setFSpontOnly(false)} className="px-2 py-0.5 rounded-full bg-slate-100 cursor-pointer">Spontanée ×</button>}
                  </div>
                )}
              </div>

              {searchResults.length === 0 ? (
                <div className="p-6 bg-white rounded-xl border text-center text-sm text-slate-600">Aucune offre ne correspond à ces critères. Supprimez un filtre actif.</div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {searchResults.map(({ j, m: jm }) => (
                    <div key={j.id} className={`bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between gap-3 ${j.status === 'Expirée' ? 'opacity-70 bg-slate-50' : ''}`}>
                      <div className="space-y-2.5">
                        <div className="flex justify-between gap-2">
                          <div className="flex gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-[#0F1E3A] text-white font-bold text-xs flex items-center justify-center shrink-0">{j.logo}</div>
                            <div><h2 className="font-semibold text-sm">{j.title}</h2><p className="text-xs text-slate-600">{j.company} • {j.city}, {j.country}</p></div>
                          </div>
                          <div className="text-right shrink-0">
                            <Badge tone={jm.score >= 80 ? 'emerald' : 'violet'}>{jm.score} %</Badge>
                            <p className="text-[11px] text-slate-500 mt-1">{jm.screening !== null ? `Screening : ${jm.screening}%` : 'Données insuff.'}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge tone="navy">{j.contract}{j.dur ? ` • ${j.dur} mois` : ''}</Badge>
                          {j.salary && <Badge>{j.salary}</Badge>}
                          {j.isNew && j.status !== 'Expirée' && <Badge tone="violet">Nouvelle</Badge>}
                          {j.status === 'Expirée' && <Badge tone="rose">Expirée</Badge>}
                          {j.verified ? <Badge tone="emerald">Source vérifiée</Badge> : <Badge tone="amber">Vérif. partielle</Badge>}
                          {j.incomplete && <Badge tone="amber">Infos incomplètes</Badge>}
                          {j.spont && <Badge tone="violet">Spontanée possible</Badge>}
                          {j.dupes.length > 0 && <Badge>+{j.dupes.length} source fusionnée</Badge>}
                        </div>
                        <p className="text-[11px] text-slate-500">Source : {j.source} • Publiée {j.pub} • Vérifiée {j.verif}</p>
                      </div>
                      <div className="flex flex-wrap justify-between items-center gap-1.5 pt-2.5 border-t text-xs">
                        <button onClick={() => { setSelOfferId(j.id); setTab('detail'); setDraft(''); setPrepKind(''); }} className="px-3 py-1.5 rounded-lg bg-[#0F1E3A] text-white cursor-pointer">Voir l’offre</button>
                        <div className="flex gap-1">
                          <button onClick={() => setSaved(s => s.includes(j.id) ? s.filter(x => x !== j.id) : [...s, j.id])} className="px-2.5 py-1.5 rounded-lg border cursor-pointer">{saved.includes(j.id) ? 'Sauvegardée' : 'Sauvegarder'}</button>
                          <button onClick={() => setCompare(c => c.includes(j.id) ? c.filter(x => x !== j.id) : c.length < 3 ? [...c, j.id] : c)} className="px-2.5 py-1.5 rounded-lg border cursor-pointer">{compare.includes(j.id) ? '✓ Comp.' : 'Comparer'}</button>
                          <button onClick={() => setHideTarget(j)} className="px-2 py-1.5 rounded-lg border text-slate-600 cursor-pointer">Masquer</button>
                          <button onClick={() => setReportTarget(j)} className="px-2 py-1.5 rounded-lg border text-slate-600 cursor-pointer">Signaler</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'detail' && (
            <div className="space-y-5">
              <div className="flex justify-between items-center text-xs">
                <button onClick={() => setTab('search')} className="text-slate-700 hover:underline cursor-pointer">← Retour aux offres</button>
                <span className="text-slate-500">Détectée : {offer.det} • Publiée sur CareerFlow : {offer.pubCF}</span>
              </div>

              <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-3">
                {offer.incomplete && <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">Certaines informations n’ont pas pu être vérifiées sur la source originale.</div>}
                {offer.status === 'Expirée' && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900">Offre expirée sur la source originale ({offer.verif}).</div>}
                <div className="flex flex-wrap justify-between items-start gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap gap-1.5"><Badge tone={offer.status==='Active'?'emerald':offer.status==='Expirée'?'rose':'amber'}>{offer.status}</Badge><Badge tone="navy">{offer.contract}</Badge><Badge>{offer.source}</Badge></div>
                    <h1 className="text-2xl font-bold">{offer.title}</h1>
                    <p className="text-sm text-slate-700">{offer.company} ({offer.size}) • {offer.realLoc} • {offer.salary || 'Rémunération non communiquée'}</p>
                    <p className="text-xs text-slate-500">Publiée le {offer.pub} • Dernière vérification : {offer.verif}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button disabled={offer.status==='Expirée'} onClick={() => setApplyStep(1)} className="px-4 py-2 rounded-lg bg-[#0F1E3A] text-white font-medium cursor-pointer disabled:opacity-40">Postuler</button>
                    <button onClick={() => setSaved(s => s.includes(offer.id) ? s.filter(x => x !== offer.id) : [...s, offer.id])} className="px-3 py-2 rounded-lg border cursor-pointer">{saved.includes(offer.id) ? 'Sauvegardée' : 'Sauvegarder'}</button>
                    <button onClick={() => { upsertApp({}); notify('Offre ajoutée au suivi Kanban.'); }} className="px-3 py-2 rounded-lg border cursor-pointer">Ajouter au suivi</button>
                  </div>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-4 text-xs">
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <h2 className="font-bold text-sm">Résumé rapide</h2>
                  <p className="text-slate-700">{offer.summary}</p>
                  <ul className="list-disc pl-4 text-slate-600 space-y-1">
                    <li>Prochaine action : {offerMatch.miss.length ? 'Vérifier les compétences manquantes' : 'Préparer lettre et postuler'}</li>
                    <li>Vigilance : {offerMatch.missing[0] || 'Aucun frein majeur'}</li>
                    <li>Langues : {offer.reqLangs.join(', ')}</li>
                  </ul>
                </div>
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <div className="flex justify-between"><h2 className="font-bold text-sm">Compatibilité</h2><Badge tone="emerald">Confiance : {offerMatch.confidence}</Badge></div>
                  <p className="text-lg font-bold text-[#0F1E3A]">Votre profil correspond à {offerMatch.score} % à cette offre.</p>
                  {offerMatch.matching.map(x => <p key={x} className="text-emerald-800">✓ {x}</p>)}
                  {offerMatch.missing.map(x => <p key={x} className="text-amber-800">! {x}</p>)}
                  {offerMatch.uncertain.map(x => <p key={x} className="text-slate-600">? {x}</p>)}
                </div>
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <div className="flex justify-between"><h2 className="font-bold text-sm">Probabilité indicative de screening</h2>{offerMatch.level && <Badge tone="violet">{offerMatch.level}</Badge>}</div>
                  {offerMatch.insufficient ? (
                    <p className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-900">Nous ne disposons pas de suffisamment d’informations fiables pour calculer une estimation précise.</p>
                  ) : (
                    <p className="text-lg font-bold text-violet-800">Probabilité indicative de passer le premier screening : {offerMatch.screening} %.</p>
                  )}
                  <p className="p-2 rounded bg-slate-50 border text-[11px] text-slate-600">Cette estimation est indicative. Elle est basée sur la comparaison entre votre profil, votre CV et les critères visibles de l’offre. Elle ne prédit pas la décision du recruteur et ne garantit ni un entretien ni une embauche.</p>
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <div className="flex justify-between items-center"><h2 className="font-bold text-sm">Description (source préservée)</h2><a href={offer.url} target="_blank" rel="noreferrer" className="text-indigo-700 underline">Lien original ↗</a></div>
                  <p><strong>Missions :</strong> {offer.missions.join(' • ')}</p>
                  <p><strong>Responsabilités :</strong> {offer.resp.join(' • ')}</p>
                  <p><strong>Équipe :</strong> {offer.team} • <strong>Outils :</strong> {offer.tools.join(', ')}</p>
                  <p><strong>Environnement :</strong> {offer.env} • <strong>Conditions :</strong> {offer.cond}</p>
                  <p><strong>Requises :</strong> {offer.skills.join(', ')} {offer.nice.length ? `• Appréciées : ${offer.nice.join(', ')}` : ''}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <h2 className="font-bold text-sm">Comparaison avec votre CV</h2>
                  <p><strong>Compétences couvertes :</strong> {offerMatch.cov.join(', ') || 'Aucune'}</p>
                  <p><strong>Expériences à mettre en avant :</strong> {profile.cv?.diag.highlights.join(' • ') || 'Importez un CV'}</p>
                  <p><strong>À quantifier :</strong> {profile.cv?.diag.quantify.join(' • ') || 'Volumes/résultats réels'}</p>
                  <div className="p-2.5 rounded bg-slate-50 border"><strong>À ajouter UNIQUEMENT si réellement maîtrisées :</strong> {offerMatch.miss.concat(offer.nice).join(', ') || 'Tout est couvert'}</div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl border space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <h2 className="font-bold text-base">Préparation de candidature</h2>
                  <div className="flex flex-wrap gap-1">{TONES.map(t => <button key={t} onClick={() => setTone(t)} className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${tone === t ? 'bg-[#0F1E3A] text-white' : 'bg-white'}`}>{t}</button>)}</div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {[['cv','Adapter mon CV'],['letter','Générer une lettre'],['email','Préparer un e-mail'],['networking','Message de networking'],['interview','Réponses d’entretien']].map(([k, lbl]) => (
                    <button key={k} onClick={() => { if (draft && prepKind === k) setPrevDraft(draft); else setPrevDraft(''); setPrepKind(k); setDraft(genPrep(k, tone, profile, offer, offerMatch)); }} className="px-3 py-1.5 rounded-lg border hover:bg-slate-50 cursor-pointer">{lbl}</button>
                  ))}
                  <button onClick={() => { upsertApp({}); notify('Checklist initialisée dans le suivi.'); }} className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 cursor-pointer">Créer ma checklist</button>
                </div>
                {prepKind && (
                  <div className="space-y-2">
                    <textarea rows={7} className="w-full border rounded-xl p-3 text-xs font-mono bg-slate-50" value={draft} onChange={e => setDraft(e.target.value)} />
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button onClick={() => { navigator.clipboard?.writeText(draft); notify('Copié.'); }} className="px-3 py-1.5 border rounded-lg cursor-pointer">Copier</button>
                      <button onClick={() => { const b=new Blob([draft],{type:'text/plain'}); const u=URL.createObjectURL(b); const a=document.createElement('a'); a.href=u; a.download=`CareerFlow_${prepKind}.txt`; a.click(); }} className="px-3 py-1.5 border rounded-lg cursor-pointer">Télécharger (.txt)</button>
                      <button onClick={() => { setPrevDraft(draft); setDraft(genPrep(prepKind, tone, profile, offer, offerMatch)); }} className="px-3 py-1.5 border rounded-lg cursor-pointer">Régénérer</button>
                      {prevDraft && <button onClick={() => setShowPrevCompare(!showPrevCompare)} className="px-3 py-1.5 border rounded-lg cursor-pointer">Comparer ancienne version</button>}
                      <button onClick={() => { upsertApp({ status: 'Prête à envoyer' }); notify('Enregistré dans le suivi.'); }} className="px-3 py-1.5 bg-[#0F1E3A] text-white rounded-lg cursor-pointer">Enregistrer</button>
                    </div>
                    {showPrevCompare && prevDraft && <div className="grid sm:grid-cols-2 gap-2 p-3 bg-slate-100 rounded-lg text-xs"><pre className="whitespace-pre-wrap">{prevDraft}</pre><pre className="whitespace-pre-wrap">{draft}</pre></div>}
                  </div>
                )}
              </div>

              <div className="grid lg:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <div className="flex justify-between items-center"><h2 className="font-bold text-sm">Contacts publics simulés</h2><Badge>Aucune automatisation LinkedIn</Badge></div>
                  {CONTACTS.filter(c => c.offerId === offer.id).length === 0 ? (
                    <p className="text-slate-600">Nous n’avons pas trouvé de contact public suffisamment fiable pour cette offre.</p>
                  ) : CONTACTS.filter(c => c.offerId === offer.id).map(c => (
                    <div key={c.id} className="p-3 rounded-lg bg-slate-50 border space-y-1">
                      <div className="flex justify-between"><Badge tone="violet">{c.cat}</Badge><span>Accès : {c.access}</span></div>
                      <p className="font-bold text-sm">{c.name} — {c.role} ({c.loc})</p>
                      <p className="text-slate-500">Source : {c.src} • <a href={c.url} target="_blank" rel="noreferrer" className="underline text-indigo-700">Lien public ↗</a></p>
                      <p><strong>Pertinence :</strong> {c.why}</p>
                      <button onClick={() => { navigator.clipboard?.writeText(c.msg); notify('Message copié.'); }} className="px-2.5 py-1 border rounded bg-white cursor-pointer">Copier message suggéré</button>
                    </div>
                  ))}
                </div>
                <div className="bg-white p-5 rounded-xl border space-y-3">
                  <h2 className="font-bold text-sm">Checklist de candidature ({(existingApp?.checklist || DEFAULT_CHECKLIST()).filter(c => c.done).length}/12)</h2>
                  <div className="grid sm:grid-cols-2 gap-1.5">
                    {(existingApp?.checklist || DEFAULT_CHECKLIST()).map(ck => (
                      <label key={ck.id} className="flex items-center gap-2 p-1.5 rounded border hover:bg-slate-50 cursor-pointer">
                        <input type="checkbox" checked={ck.done} onChange={() => {
                          const list = (existingApp?.checklist || DEFAULT_CHECKLIST()).map(x => x.id === ck.id ? { ...x, done: !x.done } : x);
                          upsertApp({ checklist: list });
                        }} />
                        <span className={ck.done ? 'line-through text-slate-400' : ''}>{ck.label}</span>
                      </label>
                    ))}
                  </div>
                  {offer.spont && offer.spontInfo && (
                    <div className="p-3 rounded-lg bg-violet-50 border border-violet-200 space-y-1">
                      <p className="font-semibold text-violet-900">Candidature spontanée acceptée (Fiabilité : {offer.spontInfo.reliability})</p>
                      <p>{offer.spontInfo.tips}</p>
                      <a href={offer.spontInfo.url} target="_blank" rel="noreferrer" className="underline text-indigo-700">Portail officiel ↗</a>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border space-y-3">
                <h2 className="font-bold">Que voulez-vous faire maintenant ?</h2>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button disabled={offer.status==='Expirée'} onClick={() => setApplyStep(1)} className="px-4 py-2 rounded-lg bg-[#0F1E3A] text-white cursor-pointer disabled:opacity-40">Postuler maintenant</button>
                  <button onClick={() => { setPrepKind('cv'); setDraft(genPrep('cv', tone, profile, offer, offerMatch)); }} className="px-3 py-2 rounded-lg border cursor-pointer">Adapter mon CV d’abord</button>
                  <button onClick={() => { setSaved(s => s.includes(offer.id) ? s : [...s, offer.id]); notify('Offre sauvegardée.'); }} className="px-3 py-2 rounded-lg border cursor-pointer">Sauvegarder pour plus tard</button>
                  <button onClick={() => { upsertApp({ status: 'Relance prévue', followUpDate: applyFollowUp }); notify('Rappel programmé.'); }} className="px-3 py-2 rounded-lg border cursor-pointer">Demander un rappel</button>
                  <button onClick={() => { setHidden(h => [...h, offer.id]); setTab('search'); notify('Offre ignorée.'); }} className="px-3 py-2 rounded-lg text-slate-600 border cursor-pointer">Ignorer</button>
                </div>
              </div>
            </div>
          )}

          {tab === 'tracker' && (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div><h1 className="text-2xl font-bold">Suivi des candidatures ({apps.length})</h1><p className="text-xs text-slate-600">12 statuts • Rappels intelligents modifiables</p></div>
                <div className="flex gap-2 text-xs">
                  <button onClick={() => setTrackerMode('kanban')} className={`px-3 py-1.5 rounded-lg border cursor-pointer ${trackerMode==='kanban'?'bg-[#0F1E3A] text-white':'bg-white'}`}>Vue Kanban</button>
                  <button onClick={() => setTrackerMode('calendar')} className={`px-3 py-1.5 rounded-lg border cursor-pointer ${trackerMode==='calendar'?'bg-[#0F1E3A] text-white':'bg-white'}`}>Vue Calendrier</button>
                </div>
              </div>

              {trackerMode === 'kanban' ? (
                <div className="flex gap-3 overflow-x-auto pb-4">
                  {KANBAN.map(st => {
                    const col = apps.filter(a => a.status === st);
                    return (
                      <div key={st} className="min-w-[245px] max-w-[245px] bg-slate-100 rounded-xl p-3 border space-y-2">
                        <div className="flex justify-between text-xs font-bold"><span>{st}</span><Badge>{col.length}</Badge></div>
                        {col.length === 0 ? <p className="text-xs text-slate-400 italic py-3 text-center">Vide</p> : col.map(a => (
                          <div key={a.id} className="bg-white p-3 rounded-lg border space-y-1.5 text-xs">
                            <p className="font-semibold">{a.roleTitle}</p>
                            <p className="text-slate-600">{a.company} • {a.source}</p>
                            {a.followUpDate && <Badge tone="amber">Relance : {a.followUpDate}</Badge>}
                            <p className="p-1.5 rounded bg-slate-50 border text-[11px]"><strong>Action :</strong> {a.nextAction}</p>
                            <select className="w-full border rounded p-1 text-[11px]" value={a.status} onChange={e => {
                              const nextS = e.target.value;
                              setApps(prev => prev.map(x => x.id === a.id ? { ...x, status: nextS, history: [...x.history, { date: new Date().toLocaleDateString('fr-FR'), note: `-> ${nextS}` }] } : x));
                              notify(`Statut mis à jour : ${nextS}`);
                            }}>{KANBAN.map(s => <option key={s}>{s}</option>)}</select>
                            <div className="flex gap-1">
                              <button onClick={() => setSelApp(a)} className="flex-1 py-1 border rounded cursor-pointer">Notes & Rappel</button>
                              <button onClick={() => { setSelOfferId(a.offerId); setTab('detail'); }} className="px-2 py-1 border rounded cursor-pointer">Offre</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white p-5 rounded-xl border space-y-2 text-sm">
                  <h2 className="font-bold">Calendrier des entretiens, tests et relances</h2>
                  {apps.filter(a => a.followUpDate || a.interviewDate).map(a => (
                    <div key={a.id} className="p-3 rounded-lg border flex flex-wrap justify-between items-center gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        {a.interviewDate && <Badge tone="violet">Entretien/Test : {a.interviewDate}</Badge>}
                        {a.followUpDate && <Badge tone="amber">Relance : {a.followUpDate}</Badge>}
                        <span><strong>{a.company}</strong> — {a.roleTitle}</span>
                      </div>
                      <button onClick={() => setSelApp(a)} className="px-2.5 py-1 border rounded cursor-pointer">Modifier</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'spontaneous' && (
            <div className="space-y-4">
              <h1 className="text-2xl font-bold">Entreprises acceptant les candidatures spontanées</h1>
              <div className="grid md:grid-cols-2 gap-4 text-xs">
                {SPONTANEOUS.map(c => (
                  <div key={c.id} className="bg-white p-5 rounded-xl border space-y-2">
                    <div className="flex justify-between"><h2 className="font-bold text-base">{c.name}</h2><Badge tone="emerald">Pertinence {profile.q.desiredSectors.some(s => c.sector.includes(s.split(' ')[0])) ? '88' : '70'} %</Badge></div>
                    <p className="text-slate-600">{c.sector} • {c.size} • {c.loc}</p>
                    <div className="flex flex-wrap gap-1">{c.profiles.map(p => <Badge key={p}>{p}</Badge>)}</div>
                    <p><strong>Conseil :</strong> {c.tips}</p>
                    <div className="flex flex-wrap justify-between items-center pt-2 border-t text-slate-500">
                      <span>Vérifié le {c.verif} {c.email && `• ${c.email}`}</span>
                      <a href={c.url} target="_blank" rel="noreferrer" className="text-indigo-700 font-semibold underline">Portail officiel ↗</a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'assistant' && (
            <div className="grid lg:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border space-y-2">
                <div className="flex justify-between items-center"><h2 className="font-bold text-sm">5 Conversations démo</h2><button onClick={() => { const id = 't-' + Date.now(); setThreads(ts => [{ id, title: 'Nouvelle discussion', msgs: [{ u: 'ai', t: 'Bonjour ! Comment puis-je vous aider sur votre recherche ?' }] }, ...ts]); setActiveTh(id); }} className="px-2 py-1 border rounded text-xs cursor-pointer">+ Nouveau</button></div>
                {threads.map(t => <button key={t.id} onClick={() => setActiveTh(t.id)} className={`w-full text-left p-2.5 rounded-lg text-xs cursor-pointer ${activeTh === t.id ? 'bg-[#0F1E3A] text-white' : 'bg-slate-50 border'}`}>{t.title}</button>)}
              </div>
              <div className="lg:col-span-2 bg-white p-5 rounded-xl border flex flex-col justify-between min-h-[380px] space-y-3">
                <div className="space-y-2.5 text-sm overflow-y-auto max-h-[320px]">
                  {(threads.find(t => t.id === activeTh) || threads[0]).msgs.map((mg, i) => (
                    <div key={i} className={`p-3 rounded-xl max-w-[85%] ${mg.u === 'user' ? 'ml-auto bg-[#0F1E3A] text-white' : 'bg-slate-100 text-slate-800'}`}>{mg.t}</div>
                  ))}
                </div>
                <div className="flex gap-2 pt-2 border-t">
                  <input className="flex-1 border rounded-lg px-3 py-2 text-sm" placeholder="Posez une question sur votre CV, une offre, un entretien..." value={chatIn} onChange={e => setChatIn(e.target.value)} onKeyDown={e => {
                    if (e.key === 'Enter' && chatIn.trim()) {
                      const txt = chatIn.trim(); setChatIn('');
                      setThreads(ts => ts.map(t => t.id === activeTh ? { ...t, msgs: [...t.msgs, { u: 'user', t: txt }, { u: 'ai', t: `Selon votre projet (${profile.q.primaryRoles.join(', ')}), concentrez-vous sur les offres actives >80 % et n’ajoutez dans votre CV que vos résultats vérifiables.` }] } : t));
                    }
                  }} />
                  <button onClick={() => {
                    if (!chatIn.trim()) return;
                    const txt = chatIn.trim(); setChatIn('');
                    setThreads(ts => ts.map(t => t.id === activeTh ? { ...t, msgs: [...t.msgs, { u: 'user', t: txt }, { u: 'ai', t: `Selon votre projet (${profile.q.primaryRoles.join(', ')}), concentrez-vous sur les offres actives >80 % et n’ajoutez dans votre CV que vos résultats vérifiables.` }] } : t));
                  }} className="px-4 py-2 bg-[#0F1E3A] text-white rounded-lg text-sm cursor-pointer">Envoyer</button>
                </div>
              </div>
            </div>
          )}

          {tab === 'alerts' && (
            <div className="space-y-5">
              <h1 className="text-2xl font-bold">Alertes & Préférences e-mails</h1>
              <div className="grid lg:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-5 rounded-xl border space-y-2.5">
                  <h2 className="font-bold text-sm">Alertes récentes ({alerts.length})</h2>
                  {alerts.map(a => (
                    <div key={a.id} className="p-3 rounded-lg bg-slate-50 border flex justify-between items-start gap-2">
                      <div><p className="font-semibold">{a.title}</p><p className="text-slate-600">{a.desc}</p><span className="text-[11px] text-slate-400">{a.date}</span></div>
                      {a.offerId && <button onClick={() => { setSelOfferId(a.offerId); setTab('detail'); }} className="px-2.5 py-1 border rounded bg-white cursor-pointer">Voir</button>}
                    </div>
                  ))}
                </div>
                <div className="bg-white p-5 rounded-xl border space-y-3">
                  <div className="flex justify-between"><h2 className="font-bold text-sm">Consentement & Préférences e-mails</h2><Badge tone={emailPrefs.consent ? 'emerald' : 'amber'}>{emailPrefs.consent ? 'Consentement donné' : 'Consentement requis'}</Badge></div>
                  <label className="flex items-start gap-2 p-3 rounded-lg bg-slate-50 border cursor-pointer">
                    <input type="checkbox" checked={emailPrefs.consent} onChange={e => {
                      const ok = e.target.checked;
                      setEmailPrefs({ ...emailPrefs, consent: ok });
                      setConsents(cs => [{ id: 'c-' + Date.now(), action: 'E-mails CareerFlow (simulés)', ok, at: new Date().toLocaleString('fr-FR') }, ...cs]);
                      notify(ok ? 'Consentement e-mail enregistré.' : 'Désabonnement effectif.');
                    }} />
                    <span>J’accepte explicitement de recevoir les e-mails de veille CareerFlow (modifiables et désactivables en 1 clic).</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label>Adresse<input className="w-full border rounded p-2 mt-1" value={emailPrefs.addr} onChange={e => setEmailPrefs({ ...emailPrefs, addr: e.target.value })} /></label>
                    <label>Score min (%)<input type="number" className="w-full border rounded p-2 mt-1" value={emailPrefs.minScore} onChange={e => setEmailPrefs({ ...emailPrefs, minScore: Number(e.target.value) })} /></label>
                    <label>Fréquence<select className="w-full border rounded p-2 mt-1" value={emailPrefs.freq} onChange={e => setEmailPrefs({ ...emailPrefs, freq: e.target.value })}><option>Quotidien</option><option>Hebdomadaire</option><option>Immédiat</option></select></label>
                    <label>Heure / Max sem.<div className="flex gap-1 mt-1"><input type="time" className="border rounded p-2 flex-1" value={emailPrefs.hour} onChange={e => setEmailPrefs({ ...emailPrefs, hour: e.target.value })} /><input type="number" className="border rounded p-2 w-14" value={emailPrefs.maxWeek} onChange={e => setEmailPrefs({ ...emailPrefs, maxWeek: Number(e.target.value) })} /></div></label>
                  </div>
                  <button disabled={!emailPrefs.consent} onClick={() => setEmailPreviewOpen(true)} className="px-4 py-2 rounded-lg bg-[#0F1E3A] text-white cursor-pointer disabled:opacity-40">Aperçu avant envoi simulé</button>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border space-y-2 text-xs">
                <h2 className="font-bold text-sm">Historique des e-mails simulés ({emails.length})</h2>
                <div className="grid md:grid-cols-2 gap-2">{emails.map(e => <div key={e.id} className="p-3 rounded-lg border"><p className="font-semibold">{e.subject}</p><p className="text-slate-600">{e.preview} ({e.date})</p></div>)}</div>
              </div>
            </div>
          )}

          {tab === 'admin' && (
            <div className="space-y-5">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div><h1 className="text-2xl font-bold">Veille marché & Monitoring (Admin)</h1><p className="text-xs text-slate-600">Synchronisation multi-sources, déduplication et résilience isolée</p></div>
                <button onClick={() => {
                  const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                  setSources(ss => ss.map(s => s.status === 'Source indisponible' ? s : { ...s, last: now, det: s.det + 2, pub: s.pub + 1 }));
                  setLogs(ls => [{ id: 'l-' + Date.now(), time: now, src: 'Cycle global', lvl: 'INFO', msg: '5 sources synchronisées ; 1 source en erreur isolée sans blocage.' }, ...ls]);
                  notify('Synchronisation exécutée avec résilience.');
                }} className="px-4 py-2 rounded-lg bg-[#0F1E3A] text-white text-xs cursor-pointer">Lancer une synchronisation</button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                <div className="bg-white p-3 rounded-xl border"><p className="text-xl font-bold">{sources.reduce((a,s)=>a+s.det,0)}</p><p className="text-xs text-slate-500">Détectées</p></div>
                <div className="bg-white p-3 rounded-xl border"><p className="text-xl font-bold">{sources.reduce((a,s)=>a+s.pub,0)}</p><p className="text-xs text-slate-500">Publiées</p></div>
                <div className="bg-white p-3 rounded-xl border"><p className="text-xl font-bold">{sources.reduce((a,s)=>a+s.dup,0)}</p><p className="text-xs text-slate-500">Doublons fusionnés</p></div>
                <div className="bg-white p-3 rounded-xl border"><p className="text-xl font-bold">{JOBS.filter(j=>j.status==='Expirée').length}</p><p className="text-xs text-slate-500">Offres expirées</p></div>
                <div className="bg-white p-3 rounded-xl border"><p className="text-xl font-bold">{sources.filter(s=>s.err).length}</p><p className="text-xs text-slate-500">Sources en alerte</p></div>
              </div>
              <div className="bg-white p-5 rounded-xl border space-y-2 text-xs">
                <h2 className="font-bold text-sm">Sources officielles & erreurs isolées</h2>
                {sources.map(s => (
                  <div key={s.id} className="p-3 rounded-lg border flex flex-wrap justify-between gap-2">
                    <div><strong>{s.name}</strong> (toutes les {s.freq} min) • Dernière : {s.last}{s.err && <p className="text-rose-700 mt-0.5">{s.err}</p>}</div>
                    <Badge tone={s.status === 'Synchronisée avec succès' ? 'emerald' : s.status === 'Erreur temporaire' ? 'amber' : 'rose'}>{s.status}</Badge>
                  </div>
                ))}
              </div>
              <div className="grid md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <h2 className="font-bold text-sm">Journal des synchronisations</h2>
                  {logs.map(l => <div key={l.id} className="p-2 rounded bg-slate-50 border"><strong>[{l.lvl}] {l.src} ({l.time}) :</strong> {l.msg}</div>)}
                </div>
                <div className="bg-white p-5 rounded-xl border space-y-2">
                  <h2 className="font-bold text-sm">Signalements utilisateurs ({reports.length})</h2>
                  {reports.length === 0 ? <p className="text-slate-500">Aucun signalement soumis dans cette session.</p> : reports.map(r => <div key={r.id} className="p-2 rounded border"><strong>{r.title}</strong> — {r.reason} {r.note}</div>)}
                </div>
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4 max-w-4xl text-sm">
              <h1 className="text-2xl font-bold">Protection des données & Confidentialité</h1>
              <div className="bg-white p-5 rounded-xl border space-y-3">
                <p className="text-slate-700 text-xs">Aucun partage de votre CV sans action explicite • Aucune collecte privée inutile • Stockage 100 % local dans ce prototype.</p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button onClick={() => { const b = new Blob([JSON.stringify({ profile, apps, consents }, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = 'careerflow_donnees.json'; a.click(); notify('Export JSON téléchargé.'); }} className="px-3 py-2 border rounded-lg cursor-pointer">Télécharger mes données (.json)</button>
                  <button disabled={!profile.cv} onClick={() => { patchCV(null); notify('CV supprimé.'); }} className="px-3 py-2 border rounded-lg cursor-pointer disabled:opacity-40">Supprimer mon CV</button>
                  <button onClick={() => { localStorage.clear(); setProfiles(PROFILES); setApps(INIT_APPS); notify('Compte local réinitialisé.'); }} className="px-3 py-2 bg-rose-600 text-white rounded-lg cursor-pointer">Supprimer compte / Réinitialiser</button>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border space-y-2 text-xs">
                <h2 className="font-bold text-sm">Historique des consentements</h2>
                {consents.map(c => <div key={c.id} className="p-2.5 rounded bg-slate-50 border flex justify-between"><span>{c.action}</span><Badge tone={c.ok ? 'emerald' : 'neutral'}>{c.ok ? 'Accordé' : 'Révoqué'} • {c.at}</Badge></div>)}
              </div>
            </div>
          )}
        </main>
      </div>

      {loginModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3">
            <div className="flex justify-between items-center"><h2 className="font-bold">Se connecter (5 profils simulés)</h2><button onClick={() => setLoginModal(false)} className="cursor-pointer">✕</button></div>
            {profiles.map(p => (
              <button key={p.id} onClick={() => { setActivePid(p.id); setEmailPrefs(ep => ({ ...ep, addr: p.email })); setLoginModal(false); notify('Connecté : ' + p.name); }} className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer ${p.id === activePid ? 'border-[#0F1E3A] bg-slate-50' : ''}`}>
                <p className="font-bold text-sm">{p.name}</p><p className="text-slate-600">{p.headline}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {compareModal && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-4xl w-full space-y-4">
            <div className="flex justify-between items-center"><h2 className="font-bold">Comparateur d’offres</h2><button onClick={() => setCompareModal(false)} className="cursor-pointer">✕</button></div>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              {JOBS.filter(j => compare.includes(j.id)).map(j => { const jm = matchOffer(profile, j); return (
                <div key={j.id} className="p-4 rounded-xl border space-y-1.5">
                  <p className="font-bold text-sm">{j.title}</p><p>{j.company} • {j.city}</p>
                  <p><strong>Compatibilité :</strong> {jm.score} %</p>
                  <p><strong>Screening :</strong> {jm.screening !== null ? jm.screening + ' %' : 'Données insuff.'}</p>
                  <p><strong>Salaire :</strong> {j.salary || 'Non précisé'}</p>
                  <p><strong>Manquantes :</strong> {jm.miss.join(', ') || 'Aucune'}</p>
                  <button onClick={() => { setCompareModal(false); setSelOfferId(j.id); setTab('detail'); }} className="w-full mt-2 py-1.5 bg-[#0F1E3A] text-white rounded cursor-pointer">Ouvrir</button>
                </div>
              ); })}
            </div>
          </div>
        </div>
      )}

      {hideTarget && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 text-sm">
            <h2 className="font-bold">Masquer « {hideTarget.title} »</h2>
            <select className="w-full border rounded-lg p-2" value={hideReason} onChange={e => setHideReason(e.target.value)}>{HIDE_REASONS.map(r => <option key={r}>{r}</option>)}</select>
            <div className="flex justify-end gap-2"><button onClick={() => setHideTarget(null)} className="px-3 py-1.5 border rounded cursor-pointer">Annuler</button><button onClick={() => { setHidden(h => [...h, hideTarget.id]); notify(`Masquée (${hideReason}).`); setHideTarget(null); }} className="px-3 py-1.5 bg-[#0F1E3A] text-white rounded cursor-pointer">Confirmer</button></div>
          </div>
        </div>
      )}

      {reportTarget && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 text-sm">
            <h2 className="font-bold">Signaler un problème</h2>
            <select className="w-full border rounded-lg p-2" value={reportReason} onChange={e => setReportReason(e.target.value)}>{REPORT_REASONS.map(r => <option key={r}>{r}</option>)}</select>
            <textarea className="w-full border rounded-lg p-2" rows={3} placeholder="Commentaire..." value={reportNote} onChange={e => setReportNote(e.target.value)} />
            <div className="flex justify-end gap-2"><button onClick={() => setReportTarget(null)} className="px-3 py-1.5 border rounded cursor-pointer">Annuler</button><button onClick={() => { setReports(rs => [{ id: 'r-' + Date.now(), title: reportTarget.title, reason: reportReason, note: reportNote }, ...rs]); setReportNote(''); setReportTarget(null); notify('Signalement enregistré.'); }} className="px-3 py-1.5 bg-[#0F1E3A] text-white rounded cursor-pointer">Envoyer</button></div>
          </div>
        </div>
      )}

      {applyStep > 0 && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 text-sm">
            <div className="flex justify-between items-center"><h2 className="font-bold text-lg">Postuler — {offer.company}</h2><button onClick={() => setApplyStep(0)} className="cursor-pointer">✕</button></div>
            {applyStep < 10 ? (
              <>
                <p className="text-xs text-slate-500">Étape {applyStep} / 9</p>
                {applyStep === 1 && <div className="space-y-2"><p className="font-semibold">1. Sélectionner le CV :</p><label className="flex gap-2 p-2 border rounded cursor-pointer"><input type="radio" checked={applyCvMode==='adapted'} onChange={()=>setApplyCvMode('adapted')} /> CV adapté à l’offre</label><label className="flex gap-2 p-2 border rounded cursor-pointer"><input type="radio" checked={applyCvMode==='original'} onChange={()=>setApplyCvMode('original')} /> CV original ({profile.cv?.fileName || 'Aucun'})</label></div>}
                {applyStep === 2 && <p><strong>2. Vérifier le CV :</strong> Relisez vos expériences et chiffres réels.</p>}
                {applyStep === 3 && <p><strong>3. Vérifier la lettre de motivation :</strong> Assurez-vous qu’elle correspond au poste.</p>}
                {applyStep === 4 && <p><strong>4. Préparer l’e-mail :</strong> Préparez votre message d’accompagnement si demandé.</p>}
                {applyStep === 5 && <p><strong>5. Vérifier les infos clés :</strong> {offer.contract} • {offer.realLoc} • Début {profile.q.startDate}.</p>}
                {applyStep === 6 && <p className="break-all"><strong>6. Lien officiel :</strong> {offer.url}</p>}
                {applyStep === 7 && <p><strong>7. Suivi Kanban :</strong> Ajout automatique à l’étape « Prête à envoyer ».</p>}
                {applyStep === 8 && <label className="block"><strong>8. Date de relance :</strong><input type="date" className="w-full border rounded p-2 mt-1" value={applyFollowUp} onChange={e => setApplyFollowUp(e.target.value)} /></label>}
                {applyStep === 9 && <p><strong>9. Prêt à ouvrir la page officielle</strong> dans un nouvel onglet.</p>}
                <div className="flex justify-between pt-2 border-t">
                  <button disabled={applyStep===1} onClick={() => setApplyStep(applyStep - 1)} className="px-3 py-1.5 border rounded cursor-pointer disabled:opacity-40">Précédent</button>
                  <button onClick={() => { if (applyStep === 9) upsertApp({ status: 'Prête à envoyer', followUpDate: applyFollowUp }); setApplyStep(applyStep + 1); }} className="px-4 py-1.5 bg-[#0F1E3A] text-white rounded cursor-pointer">{applyStep === 9 ? 'Finaliser' : 'Suivant'}</button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-900">Votre candidature est prête.</div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <a href={offer.url} target="_blank" rel="noreferrer" className="px-4 py-2 bg-[#0F1E3A] text-white rounded-lg">Ouvrir la page officielle ↗</a>
                  <button onClick={() => { upsertApp({ status: 'Envoyée', appliedAt: new Date().toISOString().slice(0, 10), followUpDate: applyFollowUp, nextAction: `Relancer le ${applyFollowUp}` }); setApplyStep(0); notify('Marquée comme envoyée.'); }} className="px-3 py-2 bg-emerald-600 text-white rounded-lg cursor-pointer">Marquer comme envoyée</button>
                  <button onClick={() => setApplyStep(0)} className="px-3 py-2 border rounded-lg cursor-pointer">Voir ma checklist</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {selApp && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full space-y-3 text-xs">
            <div className="flex justify-between items-center"><h2 className="font-bold text-sm">{selApp.company} — {selApp.roleTitle}</h2><button onClick={() => setSelApp(null)} className="cursor-pointer">✕</button></div>
            <label className="block">Date de relance<input type="date" className="w-full border rounded p-2 mt-1" value={selApp.followUpDate || ''} onChange={e => { const u = { ...selApp, followUpDate: e.target.value }; setSelApp(u); setApps(as => as.map(x => x.id === u.id ? u : x)); }} /></label>
            <label className="block">Prochaine action<input className="w-full border rounded p-2 mt-1" value={selApp.nextAction} onChange={e => { const u = { ...selApp, nextAction: e.target.value }; setSelApp(u); setApps(as => as.map(x => x.id === u.id ? u : x)); }} /></label>
            <label className="block">Notes<textarea rows={3} className="w-full border rounded p-2 mt-1" value={selApp.notes} onChange={e => { const u = { ...selApp, notes: e.target.value }; setSelApp(u); setApps(as => as.map(x => x.id === u.id ? u : x)); }} /></label>
          </div>
        </div>
      )}

      {emailPreviewOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-5 max-w-lg w-full space-y-3 text-xs">
            <h2 className="font-bold text-sm">Aperçu avant envoi simulé</h2>
            <div className="p-3 rounded-lg bg-slate-50 border space-y-1">
              <p><strong>À :</strong> {emailPrefs.addr}</p>
              <p><strong>Objet :</strong> [CareerFlow] Résumé {emailPrefs.freq.toLowerCase()} — Offres ≥ {emailPrefs.minScore} %</p>
              <p className="pt-2 border-t">Bonjour, voici vos offres recommandées (NorthStar Commerce 89 %, Lumia Cloud 86 %). Désabonnement en 1 clic dans Alertes.</p>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEmailPreviewOpen(false)} className="px-3 py-1.5 border rounded cursor-pointer">Annuler</button>
              <button onClick={() => { setEmails(es => [{ id: 'e-' + Date.now(), to: emailPrefs.addr, subject: `[CareerFlow] Résumé ${emailPrefs.freq} (simulé)`, preview: `Offres ≥ ${emailPrefs.minScore}%`, date: 'Maintenant' }, ...es]); setEmailPreviewOpen(false); notify('E-mail simulé ajouté à l’historique.'); }} className="px-3 py-1.5 bg-[#0F1E3A] text-white rounded cursor-pointer">Confirmer l’envoi simulé</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div role="status" className="fixed bottom-4 right-4 z-50 bg-[#0F1E3A] text-white text-xs px-4 py-3 rounded-xl shadow-lg">{toast}</div>}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
