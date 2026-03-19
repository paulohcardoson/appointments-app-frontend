import { api } from '@/lib/api';
import { useAuthStore } from '../store/useAuthStore';

export function Dashboard() {
  const { setIsAuthenticated } = useAuthStore();

  const logout = async () => {
    await api.post('/logout');
    setIsAuthenticated(false);
  }

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-xl shadow-sm text-center">
        <h1 className="text-2xl font-bold mb-4">Dashboard</h1>
        <p className="text-neutral-600 mb-8">Você está logado com sucesso!</p>
        <button
          onClick={() => logout()}
          className="px-4 py-2 bg-neutral-900 text-white rounded-md hover:bg-neutral-800 transition-colors"
        >
          Sair
        </button>
      </div>
    </div>
  );
}
