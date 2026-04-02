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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, CreditCard, Banknote, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Payments</h1>
          <p className="text-muted-foreground mt-1">Track incoming revenue and outstanding balances.</p>
        </div>
      </div>

      <Dialog open={isAddOpen} onOpenChange={(open) => {
        setIsAddOpen(open);
        if(!open) setSelectedDue(null);
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              {selectedDue && (
                <div className="bg-muted/50 p-3 rounded-md text-sm mb-4">
                  <p className="font-medium">{selectedDue.customerName} - Order #{selectedDue.orderId}</p>
                  <p className="text-muted-foreground mt-1">Pending Balance: <span className="font-bold text-destructive">{formatCurrency(selectedDue.pendingAmount)}</span></p>
                </div>
              )}
              
              <FormField control={form.control} name="orderId" render={({ field }) => (
                <FormItem className={selectedDue ? "hidden" : "block"}>
                  <FormLabel>Order ID</FormLabel>
                  <FormControl><Input type="number" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="amount" render={({ field }) => (
                  <FormItem><FormLabel>Amount Received ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="paymentDate" render={({ field }) => (
                  <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              
              <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                <FormItem><FormLabel>Payment Method</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger></FormControl>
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
                <FormItem><FormLabel>Notes (Optional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              
              <Button type="submit" className="w-full" disabled={createMutation.isPending}>Record Payment</Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="due">
        <TabsList className="grid w-full sm:w-[400px] grid-cols-2 h-12">
          <TabsTrigger value="due" className="font-medium gap-2">
            <AlertCircle className="h-4 w-4" /> Pending
            {duePayments && duePayments.length > 0 && (
              <Badge variant="destructive" className="ml-1 px-1.5 py-0 text-[10px] rounded-full">{duePayments.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="history" className="font-medium gap-2">
            <Banknote className="h-4 w-4" /> Payment History
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="due" className="mt-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg font-serif">Outstanding Balances</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order Info</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Paid</TableHead>
                    <TableHead className="text-right font-bold text-destructive">Pending</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingDue ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                  ) : duePayments?.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">All orders are fully paid! Great job.</TableCell></TableRow>
                  ) : (
                    duePayments?.map((due) => (
                      <TableRow key={due.orderId}>
                        <TableCell>
                          <p className="font-medium">#{due.orderId}</p>
                          <p className="text-xs text-muted-foreground">{formatDate(due.orderDate)}</p>
                        </TableCell>
                        <TableCell className="font-medium">{due.customerName}</TableCell>
                        <TableCell className="text-right">{formatCurrency(due.totalAmount)}</TableCell>
                        <TableCell className="text-right text-muted-foreground">{formatCurrency(due.paidAmount)}</TableCell>
                        <TableCell className="text-right font-bold text-destructive">{formatCurrency(due.pendingAmount)}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" onClick={() => openPaymentDialog(due)}>Collect</Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="history" className="mt-6">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingPayments ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8">Loading...</TableCell></TableRow>
                  ) : payments?.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-12 text-muted-foreground">No payments recorded yet.</TableCell></TableRow>
                  ) : (
                    payments?.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="text-muted-foreground">{formatDate(payment.paymentDate)}</TableCell>
                        <TableCell>#{payment.orderId}</TableCell>
                        <TableCell className="font-medium">{payment.customerName || 'Unknown'}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="uppercase text-[10px] tracking-wider">{payment.paymentMethod.replace('_', ' ')}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium text-green-700 dark:text-green-500">+{formatCurrency(payment.amount)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
