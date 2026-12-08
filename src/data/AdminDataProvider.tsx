import { createContext, useContext, type ReactNode } from 'react';
import { demoAdminDataSource, type AdminDataSource } from './admin';

const AdminDataContext = createContext<AdminDataSource | null>(null);

export function AdminDataProvider({
  source = demoAdminDataSource,
  children,
}: {
  source?: AdminDataSource;
  children: ReactNode;
}) {
  return <AdminDataContext.Provider value={source}>{children}</AdminDataContext.Provider>;
}

export function useAdminDataSource(): AdminDataSource {
  const source = useContext(AdminDataContext);
  if (!source) throw new Error('AdminDataProvider is required to render admin screens.');
  return source;
}
