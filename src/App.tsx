import { DatabaseProvider, useDatabase } from './providers/DatabaseProvider';
import { HomePage } from './pages/HomePage';
import { ExplorerPage } from './pages/ExplorerPage';

function AppContent() {
  const { dbName } = useDatabase();
  return dbName ? <ExplorerPage /> : <HomePage />;
}

export default function App() {
  return (
    <DatabaseProvider>
      <AppContent />
    </DatabaseProvider>
  );
}
