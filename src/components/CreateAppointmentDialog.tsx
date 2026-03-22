import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parse } from "date-fns";
import { CalendarIcon, ChevronsUpDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

interface PatientOption {
	id: number;
	fullName: string;
}

interface PatientsPageResponse {
	content: PatientOption[];
	page: {
		size: number;
		number: number;
		totalElements: number;
		totalPages: number;
	};
}

const timeSchema = z
	.string()
	.min(1, "Informe o horário.")
	.regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato 24h (HH:MM).");

const formSchema = z
	.object({
		patientId: z.string().min(1, "Selecione um paciente."),
		// Datas são armazenadas como strings no formato ISO simples: yyyy-MM-dd
		startDate: z.string().min(1, "Informe a data de início."),
		startTime: timeSchema,
		endDate: z.string().min(1, "Informe a data de término."),
		endTime: timeSchema,
	})
	.refine(
		(data) => {
			const start = new Date(`${data.startDate}T${data.startTime}`);
			const end = new Date(`${data.endDate}T${data.endTime}`);
			return end > start;
		},
		{
			message: "O horário de término deve ser posterior ao de início.",
			path: ["endTime"],
		},
	);

type FormValues = z.infer<typeof formSchema>;

export function CreateAppointmentDialog() {
	const [open, setOpen] = useState(false);
	const [patientPopoverOpen, setPatientPopoverOpen] = useState(false);
	const queryClient = useQueryClient();

	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			patientId: "",
			startDate: "",
			startTime: "",
			endDate: "",
			endTime: "",
		},
	});

	const patientsQuery = useQuery<PatientsPageResponse>({
		queryKey: ["patients", "all"],
		queryFn: async () => {
			const response = await api.get("patients?page=0&size=100");
			return response.json();
		},
		enabled: open,
	});

	// When the user picks a start date, auto-fill end date to the same value
	const watchStartDate = form.watch("startDate");

	useEffect(() => {
		const currentEndDate = form.getValues("endDate");
		if (watchStartDate && !currentEndDate) {
			form.setValue("endDate", watchStartDate);
		}
	}, [watchStartDate, form]);

	const mutation = useMutation({
		mutationFn: async (values: FormValues) => {
			const payload = {
				patientId: Number(values.patientId),
				startTime: new Date(
					`${values.startDate}T${values.startTime}`,
				).toISOString(),
				endTime: new Date(`${values.endDate}T${values.endTime}`).toISOString(),
			};
			const response = await api.post("appointments/create", { json: payload });
			return response.json();
		},
		onSuccess: (newAppointment) => {
			// biome-ignore lint/suspicious/noExplicitAny: <It's vibe coded, bro>
			queryClient.setQueryData(["appointments"], (old: any) => {
				if (!old) return old;
				return {
					...old,
					content: [newAppointment, ...(old.content || [])],
				};
			});
			setOpen(false);
			form.reset();
		},
	});

	const onSubmit = (values: FormValues) => {
		mutation.mutate(values);
	};

	return (
		<Dialog open={open} onOpenChange={(o) => setOpen(o)}>
			<DialogTrigger asChild>
				<button
					type="button"
					className="bg-neutral-900 text-white px-4 py-2 rounded-md hover:bg-neutral-800 transition-colors"
				>
					Novo Agendamento
				</button>
			</DialogTrigger>

			<DialogContent className="sm:max-w-120">
				<DialogHeader>
					<DialogTitle>Novo Agendamento</DialogTitle>
				</DialogHeader>

				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="space-y-4 pt-4"
					>
						<FormField
							control={form.control}
							name="patientId"
							render={({ field }) => {
								const patients = patientsQuery.data?.content ?? [];
								const selectedPatient = patients.find(
									(p) => String(p.id) === field.value,
								);

								return (
									<FormItem className="flex flex-col">
										<FormLabel>Paciente</FormLabel>
										<Popover
											open={patientPopoverOpen}
											onOpenChange={setPatientPopoverOpen}
											modal={false}
										>
											<PopoverTrigger asChild>
												<Button
													type="button"
													variant="outline"
													role="combobox"
													className={cn(
														"w-full justify-between",
														!field.value && "text-muted-foreground",
													)}
													disabled={patientsQuery.isLoading}
												>
													{selectedPatient
														? selectedPatient.fullName
														: patientsQuery.isLoading
															? "Carregando pacientes..."
															: "Selecione um paciente"}
													<ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
												</Button>
											</PopoverTrigger>
											<PopoverContent
												className="p-0"
												style={{ width: "var(--radix-popover-trigger-width)" }}
											>
												<Command>
													<CommandInput placeholder="Buscar paciente..." />
													<CommandList>
														<CommandEmpty>
															Nenhum paciente encontrado.
														</CommandEmpty>
														<CommandGroup>
															{patients.map((patient) => (
																<CommandItem
																	key={patient.id}
																	onSelect={() => {
																		field.onChange(String(patient.id));
																		setPatientPopoverOpen(false);
																	}}
																>
																	{patient.fullName}
																</CommandItem>
															))}
														</CommandGroup>
													</CommandList>
												</Command>
											</PopoverContent>
										</Popover>
										<FormMessage />
									</FormItem>
								);
							}}
						/>

						<div className="grid grid-cols-2 gap-4">
							<FormField
								control={form.control}
								name="startDate"
								render={({ field }) => (
									<FormItem className="flex flex-col">
										<FormLabel>Data de Início</FormLabel>
										<Popover modal={false}>
											<PopoverTrigger asChild>
												<Button
													type="button"
													variant="outline"
													className={cn(
														"w-full justify-start text-left font-normal",
														!field.value && "text-muted-foreground",
													)}
												>
													<CalendarIcon className="mr-2 h-4 w-4" />
													{field.value ? (
														format(
															parse(field.value, "yyyy-MM-dd", new Date()),
															"dd/MM/yyyy",
														)
													) : (
														<span>Selecione a data</span>
													)}
												</Button>
											</PopoverTrigger>
											<PopoverContent className="w-auto p-0" align="start">
												<Calendar
													mode="single"
													selected={
														field.value
															? parse(field.value, "yyyy-MM-dd", new Date())
															: undefined
													}
													onSelect={(date) => {
														field.onChange(
															date ? format(date, "yyyy-MM-dd") : "",
														);
													}}
													initialFocus
												/>
											</PopoverContent>
										</Popover>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="startTime"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Horário de Início</FormLabel>
										<FormControl>
											<Input type="time" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<FormField
								control={form.control}
								name="endDate"
								render={({ field }) => (
									<FormItem className="flex flex-col">
										<FormLabel>Data de Término</FormLabel>
										<Popover modal={false}>
											<PopoverTrigger asChild>
												<Button
													type="button"
													variant="outline"
													className={cn(
														"w-full justify-start text-left font-normal",
														!field.value && "text-muted-foreground",
													)}
												>
													<CalendarIcon className="mr-2 h-4 w-4" />
													{field.value ? (
														format(
															parse(field.value, "yyyy-MM-dd", new Date()),
															"dd/MM/yyyy",
														)
													) : (
														<span>Selecione a data</span>
													)}
												</Button>
											</PopoverTrigger>
											<PopoverContent className="w-auto p-0" align="start">
												<Calendar
													mode="single"
													selected={
														field.value
															? parse(field.value, "yyyy-MM-dd", new Date())
															: undefined
													}
													onSelect={(date) => {
														field.onChange(
															date ? format(date, "yyyy-MM-dd") : "",
														);
													}}
													initialFocus
												/>
											</PopoverContent>
										</Popover>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="endTime"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Horário de Término</FormLabel>
										<FormControl>
											<Input type="time" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>

						<div className="flex justify-end pt-4">
							<Button type="submit" disabled={mutation.isPending}>
								{mutation.isPending ? "Salvando..." : "Salvar"}
							</Button>
						</div>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
}
