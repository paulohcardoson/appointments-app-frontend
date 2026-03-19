import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { CreateAppointmentDialog } from '@/components/CreateAppointmentDialog';

interface Patient {
  id: number;
  fullName: string;
}

interface Appointment {
  id: number;
  startTime: string;
  endTime: string;
  patient: Patient;
}

interface PageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

interface PageResponse {
  content: Appointment[];
  page: PageMetadata;
}

export function Appointments() {
  const { data, isLoading, error } = useQuery<PageResponse>({
    queryKey: ['appointments'],
    queryFn: async () => {
      const response = await api.get('appointments?page=0&size=10');
      return response.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Agendamentos</h1>
        <CreateAppointmentDialog />
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-neutral-500">Carregando agendamentos...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">Falha ao carregar agendamentos.</div>
        ) : data?.content.length === 0 ? (
          <div className="p-8 text-center text-neutral-500">Nenhum agendamento encontrado.</div>
        ) : (
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-6 py-3 font-medium text-neutral-900">Paciente</th>
                <th className="px-6 py-3 font-medium text-neutral-900">Início</th>
                <th className="px-6 py-3 font-medium text-neutral-900">Fim</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {data?.content.map((appointment) => {
                const start = new Date(appointment.startTime);
                const end = new Date(appointment.endTime);

                const formatter = new Intl.DateTimeFormat('pt-BR', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                });

                return (
                  <tr key={appointment.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-neutral-900">{appointment.patient.fullName}</td>
                    <td className="px-6 py-4 text-neutral-600">{formatter.format(start)}</td>
                    <td className="px-6 py-4 text-neutral-600">{formatter.format(end)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
