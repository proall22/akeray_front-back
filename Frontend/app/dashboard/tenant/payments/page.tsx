"use client";

import { useState, useEffect } from "react";
import {
	CreditCard,
	CheckCircle,
	Clock,
	DollarSign,
	Calendar,
	Home,
	Eye,
} from "lucide-react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import api from "@/lib/api";

interface Payment {
	id: string;
	month: string;
	amount: number;
	leaseId: string;
	paidDate: string | null;
	dueDate: string | null;
	status: "paid" | "due" | "overdue" | "unpaid" | "rejected" | "pending";
	paymentMethod: string | null;
	lease: {
		property: { id: number; name: string };
		unit: { id: number; unitNumber: string };
	};
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

function getStatusColor(status: string) {
	switch (status) {
		case "paid":
			return "bg-emerald-100 text-emerald-800";
		case "due":
			return "bg-yellow-100 text-yellow-800";
		case "overdue":
			return "bg-red-100 text-red-800";
		case "unpaid":
			return "bg-gray-100 text-gray-800";
		case "rejected":
			return "bg-orange-100 text-orange-800";
		case "pending":
			return "bg-blue-100 text-blue-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

function getStatusIcon(status: string) {
	switch (status) {
		case "paid":
			return <CheckCircle className="h-4 w-4 text-emerald-600" />;
		case "due":
		case "unpaid":
		case "overdue":
			return <Clock className="h-4 w-4 text-yellow-600" />;
		case "rejected":
			return <Clock className="h-4 w-4 text-orange-600" />;
		case "pending":
			return <Clock className="h-4 w-4 text-blue-600" />;
		default:
			return <Clock className="h-4 w-4 text-gray-600" />;
	}
}

function getMethodLabel(method: string | null) {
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
}

export default function TenantPaymentsPage() {
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [payments, setPayments] = useState<Payment[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const router = useRouter();
	const { tenantId } = useParams();

	useEffect(() => {
		async function fetchPayments() {
			const token =
				localStorage.getItem("token") || localStorage.getItem("accessToken");
			if (!token) {
				setError("You must be logged in to view this data.");
				setIsLoading(false);
				return;
			}

			try {
				const res = await api.get<Payment[]>("/tenant/payments", {
					headers: { Authorization: `Bearer ${token}` },
				});
				setPayments(Array.isArray(res.data) ? res.data : []);
				setError("");
			} catch (e: any) {
				setError(e?.response?.data?.message || "Failed to fetch payments.");
			} finally {
				setIsLoading(false);
			}
		}

		fetchPayments();
	}, []);

	const eligiblePayments = payments.filter((p) =>
		["due", "unpaid", "rejected"].includes(p.status)
	);

	const latestPayment = eligiblePayments.sort(
		(a, b) =>
			new Date(b.dueDate || "").getTime() - new Date(a.dueDate || "").getTime()
	)[0];

	const isButtonDisabled = eligiblePayments.length === 0;

	const handleMakePaymentClick = () => {
		if (isButtonDisabled) return;
		if (latestPayment) {
			router.push(`/dashboard/tenant/payments/new?id=${latestPayment.id}`);
		} else {
			router.push(`/dashboard/tenant/payments/new`);
		}
	};

	const filteredPayments = payments.filter((payment) => {
		const searchLower = searchTerm.toLowerCase();
		const month = payment.month ? payment.month.toLowerCase() : "";
		const id = payment.id?.toLowerCase() ?? "";
		const property = payment.lease?.property?.name?.toLowerCase() ?? "";
		const unit = payment.lease?.unit?.unitNumber?.toLowerCase() ?? "";
		const matchesSearch =
			month.includes(searchLower) ||
			id.includes(searchLower) ||
			property.includes(searchLower) ||
			unit.includes(searchLower);
		const matchesStatus =
			filterStatus === "all" || payment.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	const totalPaid = filteredPayments
		.filter((p) => p.status === "paid")
		.reduce((sum, p) => sum + Number(p.amount), 0);

	const dueAmount = filteredPayments
		.filter((p) => p.status === "due")
		.reduce((sum, p) => sum + Number(p.amount), 0);

	const unpaidCount = filteredPayments.filter(
		(r) => r.status === "unpaid"
	).length;
	const paidCount = filteredPayments.filter((r) => r.status === "paid").length;
	const rejectedCount = filteredPayments.filter(
		(r) => r.status === "rejected"
	).length;
	const pendingCount = filteredPayments.filter(
		(r) => r.status === "pending"
	).length;

	if (isLoading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<CreditCard className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading payment details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								My Payments
							</h1>
							<p className="text-sm text-gray-600">
								Track your rental payments and payment history
							</p>
							<p className="text-xs text-gray-500">
								View due dates, payment records, and make new payments
							</p>
						</div>
						<Button
							onClick={handleMakePaymentClick}
							disabled={isButtonDisabled}
							className={`bg-emerald-600 hover:bg-emerald-700 text-white text-sm ${
								isButtonDisabled ? "opacity-50 cursor-not-allowed" : ""
							}`}
						>
							<CreditCard className="h-4 w-4 mr-2" />
							Make Payment
						</Button>
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-4">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-3">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Pending Payments
									</p>
									<p className="text-sm font-medium text-gray-900">
										{pendingCount}
									</p>
								</div>
								<div className="p-2 rounded-full bg-blue-50">
									<Clock className="h-5 w-5 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Approved Payments
									</p>
									<p className="text-sm font-medium text-gray-900">
										{paidCount}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<CheckCircle className="h-5 w-5 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Unpaid Payments
									</p>
									<p className="text-sm font-medium text-gray-900">
										{unpaidCount}
									</p>
								</div>
								<div className="p-2 rounded-full bg-yellow-50">
									<Clock className="h-5 w-5 text-yellow-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Rejected Payments
									</p>
									<p className="text-sm font-medium text-gray-900">
										{rejectedCount}
									</p>
								</div>
								<div className="p-2 rounded-full bg-orange-50">
									<Clock className="h-5 w-5 text-orange-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Total Paid
									</p>
									<p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
										{formatCurrency(totalPaid)}
									</p>
								</div>
								<div className="p-2 rounded-full bg-purple-50">
									<DollarSign className="h-5 w-5 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Due Amount
									</p>
									<p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
										{formatCurrency(dueAmount)}
									</p>
								</div>
								<div className="p-2 rounded-full bg-red-50">
									<DollarSign className="h-5 w-5 text-red-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-3">
					<div className="relative flex-1">
						<Input
							placeholder="Search by month or payment ID..."
							className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-emerald-50 text-sm"
							>
								Status:{" "}
								{filterStatus === "all"
									? "All"
									: filterStatus.charAt(0).toUpperCase() +
									  filterStatus.slice(1)}
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuLabel className="text-xs">
								Filter by Status
							</DropdownMenuLabel>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								className="text-xs"
								onClick={() => setFilterStatus("all")}
							>
								All Status
							</DropdownMenuItem>
							<DropdownMenuItem
								className="text-xs"
								onClick={() => setFilterStatus("paid")}
							>
								Paid
							</DropdownMenuItem>
							<DropdownMenuItem
								className="text-xs"
								onClick={() => setFilterStatus("unpaid")}
							>
								Unpaid
							</DropdownMenuItem>
							<DropdownMenuItem
								className="text-xs"
								onClick={() => setFilterStatus("due")}
							>
								Due
							</DropdownMenuItem>
							<DropdownMenuItem
								className="text-xs"
								onClick={() => setFilterStatus("overdue")}
							>
								Overdue
							</DropdownMenuItem>
							<DropdownMenuItem
								className="text-xs"
								onClick={() => setFilterStatus("rejected")}
							>
								Rejected
							</DropdownMenuItem>
							<DropdownMenuItem
								className="text-xs"
								onClick={() => setFilterStatus("pending")}
							>
								Pending
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>

				{/* Payments Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-medium text-gray-900">
							Payment History
						</CardTitle>
						<CardDescription className="text-xs text-gray-600">
							Complete record of your rental payments and due dates
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-xs text-gray-700">
										Payment ID
									</TableHead>
									<TableHead className="text-xs text-gray-700">
										Property & Unit
									</TableHead>
									<TableHead className="text-xs text-gray-700">
										Amount
									</TableHead>
									<TableHead className="text-xs text-gray-700">
										Due Date
									</TableHead>
									<TableHead className="text-xs text-gray-700">
										Paid Date
									</TableHead>
									<TableHead className="text-xs text-gray-700">
										Payment Method
									</TableHead>
									<TableHead className="text-xs text-gray-700">
										Status
									</TableHead>
									<TableHead className="text-xs text-gray-700 text-right">
										Actions
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredPayments.map((payment) => {
									const dueDate = payment.dueDate
										? new Date(payment.dueDate)
										: null;
									const daysUntilDue = dueDate
										? Math.ceil(
												(dueDate.getTime() - new Date().getTime()) /
													(1000 * 60 * 60 * 24)
										  )
										: null;

									return (
										<TableRow key={payment.id} className="hover:bg-gray-50">
											<TableCell>
												<span className="font-mono text-xs font-medium text-gray-900 truncate max-w-[100px]">
													PAY-{payment.id}
												</span>
											</TableCell>
											<TableCell>
												<div className="space-y-1">
													<p className="text-xs font-medium text-gray-900 truncate max-w-[150px]">
														{payment.lease?.property?.name ??
															"Unknown Property"}
													</p>
													<p className="text-xs text-gray-600 truncate max-w-[150px]">
														Unit {payment.lease?.unit?.unitNumber ?? "N/A"}
													</p>
												</div>
											</TableCell>
											<TableCell>
												<span className="text-xs font-medium text-gray-900 truncate max-w-[100px]">
													{formatCurrency(payment.amount)}
												</span>
											</TableCell>
											<TableCell>
												<div className="text-xs space-y-1">
													{payment.status === "paid" ? (
														<div className="text-gray-600">No Due Date</div>
													) : (
														<>
															<div>
																{dueDate ? dueDate.toLocaleDateString() : "—"}
															</div>
															{daysUntilDue !== null && (
																<p
																	className={`text-xs font-medium ${
																		daysUntilDue < 0
																			? "text-red-600"
																			: daysUntilDue === 0
																			? "text-orange-600"
																			: "text-yellow-600"
																	}`}
																>
																	{daysUntilDue < 0
																		? `Overdue by ${Math.abs(
																				daysUntilDue
																		  )} day${
																				Math.abs(daysUntilDue) !== 1 ? "s" : ""
																		  }`
																		: daysUntilDue === 0
																		? "Due today"
																		: `${daysUntilDue} day${
																				daysUntilDue !== 1 ? "s" : ""
																		  } left`}
																</p>
															)}
														</>
													)}
												</div>
											</TableCell>
											<TableCell>
												{payment.paidDate ? (
													<div className="flex items-center space-x-2">
														<CheckCircle className="h-4 w-4 text-emerald-600" />
														<span className="text-xs text-gray-900">
															{new Date(payment.paidDate).toLocaleDateString()}
														</span>
													</div>
												) : (
													<span className="text-xs text-gray-600">
														Not paid
													</span>
												)}
											</TableCell>
											<TableCell>
												<span className="text-xs text-gray-900 truncate max-w-[100px]">
													{getMethodLabel(payment.paymentMethod)}
												</span>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-2">
													{getStatusIcon(payment.status)}
													<Badge
														className={`${getStatusColor(
															payment.status
														)} text-xs`}
													>
														{payment.status.charAt(0).toUpperCase() +
															payment.status.slice(1)}
													</Badge>
												</div>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex items-center justify-end space-x-2">
													<Button
														variant="ghost"
														size="sm"
														asChild
														className="hover:bg-gray-50"
													>
														<Link
															href={`/dashboard/tenant/payments/${payment.id}`}
														>
															<Eye className="h-4 w-4 text-gray-600" />
														</Link>
													</Button>
													{["due", "unpaid", "rejected"].includes(
														payment.status
													) && (
														<Button
															variant="ghost"
															size="sm"
															asChild
															className="text-emerald-600 hover:bg-emerald-50"
														>
															<Link
																href={`/dashboard/tenant/payments/new?id=${payment.id}`}
															>
																<CreditCard className="h-4 w-4" />
															</Link>
														</Button>
													)}
												</div>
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
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 text-center py-8">
						<CardContent>
							<CreditCard className="h-10 w-10 text-gray-400 mx-auto mb-2" />
							<h3 className="text-sm font-medium text-gray-900 mb-1">
								No payments found
							</h3>
							<p className="text-xs text-gray-600">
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
