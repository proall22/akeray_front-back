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
	DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface Payment {
	id: string;
	tenant: { id: number; name?: string; profileImage?: string } | string;
	tenantId: number;
	property: string;
	propertyId: number;
	unit: string;
	leaseId: number;
	lease: Lease;
	unitId: number;
	amount: number;
	endDate: string;
	paidDate: string | null;
	status: "paid" | "pending" | "overdue" | "partial" | string;
	paymentMethod: string | null;
}

interface Lease {
	id: number;
	tenant: {
		id: string;
		profileImage?: string;
		firstname?: string;
		lastname?: string;
	};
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
	const [leases, setLeases] = useState<Lease[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [dateRange, setDateRange] = useState<any>(null);
	const router = useRouter();
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [openRejectDialogId, setOpenRejectDialogId] = useState<string | null>(
		null
	);
	const [rejectionReason, setRejectionReason] = useState<string>("");

	useEffect(() => {
		const fetchPayments = async () => {
			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment[]>("/admin/payments", {
					headers: { Authorization: `Bearer ${token}` },
				});
				setPayments(response.data || []);
				setError(null);
			} catch (err: any) {
				setError("Failed to fetch payments.");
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
			const token = localStorage.getItem("accessToken");
			if (!token) return;

			try {
				const res = await api.get<Lease[]>("/admin/leases", {
					headers: { Authorization: `Bearer ${token}` },
				});
				setLeases(res.data);
			} catch (err) {
				console.error("Failed to fetch leases", err);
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
		if (typeof payment.tenant === "string" && payment.tenant.trim() !== "") {
			return { name: payment.tenant, id: null };
		}

		if (
			payment.tenant &&
			typeof payment.tenant === "object" &&
			"name" in payment.tenant &&
			payment.tenant.name &&
			payment.tenant.name.trim() !== ""
		) {
			return { name: payment.tenant.name, id: payment.tenant.id ?? null };
		}

		if (payment.lease?.tenant) {
			const first = payment.lease.tenant.firstname ?? "";
			const last = payment.lease.tenant.lastname ?? "";
			const fullName = `${first} ${last}`.trim();
			if (fullName !== "") {
				return { name: fullName, id: payment.lease.tenant.id ?? null };
			}
		}
		return { name: "Unknown Tenant", id: null };
	}

	const filteredPayments = payments.filter((payment) => {
		const propertyName = payment.lease?.property?.name ?? "";
		const tenantName = payment.lease?.tenant?.firstname ?? "";
		const lowerSearchTerm = searchTerm.toLowerCase();
		const lowerTenantName = tenantName.toLowerCase();
		const lowerPropertyName = propertyName.toLowerCase();
		const lowerPaymentId = (payment.id ?? "").toLowerCase();

		const matchesSearch =
			lowerTenantName.includes(lowerSearchTerm) ||
			lowerPropertyName.includes(lowerSearchTerm) ||
			lowerPaymentId.includes(lowerSearchTerm);

		const matchesStatus =
			filterStatus === "all" || payment.status === filterStatus;

		return matchesSearch && matchesStatus;
	});

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "bg-green-100 text-green-800";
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
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-xl font-semibold text-gray-900">
							Payment Records
						</h1>
						<p className="text-sm text-gray-600">
							Track and monitor all rental payments from your tenants
						</p>
					</div>
					<div className="flex space-x-2">
						<Button
							variant="outline"
							className="border-gray-300 hover:bg-gray-50"
						>
							<Download className="h-4 w-4 mr-2" />
							Export Report
						</Button>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-600">
										Total Amount
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{(totalAmount / 1000).toFixed(0)}K ETB
									</p>
								</div>
								<div className="p-2 bg-blue-50 rounded">
									<DollarSign className="h-5 w-5 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-600">
										Total Paid Tenants
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{paidCount}
									</p>
								</div>
								<div className="p-2 bg-green-50 rounded">
									<CheckCircle className="h-5 w-5 text-green-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-600">Pending</p>
									<p className="text-lg font-semibold text-gray-900">
										{(pendingAmount / 1000).toFixed(0)}K ETB
									</p>
								</div>
								<div className="p-2 bg-yellow-50 rounded">
									<Clock className="h-5 w-5 text-yellow-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-600">Overdue</p>
									<p className="text-lg font-semibold text-gray-900">
										{(overdueAmount / 1000).toFixed(0)}K ETB
									</p>
								</div>
								<div className="p-2 bg-red-50 rounded">
									<AlertCircle className="h-5 w-5 text-red-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-4">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search by tenant, property, or payment ID..."
							className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-gray-300 text-sm"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 w-full sm:w-auto">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-gray-50 h-10 text-sm w-full sm:w-auto"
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
							className="h-10 text-sm w-full sm:w-auto"
						/>
					</div>
				</div>

				{/* Payments Table */}
				<Card className="border border-gray-200">
					<CardHeader className="p-4">
						<CardTitle className="text-lg font-semibold text-gray-900">
							Payment Records
						</CardTitle>
						<CardDescription className="text-sm text-gray-600">
							Complete list of all rental payments from your properties
						</CardDescription>
					</CardHeader>
					<CardContent className="p-4">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-sm font-medium text-gray-700">
										Payment ID
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Tenant
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Property & Unit
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Amount
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Paid Date
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Method
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Status
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700 text-right">
										Actions
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredPayments.map((payment) => {
									const StatusIcon = getStatusIcon(payment.status);
									return (
										<TableRow key={payment.id} className="hover:bg-gray-50">
											<TableCell className="text-sm text-gray-900">
												<span className="font-mono">{payment.id}</span>
											</TableCell>
											<TableCell className="text-sm">
												<div className="flex items-center space-x-3">
													<Avatar className="h-8 w-8 border">
														<AvatarImage
															src={
																payment.lease?.tenant?.profileImage
																	? payment.lease.tenant.profileImage
																	: "/images/default-avatar.png"
															}
															alt={
																payment.lease?.tenant
																	? `${payment.lease.tenant.firstname ?? ""} ${
																			payment.lease.tenant.lastname ?? ""
																	  }`.trim()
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
											<TableCell className="text-sm">
												<div className="space-y-1">
													<p>
														<span className="font-medium text-gray-700">
															Property:
														</span>{" "}
														<span className="text-gray-900">
															{payment.lease?.property?.name ?? "N/A"}
														</span>{" "}
														<span className="text-gray-500">
															(ID: {payment.lease?.property?.id ?? "N/A"})
														</span>
													</p>
													<p>
														<span className="font-medium text-gray-700">
															Unit:
														</span>{" "}
														<span className="text-gray-500">
															ID: {payment.lease?.unit?.id ?? "Standalone Home"}
														</span>
													</p>
												</div>
											</TableCell>
											<TableCell className="text-sm">
												<span className="font-semibold text-gray-900">
													{payment.amount.toLocaleString()} ETB
												</span>
											</TableCell>
											<TableCell className="text-sm">
												{payment.paidDate ? (
													<div className="flex items-center space-x-2">
														<CheckCircle className="h-4 w-4 text-green-600" />
														<span>
															{new Date(payment.paidDate).toLocaleDateString()}
														</span>
													</div>
												) : (
													<span className="text-gray-400">Not paid</span>
												)}
											</TableCell>
											<TableCell className="text-sm">
												<span>{getMethodLabel(payment.paymentMethod)}</span>
											</TableCell>
											<TableCell className="text-sm">
												<div className="flex items-center space-x-2">
													{StatusIcon && <StatusIcon className="h-4 w-4" />}
													<Badge className={getStatusColor(payment.status)}>
														{payment.status || "N/A"}
													</Badge>
												</div>
											</TableCell>
											<TableCell className="text-sm text-right">
												{payment.status === "unpaid" ||
												payment.status === "pending" ? (
													<div className="flex justify-end items-center space-x-2">
														<Button
															size="icon"
															variant="ghost"
															onClick={() =>
																handleStatusUpdate(payment.id, "paid")
															}
															title="Approve"
															className="hover:bg-gray-100"
														>
															<CheckCircle className="h-4 w-4 text-green-600" />
														</Button>
														<Dialog
															open={openRejectDialogId === payment.id}
															onOpenChange={(open) => {
																if (!open) {
																	setOpenRejectDialogId(null);
																	setRejectionReason("");
																}
															}}
														>
															<DialogTrigger asChild>
																<Button
																	size="icon"
																	variant="ghost"
																	title="Reject"
																	onClick={() =>
																		setOpenRejectDialogId(payment.id)
																	}
																	className="hover:bg-gray-100"
																>
																	<XCircle className="h-4 w-4 text-red-600" />
																</Button>
															</DialogTrigger>
															<DialogContent className="max-w-md">
																<DialogHeader>
																	<DialogTitle>Reject Payment</DialogTitle>
																	<DialogDescription>
																		Please provide a reason for rejecting this
																		payment. This action cannot be undone.
																	</DialogDescription>
																</DialogHeader>
																<Textarea
																	value={rejectionReason}
																	onChange={(e) =>
																		setRejectionReason(e.target.value)
																	}
																	placeholder="Enter rejection reason"
																	rows={4}
																	className="w-full border-gray-200 focus:border-gray-300"
																/>
																<DialogFooter className="mt-4 flex justify-end gap-2">
																	<Button
																		variant="outline"
																		onClick={() => setOpenRejectDialogId(null)}
																		className="border-gray-300 hover:bg-gray-50"
																	>
																		Cancel
																	</Button>
																	<Button
																		variant="destructive"
																		onClick={async () => {
																			await handleStatusUpdate(
																				payment.id,
																				"rejected",
																				rejectionReason
																			);
																			setOpenRejectDialogId(null);
																			setRejectionReason("");
																		}}
																		disabled={!rejectionReason.trim()}
																		className="hover:bg-red-600"
																	>
																		Reject
																	</Button>
																</DialogFooter>
															</DialogContent>
														</Dialog>
														<Button
															variant="ghost"
															size="icon"
															title="View"
															onClick={() =>
																router.push(
																	`/dashboard/admin/payments/${payment.id}`
																)
															}
															className="hover:bg-gray-100"
														>
															<Eye className="h-4 w-4" />
														</Button>
													</div>
												) : (
													<div className="flex justify-end">
														<Button
															variant="ghost"
															size="icon"
															title="View"
															onClick={() =>
																router.push(
																	`/dashboard/admin/payments/${payment.id}`
																)
															}
															className="hover:bg-gray-100"
														>
															<Eye className="h-4 w-4" />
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

				{/* Empty State */}
				{filteredPayments.length === 0 && (
					<Card className="border border-gray-200 text-center p-6">
						<CardContent>
							<CreditCard className="h-10 w-10 text-gray-400 mx-auto mb-4" />
							<h3 className="text-base font-medium text-gray-900 mb-2">
								No payments found
							</h3>
							<p className="text-sm text-gray-600">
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
