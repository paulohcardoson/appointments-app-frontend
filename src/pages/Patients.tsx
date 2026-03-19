import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { CreatePatientDialog } from '@/components/CreatePatientDialog';

interface AppointmentSummary {
  id: number;
  startTime: string;
  endTime: string;
}

interface Patient {
  id: number;
  fullName: string;
  phoneNumber: string;
  cpf: string;
  lastAppointment?: AppointmentSummary;
  nextAppointment?: AppointmentSummary;
}

interface PageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

interface PageResponse {
  content: Patient[];
  page: PageMetadata;
}

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export function Patients() {
  const { data, isLoading, error } = useQuery<PageResponse>({
    queryKey: ['patients'],
    queryFn: async () => {
      const response = await api.get('patients?page=0&size=10');
      return response.json();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Pacientes</h1>
        <CreatePatientDialog />
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-neutral-500">Carregando pacientes...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-500">Falha ao carregar pacientes.</div>
        ) : data?.content.length === 0 ? (
          <div className="p-8 text-center text-neutral-500">Nenhum paciente encontrado.</div>
        ) : (
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-6 py-3 font-medium text-neutral-900">Nome</th>
                <th className="px-6 py-3 font-medium text-neutral-900">CPF</th>
                <th className="px-6 py-3 font-medium text-neutral-900">Telefone</th>
                <th className="px-6 py-3 font-medium text-neutral-900">Última Consulta</th>
                <th className="px-6 py-3 font-medium text-neutral-900">Próxima Consulta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {data?.content.map((patient) => (
                <tr key={patient.id} className="hover:bg-neutral-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-neutral-900">{patient.fullName}</td>
                  <td className="px-6 py-4 text-neutral-600">{patient.cpf}</td>
                  <td className="px-6 py-4 text-neutral-600">{patient.phoneNumber}</td>
                  <td className="px-6 py-4 text-neutral-600">{formatDate(patient.lastAppointment?.startTime)}</td>
                  <td className="px-6 py-4 text-neutral-600">{formatDate(patient.nextAppointment?.startTime)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
