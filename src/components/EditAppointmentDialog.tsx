import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parse } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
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

interface Appointment {
	id: number;
	startTime: string;
	endTime: string;
	status: "CONFIRMED" | "NOT_CONFIRMED";
	patient: { id: number; fullName: string };
}

interface Props {
	appointment: Appointment;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

const timeSchema = z
	.string()
	.min(1, "Informe o horário.")
	.regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use o formato 24h (HH:MM).");

const formSchema = z
	.object({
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

export function EditAppointmentDialog({ appointment, open, onOpenChange }: Props) {
	const queryClient = useQueryClient();

	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues: {
			startDate: "",
			startTime: "",
			endDate: "",
			endTime: "",
		},
	});

	useEffect(() => {
		if (open) {
			const start = new Date(appointment.startTime);
			const end = new Date(appointment.endTime);
			form.reset({
				startDate: format(start, "yyyy-MM-dd"),
				startTime: format(start, "HH:mm"),
				endDate: format(end, "yyyy-MM-dd"),
				endTime: format(end, "HH:mm"),
			});
		}
	}, [open, appointment, form]);

	const mutation = useMutation({
		mutationFn: async (values: FormValues) => {
			const payload = {
				startTime: new Date(`${values.startDate}T${values.startTime}`).toISOString(),
				endTime: new Date(`${values.endDate}T${values.endTime}`).toISOString(),
			};
			const response = await api.put(`appointments/${appointment.id}`, { json: payload });
			return response.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["appointments"] });
			onOpenChange(false);
		},
	});

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-120">
				<DialogHeader>
					<DialogTitle>Editar Agendamento</DialogTitle>
				</DialogHeader>

				<Form {...form}>
					<form
						onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
						className="space-y-4 pt-4"
					>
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
													{field.value
														? format(parse(field.value, "yyyy-MM-dd", new Date()), "dd/MM/yyyy")
														: <span>Selecione a data</span>}
												</Button>
											</PopoverTrigger>
											<PopoverContent className="w-auto p-0" align="start">
												<Calendar
													mode="single"
													selected={field.value ? parse(field.value, "yyyy-MM-dd", new Date()) : undefined}
													onSelect={(date) => field.onChange(date ? format(date, "yyyy-MM-dd") : "")}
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
													{field.value
														? format(parse(field.value, "yyyy-MM-dd", new Date()), "dd/MM/yyyy")
														: <span>Selecione a data</span>}
												</Button>
											</PopoverTrigger>
											<PopoverContent className="w-auto p-0" align="start">
												<Calendar
													mode="single"
													selected={field.value ? parse(field.value, "yyyy-MM-dd", new Date()) : undefined}
													onSelect={(date) => field.onChange(date ? format(date, "yyyy-MM-dd") : "")}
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
