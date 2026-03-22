import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { endOfDay, format, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { CreateAppointmentDialog } from "@/components/CreateAppointmentDialog";
import { EditAppointmentDialog } from "@/components/EditAppointmentDialog";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Pagination,
	PaginationContent,
	PaginationItem,
	PaginationNext,
	PaginationPrevious,
} from "@/components/ui/pagination";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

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

const formatter = new Intl.DateTimeFormat("pt-BR", {
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
	hour: "2-digit",
	minute: "2-digit",
	hour12: false,
});

export function Appointments() {
	const queryClient = useQueryClient();
	const [page, setPage] = useState(0);

	const defaultRange = useMemo<DateRange>(
		() => ({
			from: startOfDay(new Date()),
			to: endOfDay(new Date()),
		}),
		[],
	);

	const [range, setRange] = useState<DateRange | undefined>(defaultRange);
	const [editingAppointment, setEditingAppointment] =
		useState<Appointment | null>(null);
	const [deletingAppointment, setDeletingAppointment] =
		useState<Appointment | null>(null);

	const from = range?.from;
	const to = range?.to;

	const { data, isLoading, error } = useQuery<PageResponse>({
		queryKey: ["appointments", page, from?.toISOString(), to?.toISOString()],
		queryFn: async () => {
			const params = new URLSearchParams({
				page: String(page),
				size: "10",
				from: (from ?? new Date()).toISOString(),
				to: (to ?? from ?? new Date()).toISOString(),
			});
			const response = await api.get(`appointments?${params}`);
			return response.json();
		},
		enabled: !!from,
	});

	const deleteMutation = useMutation({
		mutationFn: async (id: number) => {
			await api.delete(`appointments/${id}`);
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["appointments"] });
			setDeletingAppointment(null);
		},
	});

	const totalPages = data?.page.totalPages ?? 1;

	const rangeLabel = useMemo(() => {
		if (!from) return "Selecione um período";
		if (!to) return format(from, "dd MMM yyyy", { locale: ptBR });
		return `${format(from, "dd MMM", { locale: ptBR })} – ${format(to, "dd MMM yyyy", { locale: ptBR })}`;
	}, [from, to]);

	return (
		<div className="space-y-6">
			<div className="flex justify-between items-center">
				<h1 className="text-3xl font-bold tracking-tight">Agendamentos</h1>
				<CreateAppointmentDialog />
			</div>

			<Popover>
				<PopoverTrigger asChild>
					<Button
						variant="outline"
						className={cn(
							"w-64 justify-start text-left font-normal",
							!from && "text-muted-foreground",
						)}
					>
						<CalendarIcon className="mr-2 h-4 w-4" />
						<span className="capitalize">{rangeLabel}</span>
					</Button>
				</PopoverTrigger>
				<PopoverContent className="w-auto p-0" align="start">
					<Calendar
						mode="range"
						selected={range}
						onSelect={(r) => {
							setRange(r);
							setPage(0);
						}}
						locale={ptBR}
						initialFocus
					/>
				</PopoverContent>
			</Popover>

			<div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
				{!from ? (
					<div className="p-8 text-center text-neutral-500">
						Selecione um período para visualizar os agendamentos.
					</div>
				) : isLoading ? (
					<div className="p-8 text-center text-neutral-500">
						Carregando agendamentos...
					</div>
				) : error ? (
					<div className="p-8 text-center text-red-500">
						Falha ao carregar agendamentos.
					</div>
				) : data?.content.length === 0 ? (
					<div className="p-8 text-center text-neutral-500">
						Nenhum agendamento encontrado para este período.
					</div>
				) : (
					<table className="w-full table-fixed text-left text-sm">
						<thead className="bg-neutral-50 border-b border-neutral-200">
							<tr>
								<th className="w-2/5 px-6 py-3 font-medium text-neutral-900">
									Paciente
								</th>
								<th className="w-1/5 px-6 py-3 font-medium text-neutral-900">
									Início
								</th>
								<th className="w-1/5 px-6 py-3 font-medium text-neutral-900">
									Fim
								</th>
								<th className="w-1/5 px-6 py-3 font-medium text-neutral-900">
									Status
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-neutral-200">
							{data?.content.map((appointment) => (
								<ContextMenu key={appointment.id}>
									<ContextMenuTrigger asChild>
										<tr className="hover:bg-neutral-50 transition-colors cursor-default">
											<td className="px-6 py-4 font-medium text-neutral-900 truncate">
												{appointment.patient.fullName}
											</td>
											<td className="px-6 py-4 text-neutral-600">
												{formatter.format(new Date(appointment.startTime))}
											</td>
											<td className="px-6 py-4 text-neutral-600">
												{formatter.format(new Date(appointment.endTime))}
											</td>
											<td className="px-6 py-4">
												<span
													className={
														appointment.status === "CONFIRMED"
															? "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800"
															: "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-800"
													}
												>
													{appointment.status === "CONFIRMED"
														? "Confirmado"
														: "Não confirmado"}
												</span>
											</td>
										</tr>
									</ContextMenuTrigger>
									<ContextMenuContent>
										<ContextMenuItem
											onSelect={() => setEditingAppointment(appointment)}
										>
											Editar
										</ContextMenuItem>
										<ContextMenuItem
											className="text-red-600 focus:text-red-600"
											onSelect={() => setDeletingAppointment(appointment)}
										>
											Excluir
										</ContextMenuItem>
									</ContextMenuContent>
								</ContextMenu>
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

			{editingAppointment && (
				<EditAppointmentDialog
					appointment={editingAppointment}
					open={!!editingAppointment}
					onOpenChange={(open) => {
						if (!open) setEditingAppointment(null);
					}}
				/>
			)}

			<Dialog
				open={!!deletingAppointment}
				onOpenChange={(open) => {
					if (!open) setDeletingAppointment(null);
				}}
			>
				<DialogContent className="sm:max-w-sm">
					<DialogHeader>
						<DialogTitle>Excluir Agendamento</DialogTitle>
					</DialogHeader>
					<p className="text-sm text-neutral-600">
						Tem certeza que deseja excluir o agendamento de{" "}
						<span className="font-medium text-neutral-900">
							{deletingAppointment?.patient.fullName}
						</span>
						? Esta ação não pode ser desfeita.
					</p>
					<div className="flex justify-end gap-3 pt-2">
						<Button
							variant="outline"
							onClick={() => setDeletingAppointment(null)}
						>
							Cancelar
						</Button>
						<Button
							variant="destructive"
							disabled={deleteMutation.isPending}
							onClick={() =>
								deletingAppointment &&
								deleteMutation.mutate(deletingAppointment.id)
							}
						>
							{deleteMutation.isPending ? "Excluindo..." : "Excluir"}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
