import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";

interface AppointmentResponse {
	id: number;
	startTime: string;
	endTime: string;
	status: "CONFIRMED" | "NOT_CONFIRMED";
	patient: {
		id: number;
		name: string;
		cpf: string;
		phone: string;
	};
}

export function ConfirmAppointment() {
	const [searchParams] = useSearchParams();
	const [appointment, setAppointment] = useState<AppointmentResponse | null>(
		null,
	);
	const [error, setError] = useState(false);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const token = searchParams.get("token");

		api
			.get("appointments/confirm", { searchParams: token ? { token } : {} })
			.json<AppointmentResponse>()
			.then((data) => setAppointment(data))
			.catch(() => setError(true))
			.finally(() => setLoading(false));
	}, [searchParams]);

	if (loading) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-neutral-50">
				<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neutral-900" />
			</div>
		);
	}

	if (error || !appointment) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-neutral-50">
				<div className="max-w-md w-full mx-4 bg-white rounded-2xl border border-neutral-200 p-8 text-center">
					<div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
						<svg
							className="w-8 h-8 text-red-600"
							fill="none"
							viewBox="0 0 24 24"
							stroke="currentColor"
						>
							<title>Close</title>
							<path
								strokeLinecap="round"
								strokeLinejoin="round"
								strokeWidth={2}
								d="M6 18L18 6M6 6l12 12"
							/>
						</svg>
					</div>
					<h1 className="text-xl font-semibold text-neutral-900 mb-2">
						Confirmação falhou
					</h1>
					<p className="text-neutral-500 text-sm">
						O link de confirmação é inválido ou já expirou. Entre em contato com
						a clínica para reagendar.
					</p>
				</div>
			</div>
		);
	}

	const start = new Date(appointment.startTime);
	const end = new Date(appointment.endTime);

	const dateLabel = start.toLocaleDateString("pt-BR", {
		weekday: "long",
		year: "numeric",
		month: "long",
		day: "numeric",
	});

	const timeLabel = `${start.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} – ${end.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;

	return (
		<div className="min-h-screen flex items-center justify-center bg-neutral-50">
			<div className="max-w-md w-full mx-4 bg-white rounded-2xl border border-neutral-200 p-8 text-center">
				<div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
					<svg
						className="w-8 h-8 text-green-600"
						fill="none"
						viewBox="0 0 24 24"
						stroke="currentColor"
					>
						<title>Check</title>
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth={2}
							d="M5 13l4 4L19 7"
						/>
					</svg>
				</div>
				<h1 className="text-xl font-semibold text-neutral-900 mb-1">
					Consulta confirmada
				</h1>
				<p className="text-neutral-500 text-sm mb-6">
					Sua consulta foi confirmada com sucesso.
				</p>

				<div className="bg-neutral-50 rounded-xl p-4 text-left space-y-3">
					<div>
						<p className="text-xs text-neutral-400 uppercase tracking-wide mb-0.5">
							Paciente
						</p>
						<p className="text-sm font-medium text-neutral-800">
							{appointment.patient.name}
						</p>
					</div>
					<div>
						<p className="text-xs text-neutral-400 uppercase tracking-wide mb-0.5">
							Data
						</p>
						<p className="text-sm font-medium text-neutral-800">{dateLabel}</p>
					</div>
					<div>
						<p className="text-xs text-neutral-400 uppercase tracking-wide mb-0.5">
							Horário
						</p>
						<p className="text-sm font-medium text-neutral-800">{timeLabel}</p>
					</div>
					<div>
						<p className="text-xs text-neutral-400 uppercase tracking-wide mb-0.5">
							Status
						</p>
						<span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
							<span className="w-1.5 h-1.5 bg-green-500 rounded-full" />
							{appointment.status}
						</span>
					</div>
				</div>
			</div>
		</div>
	);
}
