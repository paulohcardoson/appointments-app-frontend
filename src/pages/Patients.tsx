import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CreatePatientDialog } from "@/components/CreatePatientDialog";
import { Input } from "@/components/ui/input";
import {
	Pagination,
	PaginationContent,
	PaginationItem,
	PaginationNext,
	PaginationPrevious,
} from "@/components/ui/pagination";
import { api } from "@/lib/api";
import { formatCPF } from "@/utils/functions/formatCPF";
import { formatPhoneNumber } from "@/utils/functions/formatPhoneNumber";
import { useDebounce } from "@/utils/hooks/useDebounce";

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
	if (!dateString) return "-";
	return new Date(dateString).toLocaleString("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
};

export function Patients() {
	const [page, setPage] = useState(0);
	const [search, setSearch] = useState("");
	const debouncedSearch = useDebounce(search, 300);

	const { data, isLoading, error } = useQuery<PageResponse>({
		queryKey: ["patients", page, debouncedSearch],
		queryFn: async () => {
			const params = new URLSearchParams({
				page: String(page),
				size: "10",
			});
			if (debouncedSearch.trim()) {
				params.set("filter", debouncedSearch.trim());
			}
			const response = await api.get(`patients?${params}`);
			return response.json();
		},
	});

	const totalPages = data?.page.totalPages ?? 1;

	return (
		<div className="space-y-4">
			<div className="flex justify-between items-center">
				<h1 className="text-3xl font-bold tracking-tight">Pacientes</h1>
				<CreatePatientDialog />
			</div>

			<Input
				placeholder="Buscar por nome, CPF ou telefone..."
				value={search}
				onChange={(e) => {
					setSearch(e.target.value);
					setPage(0);
				}}
				className="max-w-sm bg-white h-10"
			/>

			<div className="bg-white rounded-xl  border border-neutral-200 overflow-hidden">
				{isLoading ? (
					<div className="p-8 text-center text-neutral-500">
						Carregando pacientes...
					</div>
				) : error ? (
					<div className="p-8 text-center text-red-500">
						Falha ao carregar pacientes.
					</div>
				) : data?.content.length === 0 ? (
					<div className="p-8 text-center text-neutral-500">
						Nenhum paciente encontrado.
					</div>
				) : (
					<table className="w-full table-fixed text-left text-sm">
						<thead className="bg-neutral-50 border-b border-neutral-200">
							<tr>
								<th className="w-1/4 px-6 py-3 font-medium text-neutral-900">
									Nome
								</th>
								<th className="w-1/6 px-6 py-3 font-medium text-neutral-900">
									CPF
								</th>
								<th className="w-1/6 px-6 py-3 font-medium text-neutral-900">
									Telefone
								</th>
								<th className="w-1/4 px-6 py-3 font-medium text-neutral-900">
									Última Consulta
								</th>
								<th className="w-1/4 px-6 py-3 font-medium text-neutral-900">
									Próxima Consulta
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-neutral-200">
							{data?.content.map((patient) => (
								<tr
									key={patient.id}
									className="hover:bg-neutral-50 transition-colors"
								>
									<td className="px-6 py-4 font-medium text-neutral-900 truncate">
										{patient.fullName}
									</td>
									<td className="px-6 py-4 text-neutral-600">
										{formatCPF(patient.cpf)}
									</td>
									<td className="px-6 py-4 text-neutral-600">
										{formatPhoneNumber(patient.phoneNumber)}
									</td>
									<td className="px-6 py-4 text-neutral-600">
										{formatDate(patient.lastAppointment?.startTime)}
									</td>
									<td className="px-6 py-4 text-neutral-600">
										{formatDate(patient.nextAppointment?.startTime)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</div>

			{totalPages > 1 && (
				<Pagination>
					<PaginationContent>
						<PaginationItem>
							<PaginationPrevious
								onClick={() => setPage((p) => Math.max(0, p - 1))}
								aria-disabled={page === 0}
								className={
									page === 0
										? "pointer-events-none opacity-50"
										: "cursor-pointer"
								}
							/>
						</PaginationItem>
						<PaginationItem className="text-sm text-neutral-600 px-2 flex items-center">
							Página {page + 1} de {totalPages}
						</PaginationItem>
						<PaginationItem>
							<PaginationNext
								onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
								aria-disabled={page >= totalPages - 1}
								className={
									page >= totalPages - 1
										? "pointer-events-none opacity-50"
										: "cursor-pointer"
								}
							/>
						</PaginationItem>
					</PaginationContent>
				</Pagination>
			)}
		</div>
	);
}
