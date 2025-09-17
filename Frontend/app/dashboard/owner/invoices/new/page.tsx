"use client";

import { useState ,useEffect} from "react";
import {
	FileText,
	ArrowLeft,
	Save,
	User,
	Building,
	DollarSign,
	Calendar,
	Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api"; 

interface Lease {
  id: number
  tenant: {
	 id: string; avatar?: string; firstname?: string; lastname?: string; phone:string;email:string;
}
  property: { id: number; name: string; totalUnits: number; monthlyRent: number }
  unit: { id: number; unitNumber: number; monthlyRent: number; name: string } | null
 payment: { status: string; } | null;
  startDate: string
  endDate: string
  rentAmount: number
}




export default function NewInvoicePage() {
  const [leases, setLeases] = useState<Lease[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<Date>()
  const [formData, setFormData] = useState({
    tenantId: "",
    propertyId: "",
    unitId: "",
    invoiceType: "rental",
	status:"pending",
    amount: "",
    description: "",
    vatIncluded: true,
    notes: "",
    sendImmediately: false,
  })

  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    const fetchLeases = async () => {
      try {
        const res = await api.get<Lease[]>("/owner/leases")
        setLeases(res.data)
      } catch (err: any) {
        console.error(err)
        setError(err.response?.data?.message || "Failed to load tenants")
      }
    }
    fetchLeases()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    const selectedTenant = leases.find(
      (l) => l.tenant.id.toString() === formData.tenantId.toString()
    );

    if (
      !formData.tenantId ||
      !formData.amount ||
      !formData.description ||
      !selectedTenant?.endDate
    ) {
      setError("Please fill in all required fields");
      setIsLoading(false);
      return;
    }


    try {
      await api.post("/invoices", {
        tenantId: Number(formData.tenantId),
        propertyId: Number(selectedTenant.property.id),
        unitId: Number(selectedTenant.unit?.id),
		status: selectedTenant.payment?.status || "paid",
        invoiceType: formData.invoiceType,
        amount: Number(formData.amount),
        description: formData.description,
        notes: formData.notes,
        vatIncluded: formData.vatIncluded,
        sendImmediately: formData.sendImmediately,
        dueDate: selectedTenant.endDate,
      });

      toast({
        title: "Invoice Created Successfully!",
        description: `Invoice has been generated${
          formData.sendImmediately ? " and sent to tenant" : ""
        }.`,
      });

      router.push("/dashboard/owner/invoices");
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to create invoice");
    } finally {
      setIsLoading(false);
    }
  };

  const selectedTenant = leases.find((l) => l.tenant.id === formData.tenantId)
  const vatAmount = formData.vatIncluded
    ? Math.round(parseFloat(formData.amount || "0") * 0.15)
    : 0
  const totalAmount = parseFloat(formData.amount || "0") + vatAmount

  return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex items-center space-x-4 mb-6">
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50"
						>
							<Link href="/dashboard/owner/invoices">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Invoices
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
							Create New Invoice
						</h1>
						<p className="text-lg text-gray-600">
							Generate a new invoice for your tenant
						</p>
						<p className="text-sm text-gray-500">
							Create professional invoices with your business details
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-8">
							{/* Invoice Details */}
							<div
								className="animate-in fade-in slide-in-from-left-4 duration-700 delay-300"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Invoice Details
										</CardTitle>
										<CardDescription>
											Basic invoice information and recipient
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-6">
										{error && (
											<Alert variant="destructive">
												<AlertDescription>{error}</AlertDescription>
											</Alert>
										)}

										<div className="space-y-2">
											<Label
												htmlFor="tenantId"
												className="text-sm font-semibold text-gray-700"
											>
												Select Tenant *
											</Label>
											<Select
												value={formData.tenantId}
												onValueChange={(value) =>
													setFormData({ ...formData, tenantId: value })
												}
											>
												<SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500">
													<SelectValue placeholder="Choose tenant" />
												</SelectTrigger>
												<SelectContent>
  {leases.map((lease) => (
    <SelectItem key={lease.id} value={lease.tenant.id}>
      <div className="flex flex-col">
        <span className="font-medium">
          {lease.tenant.firstname} {lease.tenant.lastname}
        </span>
        <span className="text-xs text-gray-500">
          {lease.property.name} - Unit {lease.unit?.unitNumber ?? "N/A"}
        </span>
      </div>
    </SelectItem>
  ))}
</SelectContent>

											</Select>
										</div>

										{selectedTenant && (
											<div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
												<h4 className="font-semibold text-blue-800 mb-2">
													Tenant Information
												</h4>
												<div className="grid grid-cols-2 gap-4 text-sm">
													<div>
														<p className="text-blue-700">Name:</p>
														<p className="text-blue-600 font-medium">
															{selectedTenant.tenant.firstname}
														</p>
													</div>
													<div>
														<p className="text-blue-700">Property:</p>
														<p className="text-blue-600 font-medium">
  {leases.map((lease) => (
    <span key={lease.id}>
      {lease.property.name} - Unit {lease.unit?.unitNumber ?? "N/A"}
    </span>
  ))}
</p>

													</div>
													<div>
														<p className="text-blue-700">Phone:</p>
														<p className="text-blue-600 font-medium">
															{selectedTenant.tenant.phone}
														</p>
													</div>
													<div>
														<p className="text-blue-700">Email:</p>
														<p className="text-blue-600 font-medium">
															{selectedTenant.tenant.email}
														</p>
													</div>
												</div>
											</div>
										)}

										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label
													htmlFor="invoiceType"
													className="text-sm font-semibold text-gray-700"
												>
													Invoice Type *
												</Label>
												<Select
													value={formData.invoiceType}
													onValueChange={(value) =>
														setFormData({ ...formData, invoiceType: value })
													}
												>
													<SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500">
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="rental">Monthly Rent</SelectItem>
														<SelectItem value="sale">Property Sale</SelectItem>
														<SelectItem value="deposit">
															Security Deposit
														</SelectItem>
														<SelectItem value="utilities">Utilities</SelectItem>
														<SelectItem value="maintenance">
															Maintenance Fee
														</SelectItem>
														<SelectItem value="other">Other</SelectItem>
													</SelectContent>
												</Select>
											</div>

											<div className="space-y-2">
												<Label
													htmlFor="amount"
													className="text-sm font-semibold text-gray-700"
												>
													Amount (ETB) *
												</Label>
												<div className="relative">
													<DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
													<Input
														id="amount"
														type="number"
														placeholder="25000"
														className="pl-10 h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
														value={formData.amount}
														onChange={(e) =>
															setFormData({
																...formData,
																amount: e.target.value,
															})
														}
														required
													/>
												</div>
											</div>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="description"
												className="text-sm font-semibold text-gray-700"
											>
												Description *
											</Label>
											<Input
												id="description"
												placeholder="e.g., Monthly rent for January 2025"
												className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
												value={formData.description}
												onChange={(e) =>
													setFormData({
														...formData,
														description: e.target.value,
													})
												}
												required
											/>
										</div>

										<div className="space-y-2">
											<Label className="text-sm font-semibold text-gray-700">
												Due Date *
											</Label>
											<Popover>
												<PopoverTrigger asChild>
													<Button
														variant="outline"
														className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500 justify-start text-left font-normal"
													>
														<Calendar className="mr-2 h-4 w-4" />
														{dueDate
															? format(dueDate, "PPP")
															: "Select due date"}
													</Button>
												</PopoverTrigger>
												<PopoverContent className="w-auto p-0">
													<CalendarComponent
														mode="single"
														selected={dueDate}
														onSelect={setDueDate}
														initialFocus
													/>
												</PopoverContent>
											</Popover>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="notes"
												className="text-sm font-semibold text-gray-700"
											>
												Additional Notes
											</Label>
											<Textarea
												id="notes"
												placeholder="Any additional information for the invoice..."
												className="min-h-20 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
												value={formData.notes}
												onChange={(e) =>
													setFormData({ ...formData, notes: e.target.value })
												}
											/>
										</div>
									</CardContent>
								</Card>
							</div>
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-8">
							{/* Invoice Summary */}
							<div
								className="animate-in fade-in slide-in-from-right-4 duration-700 delay-600"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm sticky top-8">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Invoice Summary
										</CardTitle>
										<CardDescription>
											Review invoice details before creation
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-4">
										{selectedTenant && (
											<div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
												<h4 className="font-semibold text-blue-800 mb-2">
													Recipient
												</h4>
												<p className="text-blue-700 font-medium">
													{selectedTenant.tenant.firstname}
												</p>
												<p className="text-blue-600 text-sm">
													  {leases.map((lease) => (
    <span key={lease.id}>
      {lease.property.name} - Unit {lease.unit?.unitNumber ?? "N/A"}
    </span>
  ))}
												</p>
											</div>
										)}

										{formData.amount && (
											<div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
												<h4 className="font-semibold text-emerald-800 mb-3">
													Amount Breakdown
												</h4>
												<div className="space-y-2 text-sm">
													<div className="flex justify-between">
														<span className="text-emerald-700">
															Base Amount:
														</span>
														<span className="text-emerald-600 font-medium">
															{parseFloat(formData.amount).toLocaleString()} ETB
														</span>
													</div>
													{formData.vatIncluded && (
														<div className="flex justify-between">
															<span className="text-emerald-700">
																VAT (15%):
															</span>
															<span className="text-emerald-600 font-medium">
																{vatAmount.toLocaleString()} ETB
															</span>
														</div>
													)}
													<div className="border-t border-emerald-200 pt-2">
														<div className="flex justify-between">
															<span className="text-emerald-700 font-semibold">
																Total:
															</span>
															<span className="text-emerald-600 font-bold text-lg">
																{totalAmount.toLocaleString()} ETB
															</span>
														</div>
													</div>
												</div>
											</div>
										)}

										{dueDate && (
											<div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
												<h4 className="font-semibold text-purple-800 mb-2">
													Due Date
												</h4>
												<p className="text-purple-700 font-medium">
													{format(dueDate, "PPP")}
												</p>
												<p className="text-purple-600 text-sm">
													{Math.ceil(
														(dueDate.getTime() - new Date().getTime()) /
															(1000 * 60 * 60 * 24)
													)}{" "}
													days from now
												</p>
											</div>
										)}

										<div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
											<h4 className="font-semibold text-yellow-800 mb-2">
												Next Steps
											</h4>
											<div className="text-yellow-700 text-sm space-y-1">
												<p>
													• Invoice will be generated with your business details
												</p>
												<p>• Tenant will receive SMS/email notification</p>
												<p>• Invoice accessible in tenant's dashboard</p>
												<p>• Payment tracking automatically enabled</p>
											</div>
										</div>
									</CardContent>
								</Card>
							</div>
						</div>
					</div>

					{/* Submit Button */}
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<div className="flex justify-end space-x-4 mt-8">
							<Button
								type="button"
								variant="outline"
								asChild
								className="border-gray-300 hover:bg-gray-50"
							>
								<Link href="/dashboard/owner/invoices">Cancel</Link>
							</Button>
							<Button
								type="submit"
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
								disabled={isLoading}
							>
								{isLoading ? (
									<div className="flex items-center space-x-3">
										<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
										<span>Creating Invoice...</span>
									</div>
								) : (
									<div className="flex items-center space-x-3">
										<Save className="h-5 w-5" />
										<span>
											{formData.sendImmediately
												? "Create & Send"
												: "Create Invoice"}
										</span>
									</div>
								)}
							</Button>
						</div>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
