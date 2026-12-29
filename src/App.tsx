import { useState, useEffect, useCallback } from 'react';
import { Menu, FilePlus2 } from 'lucide-react';
import { Sidebar, type AppRoute } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { AnalyzerInputView } from './components/AnalyzerInputView';
import { ProjectsListView } from './components/ProjectsListView';
import { WorkspaceView } from './components/WorkspaceView';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast, type ToastMessage } from './components/Toast';
import { BrandMark } from './components/BrandMark';
import { loadProjects, removeProject, upsertProject } from './lib/storage';
import { calculateReadiness } from './lib/readiness';
import { SAMPLE_REQUESTS } from './lib/sampleProjects';
import type { AnalyzeApiResponse, ProjectInput, ProjectRecord } from './lib/types';

export default function App() {
  const [projects, setProjects] = useState<ProjectRecord[]>(() => loadProjects());
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [activeProject, setActiveProject] = useState<ProjectRecord | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [prefillInput, setPrefillInput] = useState<ProjectInput | undefined>(undefined);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<ProjectRecord | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {
        if (!cancelled) setGeminiConfigured(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalPendingClarifications = projects.reduce(
    (sum, p) => sum + calculateReadiness(p.analysis).counts.unresolvedQuestions,
    0
  );

  const handleNavigate = (nextRoute: Exclude<AppRoute, 'workspace'>) => {
    setAnalyzeError(null);
    if (nextRoute === 'analyze') {
      setPrefillInput(undefined);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrySample = () => {
    setAnalyzeError(null);
    setPrefillInput({ ...SAMPLE_REQUESTS[0].input });
    setRoute('analyze');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProject = (project: ProjectRecord) => {
    setActiveProject(project);
    setIsDirty(false);
    setRoute('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyzeSubmit = async (input: ProjectInput) => {
    setIsAnalyzing(true);
    setAnalyzeError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 28000);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal: controller.signal,
      });

      const data = (await response.json()) as Partial<AnalyzeApiResponse> & { error?: string };
      if (!response.ok || !data.analysis || !data.engine) {
        throw new Error(data.error || 'Analysis request failed. Please try again.');
      }

      const now = new Date().toISOString();
      const newRecord: ProjectRecord = {
        id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: now,
        updatedAt: now,
        input,
        engine: data.engine,
        engineDetail: data.engineDetail || '',
        analysis: data.analysis,
        isCompleted: false,
      };

      setActiveProject(newRecord);
      setIsDirty(true);
      setRoute('workspace');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify(
        data.engine === 'gemini' ? 'success' : 'info',
        data.engine === 'gemini'
          ? 'Analysis complete using Gemini AI.'
          : 'Analysis complete using the rule-based fallback analyzer.'
      );
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const msg = isAbort
        ? 'Analysis timed out. Please try again.'
        : err instanceof Error
          ? err.message
          : 'Unable to analyze requirements.';
      setAnalyzeError(msg);
      notify('error', msg);
    } finally {
      window.clearTimeout(timeoutId);
      setIsAnalyzing(false);
    }
  };

  const handleUpdateActiveProject = (updated: ProjectRecord) => {
    setActiveProject(updated);
    setIsDirty(true);
  };

  const handleSaveActiveProject = () => {
    if (!activeProject) return;
    const toSave: ProjectRecord = {
      ...activeProject,
      updatedAt: new Date().toISOString(),
    };
    const res = upsertProject(toSave);
    if (res.ok) {
      setProjects(res.projects);
      setActiveProject(toSave);
      setIsDirty(false);
      notify('success', `Saved "${toSave.input.projectName}" to local storage.`);
    } else {
      notify('error', res.error || 'Failed to save project.');
    }
  };

  const handleConfirmDelete = () => {
    if (!projectToDelete) return;
    const res = removeProject(projectToDelete.id);
    if (res.ok) {
      setProjects(res.projects);
      if (activeProject?.id === projectToDelete.id) {
        setActiveProject(null);
        setIsDirty(false);
        setRoute('dashboard');
      }
      notify('success', `Deleted "${projectToDelete.input.projectName}".`);
    } else {
      notify('error', res.error || 'Could not delete project.');
    }
    setProjectToDelete(null);
  };

  const isActiveSaved = Boolean(
    activeProject && projects.some((p) => p.id === activeProject.id)
  );

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-slate-100">
      <Sidebar
        activeRoute={route}
        projectCount={projects.length}
        pendingClarifications={totalPendingClarifications}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={handleNavigate}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Mobile / Tablet Top Header (hidden on lg where sidebar is always visible) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-800/80 bg-[#0E1526]/95 px-4 backdrop-blur-xs lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2"
          >
            <BrandMark className="h-6 w-6" />
            <span className="font-display text-base font-bold tracking-tight text-slate-50">
              BriefReady
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigate('analyze')}
            aria-label="New project analysis"
            className="rounded-lg bg-violet-600 p-2 text-white hover:bg-violet-500"
          >
            <FilePlus2 className="h-4 w-4" />
          </button>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {route === 'dashboard' && (
            <DashboardView
              projects={projects}
              onNewAnalysis={() => handleNavigate('analyze')}
              onTrySample={handleTrySample}
              onOpenProject={handleOpenProject}
              onDeleteProject={(p) => setProjectToDelete(p)}
              onViewAllProjects={() => handleNavigate('projects')}
            />
          )}

          {route === 'analyze' && (
            <AnalyzerInputView
              key={prefillInput ? prefillInput.projectName : 'blank'}
              initialInput={prefillInput}
              geminiConfigured={geminiConfigured}
              isAnalyzing={isAnalyzing}
              errorMessage={analyzeError}
              onSubmit={handleAnalyzeSubmit}
              onCancel={() => handleNavigate('dashboard')}
            />
          )}

          {route === 'projects' && (
            <ProjectsListView
              projects={projects}
              onNewAnalysis={() => handleNavigate('analyze')}
              onOpenProject={handleOpenProject}
              onDeleteProject={(p) => setProjectToDelete(p)}
            />
          )}

          {route === 'workspace' && activeProject && (
            <WorkspaceView
              project={activeProject}
              isSaved={isActiveSaved}
              isDirty={isDirty}
              onBack={() => handleNavigate(projects.length > 0 ? 'projects' : 'dashboard')}
              onUpdateProject={handleUpdateActiveProject}
              onSaveProject={handleSaveActiveProject}
              onDeleteProject={() => setProjectToDelete(activeProject)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      <ConfirmModal
        open={Boolean(projectToDelete)}
        title="Delete saved project?"
        description={
          projectToDelete
            ? `This will permanently remove "${projectToDelete.input.projectName}" and its structured brief from this browser's local storage.`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setProjectToDelete(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
