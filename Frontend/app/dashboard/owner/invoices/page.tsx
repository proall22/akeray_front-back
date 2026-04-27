"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Plus,
	Search,
	Filter,
	Eye,
	Download,
	Send,
	Calendar,
	Building,
	DollarSign,
	Settings,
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
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";

export interface Invoice {
	id: number;
	invoiceNumber: string;
	invoiceType: "rental" | "sale";
	amount: number;
	vatAmount: number;
	totalAmount: number;
	description?: string;
	notes?: string;
	status: "generated" | "sent" | "paid" | "overdue";
	dueDate: string;
	createdAt: string;
	tenant: {
		id: number;
		firstname: string;
		lastname: string;
		email: string;
		phone: string;
		profileImage?: string;
	};
	property?: {
		id: number;
		name: string;
	};
	unit?: {
		id: number;
		unitNumber: string;
	};
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function OwnerInvoicesPage() {
	const [searchTerm, setSearchTerm] = useState("");
	const [filterType, setFilterType] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");
	const [invoices, setInvoices] = useState<Invoice[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		const fetchInvoices = async () => {
			try {
				setLoading(true);
				const response = await api.get<Invoice[]>("/owner/invoices");
				setInvoices(response.data);
			} catch (err: any) {
				setError(err.message || "Failed to fetch invoices");
			} finally {
				setLoading(false);
			}
		};

		fetchInvoices();
	}, []);

	const filteredInvoices = invoices.filter((invoice) => {
		const customerName = invoice.tenant
			? `${invoice.tenant.firstname ?? ""} ${invoice.tenant.lastname ?? ""}`
			: "";
		const propertyName = invoice.property?.name || "";
		const invoiceNumber = invoice.invoiceNumber || "";

		const matchesSearch =
			customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
			propertyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
			invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase());

		const matchesType =
			filterType === "all" || invoice.invoiceType === filterType;
		const matchesStatus =
			filterStatus === "all" || invoice.status === filterStatus;

		return matchesSearch && matchesType && matchesStatus;
	});

	const getStatusColor = (status: string) => {
		switch (status) {
			case "generated":
				return "bg-blue-100 text-blue-800";
			case "sent":
				return "bg-yellow-100 text-yellow-800";
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getTypeColor = (type: string) => {
		switch (type) {
			case "rental":
				return "bg-blue-100 text-blue-800";
			case "sale":
				return "bg-emerald-100 text-emerald-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusLabel = (status: string) => {
		switch (status) {
			case "generated":
				return "Generated";
			case "sent":
				return "Sent";
			case "paid":
				return "Paid";
			case "overdue":
				return "Overdue";
			default:
				return status;
		}
	};

	const getTypeLabel = (type: string) => {
		switch (type) {
			case "rental":
				return "Rental";
			case "sale":
				return "Sale";
			default:
				return type;
		}
	};

	const totalInvoices = filteredInvoices.length;
	const paidInvoices = filteredInvoices.filter(
		(i) => i.status === "paid"
	).length;
	const overdueInvoices = filteredInvoices.filter(
		(i) => i.status === "overdue"
	).length;
	const totalAmount = filteredInvoices.reduce(
		(sum, invoice) => sum + Number(invoice.totalAmount || 0),
		0
	);

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading invoices...</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-lg font-semibold text-gray-900">My Invoices</h1>
						<p className="text-sm text-gray-600">
							Manage invoices for your rental and sale transactions
						</p>
						<p className="text-xs text-gray-500">
							Track billing, payments, and generate professional invoices
						</p>
					</div>
					<div className="flex space-x-2">
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50 text-sm"
						>
							<Link href="/dashboard/owner/business-setup">
								<Settings className="h-4 w-4 mr-2" />
								Business Setup
							</Link>
						</Button>
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50 text-sm"
						>
							<Link href="/dashboard/owner/invoices/new">
								<Plus className="h-4 w-4 mr-2" />
								Create Invoice
							</Link>
						</Button>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										Total Invoices
									</p>
									<p className="text-base font-semibold text-gray-900">
										{totalInvoices}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-blue-50">
									<FileText className="h-6 w-6 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										Paid Invoices
									</p>
									<p className="text-base font-semibold text-gray-900">
										{paidInvoices}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-emerald-50">
									<DollarSign className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">Overdue</p>
									<p className="text-base font-semibold text-gray-900">
										{overdueInvoices}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-red-50">
									<Calendar className="h-6 w-6 text-red-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										Total Value
									</p>
									<p className="text-base font-semibold text-gray-900 truncate max-w-[150px]">
										{formatCurrency(totalAmount)}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-purple-50">
									<Building className="h-6 w-6 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="space-y-4">
					<div className="relative">
						<Search className="absolute left-2 top-2 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search by customer, property, or invoice number..."
							className="pl-8 w-full"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex flex-col sm:flex-row gap-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-emerald-300 hover:bg-emerald-50 text-sm w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-2" />
									Type:{" "}
									{filterType === "all" ? "All" : getTypeLabel(filterType)}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterType("all")}>
									All Types
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("rental")}>
									Rental
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("sale")}>
									Sale
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-blue-300 hover:bg-blue-50 text-sm w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-2" />
									Status:{" "}
									{filterStatus === "all"
										? "All"
										: getStatusLabel(filterStatus)}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Status
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("generated")}>
									Generated
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("sent")}>
									Sent
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("paid")}>
									Paid
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("overdue")}>
									Overdue
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Invoices Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base">Invoice Records</CardTitle>
						<CardDescription>
							All invoices generated for your properties
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Invoice Number</TableHead>
									<TableHead>Customer</TableHead>
									<TableHead>Property & Unit</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Date</TableHead>
									<TableHead>Due Date</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredInvoices.length === 0 ? (
									<TableRow>
										<TableCell
											colSpan={9}
											className="text-center py-4 text-gray-500"
										>
											No invoices found.
										</TableCell>
									</TableRow>
								) : (
									filteredInvoices.map((invoice) => (
										<TableRow key={invoice.id} className="hover:bg-gray-50">
											<TableCell>
												<span className="font-mono text-sm font-medium">
													{invoice.invoiceNumber}
												</span>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-2">
													<Avatar className="h-8 w-8">
														<AvatarImage
															src={
																invoice.tenant?.profileImage
																	? invoice.tenant.profileImage.startsWith(
																			"http"
																	  )
																		? invoice.tenant.profileImage
																		: `http://localhost:5000${invoice.tenant.profileImage}`
																	: undefined
															}
															alt="Tenant Profile Image"
														/>
														<AvatarFallback className="bg-gray-100 text-gray-600">
															{(invoice.tenant?.firstname?.[0] ?? "") +
																(invoice.tenant?.lastname?.[0] ?? "")}
														</AvatarFallback>
													</Avatar>
													<span className="text-sm font-medium">
														{invoice.tenant
															? `${invoice.tenant.firstname} ${invoice.tenant.lastname}`
															: "Unknown Tenant"}
													</span>
												</div>
											</TableCell>
											<TableCell>
												<div>
													<p className="text-sm font-medium truncate max-w-[150px]">
														{invoice.property?.name}
													</p>
													<p className="text-xs text-gray-500">
														{invoice.unit
															? `Unit: ${invoice.unit.unitNumber}`
															: "Standalone Home"}
													</p>
												</div>
											</TableCell>
											<TableCell>
												<Badge className={getTypeColor(invoice.invoiceType)}>
													{getTypeLabel(invoice.invoiceType)}
												</Badge>
											</TableCell>
											<TableCell>
												<div>
													<p className="text-sm font-semibold truncate max-w-[150px]">
														{formatCurrency(invoice.totalAmount)}
													</p>
													<p className="text-xs text-gray-500">
														VAT: {formatCurrency(invoice.vatAmount)}
													</p>
												</div>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-1">
													<Calendar className="h-4 w-4 text-gray-400" />
													<span className="text-sm">
														{new Date(invoice.createdAt).toLocaleDateString()}
													</span>
												</div>
											</TableCell>
											<TableCell>
												<span className="text-sm">
													{new Date(invoice.dueDate).toLocaleDateString()}
												</span>
											</TableCell>
											<TableCell>
												<Badge className={getStatusColor(invoice.status)}>
													{getStatusLabel(invoice.status)}
												</Badge>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex items-center justify-end space-x-2">
													<Button variant="ghost" size="sm" asChild>
														<Link
															href={`/dashboard/owner/invoices/${invoice.id}`}
														>
															<Eye className="h-4 w-4" />
														</Link>
													</Button>
													<Button variant="ghost" size="sm">
														<Download className="h-4 w-4" />
													</Button>
													{invoice.status === "generated" && (
														<Button
															variant="ghost"
															size="sm"
															className="text-blue-600"
														>
															<Send className="h-4 w-4" />
														</Button>
													)}
												</div>
											</TableCell>
										</TableRow>
									))
								)}
							</TableBody>
						</Table>
					</CardContent>
				</Card>

				{/* Empty State */}
				{filteredInvoices.length === 0 && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3 text-center">
							<FileText className="h-8 w-8 text-gray-400 mx-auto mb-2" />
							<h3 className="text-base font-medium text-gray-900 mb-1">
								No invoices found
							</h3>
							<p className="text-sm text-gray-600">
								{searchTerm || filterType !== "all" || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "No invoice records available yet."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
