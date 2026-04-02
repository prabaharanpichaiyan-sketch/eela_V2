import { useState } from "react";
import { 
  useListPayments,
  useGetDuePayments,
  useCreatePayment,
  getListPaymentsQueryKey,
  getGetDuePaymentsQueryKey,
  getGetDashboardSummaryQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Banknote, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DatePicker } from "@/components/ui/date-picker";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const paymentSchema = z.object({
  orderId: z.coerce.number().min(1, "Order ID is required"),
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  paymentDate: z.string().min(1, "Date is required"),
  paymentMethod: z.enum(["cash", "upi", "bank_transfer", "other"]),
  notes: z.string().optional(),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

export default function Payments() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: payments, isLoading: loadingPayments } = useListPayments();
  const { data: duePayments, isLoading: loadingDue } = useGetDuePayments();
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedDue, setSelectedDue] = useState<any>(null);

  const createMutation = useCreatePayment();

  const invalidateQueries = () => {
    queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDuePaymentsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      orderId: 0,
      amount: 0,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: "cash",
      notes: "",
    }
  });

  const onSubmit = (data: PaymentFormValues) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "Payment recorded successfully" });
        setIsAddOpen(false);
        setSelectedDue(null);
        invalidateQueries();
        form.reset();
      }
    });
  };

  const openPaymentDialog = (dueItem: any) => {
    setSelectedDue(dueItem);
    form.reset({
      orderId: dueItem.orderId,
      amount: dueItem.pendingAmount,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: "cash",
      notes: `Payment for Order #${dueItem.orderId}`,
    });
    setIsAddOpen(true);
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">Payments</h1>
        <p className="text-muted-foreground text-sm mt-0.5 hidden sm:block">Track incoming revenue and outstanding balances.</p>
      </div>

      <Dialog open={isAddOpen} onOpenChange={(open) => {
        setIsAddOpen(open);
        if(!open) setSelectedDue(null);
      }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-lg">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {selectedDue && (
                <div className="bg-rose-50 p-3.5 rounded-lg text-sm">
                  <p className="font-semibold text-foreground">{selectedDue.customerName} - Order #{selectedDue.orderId}</p>
                  <p className="text-muted-foreground mt-1">Pending: <span className="font-bold text-red-500">{formatCurrency(selectedDue.pendingAmount)}</span></p>
                </div>
              )}
              
              <FormField control={form.control} name="orderId" render={({ field }) => (
                <FormItem className={selectedDue ? "hidden" : "block"}>
                  <FormLabel>Order ID</FormLabel>
                  <FormControl><Input type="number" min="0" {...field} className="rounded-lg" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="amount" render={({ field }) => (
                  <FormItem><FormLabel>Amount ($)</FormLabel><FormControl><Input type="number" step="0.01" min="0" {...field} className="rounded-lg" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="paymentDate" render={({ field }) => (
                  <FormItem><FormLabel>Date</FormLabel><FormControl><DatePicker value={field.value} onChange={field.onChange} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              
              <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                <FormItem><FormLabel>Payment Method</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger className="rounded-lg"><SelectValue placeholder="Select method" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="upi">UPI / Digital App</SelectItem>
                      <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              
              <FormField control={form.control} name="notes" render={({ field }) => (
                <FormItem><FormLabel>Notes (Optional)</FormLabel><FormControl><Input {...field} className="rounded-lg" /></FormControl><FormMessage /></FormItem>
              )} />
              
              <Button type="submit" className="w-full h-11 rounded-lg" disabled={createMutation.isPending}>Record Payment</Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="due">
        <TabsList className="grid w-full grid-cols-2 h-11 rounded-lg bg-card shadow-sm p-1">
          <TabsTrigger value="due" className="font-medium gap-1.5 text-sm rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-sm">
            <AlertCircle className="h-3.5 w-3.5" /> Pending
            {duePayments && duePayments.length > 0 && (
              <span className="ml-1 px-1.5 py-0 text-[10px] rounded-full bg-red-500 text-white font-bold">{duePayments.length}</span>
            )}
          </TabsTrigger>
          <TabsTrigger value="history" className="font-medium gap-1.5 text-sm rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white data-[state=active]:shadow-sm">
            <Banknote className="h-3.5 w-3.5" /> History
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="due" className="mt-4">
          {loadingDue ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => <div key={i} className="animate-pulse bg-card rounded-lg h-24 shadow-sm" />)}
            </div>
          ) : duePayments?.length === 0 ? (
            <div className="bg-card rounded-lg shadow-sm py-12 text-center text-muted-foreground">
              <p>All orders are fully paid! Great job.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {duePayments?.map((due) => (
                <div key={due.orderId} className="bg-card rounded-lg shadow-sm p-3.5 md:p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm md:text-[15px]">{due.customerName}</h3>
                      <p className="text-xs text-muted-foreground">Order #{due.orderId} · {formatDate(due.orderDate)}</p>
                    </div>
                    <Button size="sm" className="h-8 text-xs flex-shrink-0 rounded-lg shadow-sm shadow-primary/20" onClick={() => openPaymentDialog(due)}>Collect</Button>
                  </div>
                  <div className="flex gap-4 text-xs md:text-sm">
                    <span className="text-muted-foreground">Total: {formatCurrency(due.totalAmount)}</span>
                    <span className="text-muted-foreground">Paid: {formatCurrency(due.paidAmount)}</span>
                    <span className="font-bold text-red-500">Due: {formatCurrency(due.pendingAmount)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="history" className="mt-4">
          {loadingPayments ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse bg-card rounded-lg h-20 shadow-sm" />)}
            </div>
          ) : payments?.length === 0 ? (
            <div className="bg-card rounded-lg shadow-sm py-12 text-center text-muted-foreground">
              <p>No payments recorded yet.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {payments?.map((payment) => (
                <div key={payment.id} className="bg-card rounded-lg shadow-sm p-3.5 md:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm">{payment.customerName || 'Unknown'}</h3>
                      <p className="text-xs text-muted-foreground">Order #{payment.orderId} · {formatDate(payment.paymentDate)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-sm text-emerald-600">+{formatCurrency(payment.amount)}</p>
                      <Badge className="uppercase text-[10px] tracking-wider mt-0.5 rounded-full border-0 bg-rose-50 text-rose-600 font-semibold">{payment.paymentMethod.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
