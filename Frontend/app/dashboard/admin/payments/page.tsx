"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
	CreditCard,
	Search,
	Filter,
	Download,
	Eye,
	CheckCircle,
	XCircle,
	Clock,
	AlertCircle,
	DollarSign,
	Calendar,
} from "lucide-react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";
import { useRouter } from 'next/navigation';
import { toast } from "sonner";

interface Payment {
  id: string;
  tenant: { id: number; name?: string; profileImage?:string} | string;
  tenantId: number;
  property: string;
  propertyId: number;
  unit: string;
  leaseId: number; 
  lease:Lease;
  unitId: number;
  amount: number;
  endDate: string;
  paidDate: string | null;
  status: 'paid' | 'pending' | 'overdue' | 'partial' | string;
  paymentMethod: string | null;
}


interface Lease {
  id: number;
  tenant: { id: string; profileImage?: string; firstname?: string; lastname?: string };
  property: { id: number; name: string };
  unit: { id: number; name: string };
  propertyId: number;
  unitId: number;
  startDate: string;
  endDate: string;
  rentAmount: number;
  monthlyRent?: number;
}

export default function OwnerPaymentsPage() {
	const { ownerId } = useParams();
	const [payments, setPayments] = useState<Payment[]>([]);
	 const [leases, setLeases] = useState<Lease[]>([])
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [dateRange, setDateRange] = useState<any>(null);
	 const router = useRouter(); 
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null); 
  const [openRejectDialogId, setOpenRejectDialogId] = useState<string | null>(null);
const [rejectionReason, setRejectionReason] = useState<string>("");



	
  useEffect(() => {
    const fetchPayments = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('accessToken');
        if (!token) throw new Error('No access token found');

        const response = await api.get<Payment[]>('/admin/payments', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setPayments(response.data || []);
        setError(null);
      } catch (err: any) {
        setError('Failed to fetch payments.');
        console.error(err);
        setPayments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, []);

useEffect(() => {
  const fetchLeases = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    try {
      const res = await api.get<Lease[]>('/admin/leases', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLeases(res.data);
    } catch (err) {
      console.error('Failed to fetch leases', err);
    }
  };

  fetchLeases();
}, []);


const handleStatusUpdate = async (
  paymentId: string,
  newStatus: "paid" | "rejected",
  reason?: string
) => {
  setPayments((prev) =>
	prev.map((payment) =>
	  payment.id === paymentId ? { ...payment, status: newStatus } : payment
	)
  );

  try {
	const response = await api.patch(`/payments/${paymentId}/verify`, {
	  status: newStatus,
	  rejectionReason: reason,
	});

	if (response.status !== 200) {
	  throw new Error("Failed to update payment status");
	}

	const updatedPayment = response.data as Payment;

	setPayments((prev) =>
	  prev.map((payment) =>
		payment.id === paymentId ? updatedPayment : payment
	  )
	);

	toast.success(`Payment ${newStatus} successfully`);
  } catch (err: any) {
	console.error("Status update failed", err);
	toast.error(err?.message || "Could not update payment status");

	setPayments((prev) =>
	  prev.map((payment) =>
		payment.id === paymentId ? { ...payment, status: "unpaid" } : payment
	  )
	);
  }
};

function getTenantInfo(payment: Payment) {
  if (typeof payment.tenant === 'string' && payment.tenant.trim() !== '') {
    return { name: payment.tenant, id: null };
  }

  if (
    payment.tenant &&
    typeof payment.tenant === 'object' &&
    'name' in payment.tenant &&
    payment.tenant.name &&
    payment.tenant.name.trim() !== ''
  ) {
    return { name: payment.tenant.name, id: payment.tenant.id ?? null };
  }

  if (payment.lease?.tenant) {
    const first = payment.lease.tenant.firstname ?? '';
    const last = payment.lease.tenant.lastname ?? '';
    const fullName = `${first} ${last}`.trim();
    if (fullName !== '') {
      return { name: fullName, id: payment.lease.tenant.id ?? null };
    }
  }
  return { name: 'Unknown Tenant', id: null };
}


const filteredPayments = payments.filter((payment) => {
  const propertyName = payment.lease?.property?.name ?? '';
 const tenantName = payment.lease?.tenant?.firstname ?? '';
  const lowerSearchTerm = searchTerm.toLowerCase();
  const lowerTenantName = tenantName.toLowerCase();
  const lowerPropertyName = propertyName.toLowerCase();
  const lowerPaymentId = (payment.id ?? '').toLowerCase();

  const matchesSearch =
    lowerTenantName.includes(lowerSearchTerm) ||
    lowerPropertyName.includes(lowerSearchTerm) ||
    lowerPaymentId.includes(lowerSearchTerm);

  const matchesStatus = filterStatus === 'all' || payment.status === filterStatus;

  return matchesSearch && matchesStatus;
});




	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			case "partial":
				return "bg-orange-100 text-orange-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "paid":
				return CheckCircle;
			case "pending":
				return Clock;
			case "overdue":
				return AlertCircle;
			default:
				return Clock;
		}
	};

	const getMethodLabel = (method: string | null) => {
		if (!method) return "N/A";
		switch (method) {
			case "bank_transfer":
				return "Bank Transfer";
			case "cash":
				return "Cash";
			case "mobile_money":
				return "Mobile Money";
			default:
				return method;
		}
	};

const totalAmount = filteredPayments.reduce(
  (sum, payment) => sum + Number(payment.amount || 0),
  0
);

const paidCount = filteredPayments.filter((p) => p.status === "paid").length;

	const pendingAmount = filteredPayments
  .filter((p) => p.status === "pending")
  .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

	const overdueAmount = filteredPayments
		.filter((p) => p.status === "overdue")
		.reduce((sum, payment) => sum + (payment.amount || 0), 0);

	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Payment Records
							</h1>
							<p className="text-lg text-gray-600">
								Track and monitor all rental payments from your tenants
							</p>
							<p className="text-sm text-gray-500">
								View payment history, pending amounts, and generate reports
							</p>
						</div>
						<div className="flex space-x-3">
							<Button
								variant="outline"
								className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
							>
								<Download className="h-4 w-4 mr-2" />
								Export Report
							</Button>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Amount
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{(totalAmount / 1000).toFixed(0)}K
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<DollarSign className="h-8 w-8 text-blue-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600"> Total Paid Tenant</p>
										<p className="text-3xl font-bold text-gray-900">
											{paidCount}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<CheckCircle className="h-8 w-8 text-emerald-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-yellow-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Pending
										</p>
										<p className="text-3xl font-bold text-gray-900">
										{(pendingAmount / 1000).toFixed(0)}K
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-yellow-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Clock className="h-8 w-8 text-yellow-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-red-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Overdue
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{(overdueAmount / 1000).toFixed(0)}ETB
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-red-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<AlertCircle className="h-8 w-8 text-red-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Search and Filter */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900"
					style={{ animationFillMode: "forwards" }}
				>
					<div className="flex flex-col sm:flex-row gap-4">
						<div className="relative flex-1">
							<Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
							<Input
								placeholder="Search by tenant, property, or payment ID..."
								className="pl-10"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
						<div className="flex space-x-2">
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant="outline"
										className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
									>
										<Filter className="h-4 w-4 mr-2" />
										Status: {filterStatus === "all" ? "All" : filterStatus}
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuItem onClick={() => setFilterStatus("all")}>
										All Status
									</DropdownMenuItem>
									<DropdownMenuItem onClick={() => setFilterStatus("paid")}>
										Paid
									</DropdownMenuItem>
									<DropdownMenuItem onClick={() => setFilterStatus("pending")}>
										Pending
									</DropdownMenuItem>
									<DropdownMenuItem onClick={() => setFilterStatus("overdue")}>
										Overdue
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
							<DatePickerWithRange
								date={dateRange}
								setDate={setDateRange}
								placeholder="Select date range"
							/>
						</div>
					</div>
				</div>

				{/* Payments Table */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1100"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="text-xl">Payment Records</CardTitle>
							<CardDescription>
								Complete list of all rental payments from your properties
							</CardDescription>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Payment ID</TableHead>
										<TableHead>Tenant</TableHead>
										<TableHead>Property & Unit</TableHead>
										<TableHead>Amount</TableHead>
										<TableHead>Paid Date</TableHead>
										<TableHead>Method</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredPayments.map((payment) => {
										const StatusIcon = getStatusIcon(payment.status);
										return (
											
											<TableRow key={payment.id} className="hover:bg-gray-50">
  {/* Payment ID */}
  <TableCell>
    <span className="font-mono text-sm font-small">
      {payment.id}
    </span>
  </TableCell>

  {/* Tenant Avatar + ID */}
  <TableCell>
    <div className="flex items-center space-x-3">
      <Avatar className="h-8 w-8 border border-blue-500">
        <AvatarImage
          src={
            payment.lease?.tenant?.profileImage
              ? payment.lease.tenant.profileImage
              : "/images/default-avatar.png"
          }
          alt={
            payment.lease?.tenant
              ? `${payment.lease.tenant.firstname ?? ""} ${payment.lease.tenant.lastname ?? ""}`.trim()
              : "Tenant Avatar"
          }
        />
        <AvatarFallback className="bg-blue-100 text-blue-800 font-semibold">
          {(
            (payment.lease?.tenant?.firstname?.[0] ?? "") +
            (payment.lease?.tenant?.lastname?.[0] ?? "")
          ).toUpperCase()}
        </AvatarFallback>
      </Avatar>

      <div>
        <span className="text-sm text-gray-500">
          Tenant ID:{" "}
          {payment.lease?.tenant?.id ??
            (typeof payment.tenant === "object"
              ? payment.tenant.id
              : "N/A")}
        </span>
      </div>
    </div>
  </TableCell>

  {/* Property and Unit Info */}
  <TableCell>
    <div className="text-sm space-y-1">
      <p>
        <span className="font-semibold text-gray-700">Property:</span>{" "}
        <span className="text-gray-900 font-medium">
          {payment.lease?.property?.name ?? "N/A"}
        </span>{" "}
        <span className="text-sm text-gray-500">
          (ID: {payment.lease?.property?.id ?? "N/A"})
        </span>
      </p>
      <p>
        <span className="font-semibold text-gray-700">Unit:</span>{" "}
        <span className="text-sm text-gray-500">
          ID: {payment.lease?.unit?.id ?? "Standalone Home"}
        </span>
      </p>
    </div>
  </TableCell>

  {/* Amount */}
  <TableCell>
    <span className="font-semibold">
      {payment.amount.toLocaleString()} ETB
    </span>
  </TableCell>

  {/* Paid Date */}
  <TableCell>
    {payment.paidDate ? (
      <div className="flex items-center space-x-2">
        <CheckCircle className="h-4 w-4 text-emerald-500" />
        <span className="text-sm">
          {new Date(payment.paidDate).toLocaleDateString()}
        </span>
      </div>
    ) : (
      <span className="text-sm text-gray-400">Not paid</span>
    )}
  </TableCell>

  {/* Payment Method */}
  <TableCell>
    <span className="text-sm">
      {getMethodLabel(payment.paymentMethod)}
    </span>
  </TableCell>

 												<TableCell>
  <div className="flex items-center space-x-2">
    {StatusIcon && <StatusIcon className="h-5 w-5" />}
    <Badge className={getStatusColor(payment.status)}>
      {payment.status || "N/A"}
    </Badge>
  </div>
</TableCell>

<TableCell className="text-right">
  {(payment.status === 'unpaid'|| payment.status === 'pending') ? (
    <div className="flex justify-end items-center space-x-3">
      {/* Approve */}
      <Button
        size="icon"
        variant="ghost"
        onClick={() => handleStatusUpdate(payment.id, 'paid')}
        title="Approve"
      >
        <CheckCircle className="h-5 w-5 text-green-600 hover:text-green-800" />
      </Button>

      {/* Reject Dialog */}
      <Dialog
        open={openRejectDialogId === payment.id}
        onOpenChange={(open) => {
          if (!open) {
            setOpenRejectDialogId(null);
            setRejectionReason('');
          }
        }}
      >
        <DialogTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            title="Reject"
            onClick={() => setOpenRejectDialogId(payment.id)}
          >
            <XCircle className="h-5 w-5 text-red-600 hover:text-red-800" />
          </Button>
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Payment</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting this payment. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Enter rejection reason"
            rows={4}
          />

          <DialogFooter className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpenRejectDialogId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                await handleStatusUpdate(payment.id, 'rejected', rejectionReason);
                setOpenRejectDialogId(null);
                setRejectionReason('');
              }}
              disabled={!rejectionReason.trim()}
            >
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Button */}
      <Button
        variant="ghost"
        size="icon"
        title="View"
        onClick={() => router.push(`/dashboard/admin/payments/${payment.id}`)}
      >
        <Eye className="h-5 w-5" />
      </Button>
    </div>
  ) : (
    <div className="flex justify-end">
      <Button
        variant="ghost"
        size="icon"
        title="View"
        onClick={() => router.push(`/dashboard/admin/payments/${payment.id}`)}
      >
        <Eye className="h-5 w-5" />
      </Button>
    </div>
  )}
</TableCell>
</TableRow>

											
										);
									})}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</div>

				{/* Empty State */}
				{filteredPayments.length === 0 && (
					<Card className="text-center py-12">
						<CardContent>
							<CreditCard className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 mb-2">
								No payments found
							</h3>
							<p className="text-gray-600 mb-4">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "No payment records available yet."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
