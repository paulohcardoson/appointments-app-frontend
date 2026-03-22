import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { startOfDay, endOfDay, startOfWeek, endOfWeek } from "date-fns";
import { Calendar, Users, CalendarCheck } from "lucide-react";
import { api } from "@/lib/api";

interface Patient {
	id: number;
	fullName: string;
}

interface Appointment {
	id: number;
	startTime: string;
	endTime: string;
	status: "CONFIRMED" | "NOT_CONFIRMED";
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

interface PatientsPageResponse {
	content: unknown[];
	page: PageMetadata;
}

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
	hour: "2-digit",
	minute: "2-digit",
	hour12: false,
});

export function DashboardHome() {
	const now = useMemo(() => new Date(), []);

	const todayFrom = useMemo(() => startOfDay(now).toISOString(), [now]);
	const todayTo = useMemo(() => endOfDay(now).toISOString(), [now]);
	const weekFrom = useMemo(() => startOfWeek(now, { weekStartsOn: 1 }).toISOString(), [now]);
	const weekTo = useMemo(() => endOfWeek(now, { weekStartsOn: 1 }).toISOString(), [now]);

	const patientsQuery = useQuery<PatientsPageResponse>({
		queryKey: ["dashboard-patients-count"],
		queryFn: async () => {
			const response = await api.get("patients?page=0&size=1");
			return response.json();
		},
	});

	const todayQuery = useQuery<PageResponse>({
		queryKey: ["dashboard-appointments-today", todayFrom, todayTo],
		queryFn: async () => {
			const params = new URLSearchParams({ page: "0", size: "100", from: todayFrom, to: todayTo });
			const response = await api.get(`appointments?${params}`);
			return response.json();
		},
	});

	const weekQuery = useQuery<PageResponse>({
		queryKey: ["dashboard-appointments-week", weekFrom, weekTo],
		queryFn: async () => {
			const params = new URLSearchParams({ page: "0", size: "1", from: weekFrom, to: weekTo });
			const response = await api.get(`appointments?${params}`);
			return response.json();
		},
	});

	const stats = [
		{
			label: "Total de Pacientes",
			query: patientsQuery,
			value: patientsQuery.data?.page.totalElements,
			icon: Users,
		},
		{
			label: "Agendamentos Hoje",
			query: todayQuery,
			value: todayQuery.data?.page.totalElements,
			icon: Calendar,
		},
		{
			label: "Agendamentos Esta Semana",
			query: weekQuery,
			value: weekQuery.data?.page.totalElements,
			icon: CalendarCheck,
		},
	];

	const todayAppointments = todayQuery.data?.content ?? [];

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold tracking-tight">Visão Geral</h1>
				<p className="text-neutral-500 mt-2">
					Bem-vindo(a) de volta! Aqui está uma visão geral dos seus agendamentos.
				</p>
			</div>

			<div className="grid grid-cols-3 gap-4">
				{stats.map((stat) => (
					<div
						key={stat.label}
						className="bg-white rounded-xl border border-neutral-200 p-6 flex items-center gap-4"
					>
						<div className="bg-neutral-100 rounded-lg p-3">
							<stat.icon className="h-5 w-5 text-neutral-700" />
						</div>
						<div>
							<p className="text-sm text-neutral-500">{stat.label}</p>
							<p className="text-2xl font-bold text-neutral-900">
								{stat.query.isPending
									? "..."
									: stat.query.isError
										? "—"
										: stat.value}
							</p>
						</div>
					</div>
				))}
			</div>

			<div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
				<div className="px-6 py-4 border-b border-neutral-200">
					<h2 className="font-semibold text-neutral-900">Agendamentos de Hoje</h2>
				</div>

				{todayQuery.isPending ? (
					<div className="p-8 text-center text-neutral-500">Carregando...</div>
				) : todayQuery.isError ? (
					<div className="p-8 text-center text-red-500">
						Falha ao carregar agendamentos.
					</div>
				) : todayAppointments.length === 0 ? (
					<div className="p-8 text-center text-neutral-500">
						Nenhum agendamento para hoje.
					</div>
				) : (
					<table className="w-full table-fixed text-left text-sm">
						<thead className="bg-neutral-50 border-b border-neutral-200">
							<tr>
								<th className="w-2/5 px-6 py-3 font-medium text-neutral-900">Paciente</th>
								<th className="w-1/5 px-6 py-3 font-medium text-neutral-900">Horário</th>
								<th className="w-1/5 px-6 py-3 font-medium text-neutral-900">Status</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-neutral-200">
							{todayAppointments.map((appointment) => (
								<tr key={appointment.id} className="hover:bg-neutral-50 transition-colors">
									<td className="px-6 py-4 font-medium text-neutral-900 truncate">
										{appointment.patient.fullName}
									</td>
									<td className="px-6 py-4 text-neutral-600">
										{timeFormatter.format(new Date(appointment.startTime))}
										{" – "}
										{timeFormatter.format(new Date(appointment.endTime))}
									</td>
									<td className="px-6 py-4">
										<span
											className={
												appointment.status === "CONFIRMED"
													? "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800"
													: "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-800"
											}
										>
											{appointment.status === "CONFIRMED" ? "Confirmado" : "Não confirmado"}
										</span>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				)}
			</div>
		</div>
	);
}
