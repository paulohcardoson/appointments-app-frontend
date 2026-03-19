import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parse } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { api } from '@/lib/api';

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
  .min(1, 'Informe o horário.')
  .regex(
    /^([01]\d|2[0-3]):[0-5]\d$/,
    'Use o formato 24h (HH:MM).'
  );

const formSchema = z.object({
  patientId: z.string().min(1, 'Selecione um paciente.'),
  // Datas são armazenadas como strings no formato ISO simples: yyyy-MM-dd
  startDate: z.string().min(1, 'Informe a data de início.'),
  startTime: timeSchema,
  endDate: z.string().min(1, 'Informe a data de término.'),
  endTime: timeSchema,
}).refine((data) => {
  const start = new Date(`${data.startDate}T${data.startTime}`);
  const end = new Date(`${data.endDate}T${data.endTime}`);
  return end > start;
}, {
  message: 'O horário de término deve ser posterior ao de início.',
  path: ['endTime'],
});

type FormValues = z.infer<typeof formSchema>;

export function CreateAppointmentDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      patientId: '',
      startDate: '',
      startTime: '',
      endDate: '',
      endTime: '',
    },
  });

  const patientsQuery = useQuery<PatientsPageResponse>({
    queryKey: ['patients', 'all'],
    queryFn: async () => {
      const response = await api.get('patients?page=0&size=100');
      return response.json();
    },
    enabled: open,
  });

  // When the user picks a start date, auto-fill end date to the same value
  const watchStartDate = form.watch('startDate');
  useEffect(() => {
    const currentEndDate = form.getValues('endDate');
    if (watchStartDate && !currentEndDate) {
      form.setValue('endDate', watchStartDate);
    }
  }, [watchStartDate, form]);

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const payload = {
        patientId: Number(values.patientId),
        startTime: new Date(`${values.startDate}T${values.startTime}`).toISOString(),
        endTime: new Date(`${values.endDate}T${values.endTime}`).toISOString(),
      };
      const response = await api.post('appointments/create', { json: payload });
      return response.json();
    },
    onSuccess: (newAppointment) => {
      queryClient.setQueryData(['appointments'], (old: any) => {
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
      <DialogTrigger
        render={
          <button className="bg-neutral-900 text-white px-4 py-2 rounded-md hover:bg-neutral-800 transition-colors">
            Novo Agendamento
          </button>
        }
      />
      <DialogContent className="sm:max-w-120">
        <DialogHeader>
          <DialogTitle>Novo Agendamento</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="patientId"
              render={({ field }) => {
                const patients = patientsQuery.data?.content ?? [];
                const selectedPatient = patients.find(
                  (p) => String(p.id) === field.value
                );

                return (
                  <FormItem className="flex flex-col">
                    <FormLabel>Paciente</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            role="combobox"
                            className={cn(
                              "w-full justify-between",
                              !field.value && "text-muted-foreground"
                            )}
                            disabled={patientsQuery.isLoading}
                          >
                            {selectedPatient
                              ? selectedPatient.fullName
                              : patientsQuery.isLoading
                                ? "Carregando pacientes..."
                                : "Selecione um paciente"}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0">
                        <div className="p-2 border-b">
                          <Input
                            placeholder="Buscar paciente..."
                            className="h-8 text-sm"
                            onChange={(event) => {
                              const value = event.target.value.toLowerCase();
                              const firstMatch = patients.find((patient) =>
                                patient.fullName.toLowerCase().includes(value)
                              );
                              if (firstMatch) {
                                field.onChange(String(firstMatch.id));
                              }
                            }}
                          />
                        </div>
                        <div className="max-h-56 overflow-auto py-1">
                          {patients.length === 0 && !patientsQuery.isLoading ? (
                            <div className="px-3 py-2 text-sm text-muted-foreground">
                              Nenhum paciente encontrado.
                            </div>
                          ) : (
                            patients.map((patient) => (
                              <button
                                key={patient.id}
                                type="button"
                                className={cn(
                                  "flex w-full items-center px-3 py-1.5 text-sm text-left hover:bg-neutral-100",
                                  field.value === String(patient.id) &&
                                    "bg-neutral-100 font-medium"
                                )}
                                onClick={() => {
                                  field.onChange(String(patient.id));
                                }}
                              >
                                {patient.fullName}
                              </button>
                            ))
                          )}
                        </div>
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
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {field.value
                              ? format(
                                  parse(field.value, "yyyy-MM-dd", new Date()),
                                  "dd/MM/yyyy"
                                )
                              : <span>Selecione a data</span>}
                          </Button>
                        </FormControl>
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
                            field.onChange(date ? format(date, "yyyy-MM-dd") : "");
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
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !field.value && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {field.value
                              ? format(
                                  parse(field.value, "yyyy-MM-dd", new Date()),
                                  "dd/MM/yyyy"
                                )
                              : <span>Selecione a data</span>}
                          </Button>
                        </FormControl>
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
                            field.onChange(date ? format(date, "yyyy-MM-dd") : "");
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
                {mutation.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
