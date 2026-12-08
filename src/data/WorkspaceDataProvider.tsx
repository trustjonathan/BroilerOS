import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { demoUserWorkspaceDataSource, type UserWorkspaceDataSource, type UserWorkspaceSnapshot } from './workspace';

interface WorkspaceDataState {
  source: UserWorkspaceDataSource;
  snapshot: UserWorkspaceSnapshot | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<boolean>;
}

const WorkspaceDataContext = createContext<WorkspaceDataState | null>(null);

export function WorkspaceDataProvider({
  source = demoUserWorkspaceDataSource,
  children,
}: {
  source?: UserWorkspaceDataSource;
  children: ReactNode;
}) {
  const [snapshot, setSnapshot] = useState<UserWorkspaceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSnapshot(await source.getSnapshot());
      return true;
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Workspace data could not be loaded.';
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <WorkspaceDataContext.Provider value={{ source, snapshot, loading, error, reload }}>
      {children}
    </WorkspaceDataContext.Provider>
  );
}

export function useWorkspaceState(): WorkspaceDataState {
  const state = useContext(WorkspaceDataContext);
  if (!state) throw new Error('WorkspaceDataProvider is required to render farmer screens.');
  return state;
}

export function useWorkspaceData(): WorkspaceDataState & { snapshot: UserWorkspaceSnapshot } {
  const state = useWorkspaceState();
  if (!state.snapshot) throw new Error('Workspace screens must wait for workspace data to load.');
  return { ...state, snapshot: state.snapshot };
}
