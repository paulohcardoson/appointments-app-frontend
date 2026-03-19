export function DashboardHome() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Visão Geral</h1>
        <p className="text-neutral-500 mt-2">Bem-vindo(a) de volta! Aqui está uma visão geral dos seus agendamentos.</p>
      </div>
      
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Placeholder cards */}
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex flex-row items-center justify-between pb-2">
            <h3 className="tracking-tight text-sm font-medium">Total de Pacientes</h3>
          </div>
          <div className="text-2xl font-bold">--</div>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex flex-row items-center justify-between pb-2">
            <h3 className="tracking-tight text-sm font-medium">Agendamentos de Hoje</h3>
          </div>
          <div className="text-2xl font-bold">--</div>
        </div>
      </div>
    </div>
  );
}
