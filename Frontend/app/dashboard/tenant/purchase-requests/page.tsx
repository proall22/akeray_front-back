"use client";

import { useState, useEffect } from "react";
import {
	Home,
	Search,
	Filter,
	Eye,
	Clock,
	CheckCircle,
	AlertCircle,
	Calendar,
	Building,
	DollarSign,
	CreditCard,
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import Link from "next/link";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DashboardLayout from "@/components/dashboard-layout";

interface PurchaseRequest {
	id: string;
	sale: Sale;
	status: string;
	totalCost: number;
	paymentMethod: string;
}

interface Sale {
	id: string;
	propertyId: number;
	unitId: number;
	totalCost: number;
	fullName: string;
	phone: string;
	email: string;
	salePrice: number;
	status: string;
	paymentMethod: string;
	createdAt: string;
	property: {
		id: number;
		name: string;
		address: string;
		salePrice: number;
		deposit: number;
	};
	unit: {
		id: number;
		unitNumber: string;
		salePrice: number;
		area: string;
		bedrooms: number;
		bathrooms: number;
		deposit: number;
		size: number;
	};
	agreement: {
		closingDate: string;
		titleTransferFee: number;
		legalFee: number;
		registrationFee: number;
	};
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function PurchaseRequestsPage() {
	const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>(
		[]
	);
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const router = useRouter();

	useEffect(() => {
		async function fetchPurchaseRequests() {
			setLoading(true);
			setError(null);
			try {
				const res = await api.get<PurchaseRequest[]>("/tenant/my-requests");
				setPurchaseRequests(res.data);
			} catch (err: any) {
				setError(
					err.response?.data?.message || "Failed to load purchase requests"
				);
			} finally {
				setLoading(false);
			}
		}
		fetchPurchaseRequests();
	}, []);

	const filteredRequests = purchaseRequests.filter((request) => {
		const matchesSearch =
			(request.sale.property?.name || "")
				.toLowerCase()
				.includes(searchTerm.toLowerCase()) ||
			(request.sale.unit?.unitNumber || "")
				.toLowerCase()
				.includes(searchTerm.toLowerCase()) ||
			request.id.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus =
			filterStatus === "all" || request.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	const getStatusColor = (status: string) => {
		switch (status) {
			case "unpaid":
				return "bg-yellow-100 text-yellow-800";
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "rejected":
				return "bg-red-100 text-red-800";
			case "overdue":
				return "bg-blue-100 text-blue-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "unpaid":
				return Clock;
			case "paid":
				return CheckCircle;
			case "rejected":
				return AlertCircle;
			case "overdue":
				return Clock;
			default:
				return Clock;
		}
	};

	const unpaidCount = filteredRequests.filter(
		(r) => r.status === "unpaid"
	).length;
	const pendingCount = filteredRequests.filter(
		(r) => r.status === "pending"
	).length;
	const paidCount = filteredRequests.filter((r) => r.status === "paid").length;
	const rejectedCount = filteredRequests.filter(
		(r) => r.status === "rejected"
	).length;

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Home className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading purchase requests...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Home className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								My Purchase Requests
							</h1>
							<p className="text-sm text-gray-600">
								Track your property purchase applications and their status
							</p>
							<p className="text-xs text-gray-500">
								View responses from property owners and next steps
							</p>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-700">
										Pending Requests
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{pendingCount}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-yellow-50 border border-yellow-100">
									<Clock className="h-5 w-5 text-yellow-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-700">
										Paid Requests
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{paidCount}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100">
									<CheckCircle className="h-5 w-5 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-700">
										Unpaid Requests
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{unpaidCount}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-yellow-50 border border-yellow-100">
									<Clock className="h-5 w-5 text-yellow-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-700">
										Rejected Requests
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{rejectedCount}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-red-50 border border-red-100">
									<AlertCircle className="h-5 w-5 text-red-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-2">
					<div className="relative flex-1">
						<Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search by property, unit, or request ID..."
							className="pl-8 h-10 border-gray-200"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								variant="outline"
								className="border-emerald-300 hover:bg-emerald-50 text-sm"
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
							<DropdownMenuItem onClick={() => setFilterStatus("unpaid")}>
								Unpaid
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => setFilterStatus("rejected")}>
								Rejected
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => setFilterStatus("overdue")}>
								Overdue
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>

				{/* Requests Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base">
							Purchase Request History
						</CardTitle>
						<CardDescription>
							All your property purchase applications and their current status
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-sm">Request ID</TableHead>
									<TableHead className="text-sm">Property & Unit</TableHead>
									<TableHead className="text-sm">Sale Price</TableHead>
									<TableHead className="text-sm">Paid Date</TableHead>
									<TableHead className="text-sm">Due Date</TableHead>
									<TableHead className="text-sm">Purchase Method</TableHead>
									<TableHead className="text-sm">Status</TableHead>
									<TableHead className="text-sm text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredRequests.length === 0 ? (
									<TableRow>
										<TableCell
											colSpan={8}
											className="text-center py-8 text-sm text-gray-500"
										>
											No purchase requests found.
										</TableCell>
									</TableRow>
								) : (
									filteredRequests.map((request) => {
										const StatusIcon = getStatusIcon(request.status);
										const closingDate = request.sale.agreement?.closingDate
											? new Date(request.sale.agreement.closingDate)
											: null;
										const daysUntilDue = closingDate
											? Math.ceil(
													(closingDate.getTime() - Date.now()) /
														(1000 * 60 * 60 * 24)
											  )
											: null;
										const isPaid = request.status === "paid";

										return (
											<TableRow key={request.id} className="hover:bg-gray-50">
												<TableCell className="text-sm truncate max-w-[100px]">
													{request.id}
												</TableCell>
												<TableCell className="text-sm">
													<div>
														<p className="font-medium truncate max-w-[150px]">
															{request.sale.property?.name || "N/A"}
														</p>
														<p className="text-xs text-gray-500">
															Unit:{" "}
															{request.sale.unit?.unitNumber ||
																"Standalone Home"}
														</p>
													</div>
												</TableCell>
												<TableCell className="text-sm truncate max-w-[120px]">
													{formatCurrency(Number(request.totalCost) || 0)}
												</TableCell>
												<TableCell className="text-sm">
													<div className="flex items-center space-x-2">
														<Calendar className="h-4 w-4 text-gray-400" />
														<span>
															{request.sale.createdAt
																? new Date(
																		request.sale.createdAt
																  ).toLocaleDateString("en-US", {
																		year: "numeric",
																		month: "short",
																		day: "numeric",
																  })
																: "—"}
														</span>
													</div>
												</TableCell>
												<TableCell className="text-sm">
													{isPaid ? (
														<span className="text-gray-400">No Due Date</span>
													) : (
														<div className="space-y-1">
															<span>
																{closingDate
																	? closingDate.toLocaleDateString("en-US", {
																			year: "numeric",
																			month: "short",
																			day: "numeric",
																	  })
																	: "—"}
															</span>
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
														</div>
													)}
												</TableCell>
												<TableCell className="text-sm">
													<Badge variant="outline" className="capitalize">
														{request.paymentMethod?.replace("-", " ") || "N/A"}
													</Badge>
												</TableCell>
												<TableCell className="text-sm">
													<div className="flex items-center space-x-2">
														<StatusIcon className="h-4 w-4" />
														<Badge className={getStatusColor(request.status)}>
															{request.status || "N/A"}
														</Badge>
													</div>
												</TableCell>
												<TableCell className="text-right">
													<div className="flex items-center justify-end space-x-2">
														<Button
															variant="outline"
															size="sm"
															asChild
															className="border-gray-300 hover:bg-gray-50"
														>
															<Link
																href={`/dashboard/tenant/purchase-requests/${request.id}`}
															>
																<Eye className="h-4 w-4" />
															</Link>
														</Button>
														{["unpaid", "rejected", "overdue"].includes(
															request.status
														) && (
															<Button
																variant="outline"
																size="sm"
																asChild
																className="border-emerald-300 hover:bg-emerald-50"
															>
																<Link
																	href={`/dashboard/tenant/purchase-requests/new?id=${request.id}`}
																>
																	<CreditCard className="h-4 w-4" />
																</Link>
															</Button>
														)}
													</div>
												</TableCell>
											</TableRow>
										);
									})
								)}
							</TableBody>
						</Table>
					</CardContent>
				</Card>

				{/* Empty State */}
				{filteredRequests.length === 0 && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="text-center py-8">
							<Home className="h-8 w-8 text-gray-400 mx-auto mb-2" />
							<h3 className="text-base font-medium text-gray-900 mb-1">
								No purchase requests found
							</h3>
							<p className="text-sm text-gray-500">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "You haven't submitted any purchase requests yet."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
