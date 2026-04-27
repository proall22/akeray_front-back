"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Search,
	Filter,
	Eye,
	Download,
	Calendar,
	Clock,
	Building,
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
import { format } from "date-fns";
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

interface Lease {
	id: number;
	tenant: {
		id: string;
		profileImage?: string;
		firstname?: string;
		lastname?: string;
	};
	property: {
		id: number;
		name: string;
		totalUnits: number;
		monthlyRent: number;
	};
	unit: { name: string; id?: number; monthlyRent?: number; unitNumber: number };
	startDate: string;
	endDate: string;
	rentAmount: number;
	monthlyRent?: number;
	status: LeaseStatus;
}

type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function OwnerLeasesPage() {
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [leases, setLeases] = useState<Lease[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const today = new Date();

	const activeLeasesCount = leases.filter((lease) => {
		if (!lease.startDate || !lease.endDate) return false;
		const start = new Date(lease.startDate);
		const end = new Date(lease.endDate);
		return start <= today && today <= end;
	}).length;

	const expiringLeases = leases.filter(
		(lease) => lease.status === "expiring"
	).length;

	const totalRevenue = leases.reduce(
		(sum, lease) =>
			sum +
			(lease.unit?.monthlyRent ||
				lease.property?.monthlyRent ||
				lease.rentAmount ||
				0),
		0
	);

	useEffect(() => {
		const fetchLeases = async () => {
			try {
				setLoading(true);
				const response = await api.get<Lease[]>("/owner/leases");
				setLeases(response.data);
			} catch (err: any) {
				console.error(err);
				setError(err.response?.data?.message || "Failed to fetch leases");
				setLeases([]);
			} finally {
				setLoading(false);
			}
		};

		fetchLeases();
	}, []);

	function getStatusColor(status: LeaseStatus): string {
		switch (status) {
			case "active":
				return "bg-emerald-100 text-emerald-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "expired":
				return "bg-red-100 text-red-800";
			case "terminated":
				return "bg-gray-100 text-gray-800";
			case "expiring":
				return "bg-yellow-100 text-yellow-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	}

	const getStatusLabel = (status: string) => {
		switch (status) {
			case "active":
				return "Active";
			case "expiring":
				return "Expiring Soon";
			case "expired":
				return "Expired";
			case "terminated":
				return "Terminated";
			case "pending":
				return "Pending";
			default:
				return status;
		}
	};

	const filteredLeases = leases.filter((lease) => {
		const matchesSearch =
			!searchTerm ||
			lease.id.toString().includes(searchTerm) ||
			`${lease.tenant?.firstname ?? ""} ${lease.tenant?.lastname ?? ""}`
				.toLowerCase()
				.includes(searchTerm.toLowerCase()) ||
			lease.property?.name.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus =
			filterStatus === "all" || lease.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading lease agreements...
					</p>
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
						<h1 className="text-lg font-semibold text-gray-900">
							Lease Agreements
						</h1>
						<p className="text-sm text-gray-600">
							Monitor all your rental lease agreements and tenant relationships
						</p>
						<p className="text-xs text-gray-500">
							Track lease terms, renewal dates, and rental income
						</p>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										Active Leases
									</p>
									<p className="text-base font-semibold text-gray-900">
										{activeLeasesCount}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-emerald-50">
									<FileText className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										Expiring Soon
									</p>
									<p className="text-base font-semibold text-gray-900">
										{expiringLeases}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-yellow-50">
									<Clock className="h-6 w-6 text-yellow-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										Monthly Revenue
									</p>
									<p className="text-base font-semibold text-gray-900 truncate max-w-[150px]">
										{formatCurrency(totalRevenue)}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-blue-50">
									<Building className="h-6 w-6 text-blue-600" />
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
							placeholder="Search by tenant, property, or lease ID..."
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
									All Leases
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("active")}>
									Active
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("expiring")}>
									Expiring Soon
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("expired")}>
									Expired
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("pending")}>
									Pending
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("terminated")}>
									Terminated
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Leases Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base">Lease Records</CardTitle>
						<CardDescription>
							Complete list of all your rental leases and their current status
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Lease ID</TableHead>
									<TableHead>Tenant</TableHead>
									<TableHead>Property & Unit</TableHead>
									<TableHead>Start Date</TableHead>
									<TableHead>End Date</TableHead>
									<TableHead>Monthly Rent</TableHead>
									<TableHead>Status</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredLeases.length === 0 ? (
									<TableRow>
										<TableCell
											colSpan={8}
											className="text-center py-4 text-gray-500"
										>
											No leases found.
										</TableCell>
									</TableRow>
								) : (
									filteredLeases.map((lease) => (
										<TableRow key={lease.id} className="hover:bg-gray-50">
											<TableCell>
												<span className="font-mono text-sm font-medium">
													LSE-{lease.id}
												</span>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-2">
													<Avatar className="h-8 w-8">
														<AvatarImage
															src={
																lease.tenant?.profileImage
																	? lease.tenant.profileImage.startsWith("http")
																		? lease.tenant.profileImage
																		: `http://localhost:5000${lease.tenant.profileImage}`
																	: undefined
															}
															alt={`${lease.tenant?.firstname ?? ""} ${
																lease.tenant?.lastname ?? ""
															}`}
														/>
														<AvatarFallback className="bg-gray-100 text-gray-600">
															{(lease.tenant?.firstname?.[0] ?? "") +
																(lease.tenant?.lastname?.[0] ?? "")}
														</AvatarFallback>
													</Avatar>
													<div>
														<span className="text-sm font-medium">
															{`${lease.tenant?.firstname ?? "N/A"} ${
																lease.tenant?.lastname ?? "N/A"
															}`}
														</span>
														<p className="text-xs text-gray-500">
															ID: {lease.tenant?.id ?? "N/A"}
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div>
													<p className="text-sm font-medium truncate max-w-[150px]">
														{lease.property?.name ?? "N/A"}
													</p>
													<p className="text-xs text-gray-500">
														{lease.unit
															? `Unit ${lease.unit.unitNumber}`
															: "Standalone Home"}
													</p>
												</div>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-1">
													<Calendar className="h-4 w-4 text-gray-400" />
													<span className="text-sm">
														{new Date(lease.startDate).toLocaleDateString()}
													</span>
												</div>
											</TableCell>
											<TableCell>
												<div className="flex flex-col space-y-1">
													<span className="text-sm font-medium">
														{format(new Date(lease.endDate), "dd/MM/yyyy")}
													</span>
													<span
														className={`inline-block w-fit px-2 py-0.5 rounded-md text-xs font-semibold ${
															new Date(lease.endDate) < today
																? "bg-gray-100 text-gray-500"
																: "bg-yellow-100 text-yellow-600"
														}`}
													>
														{new Date(lease.endDate) < today
															? `${Math.abs(
																	Math.ceil(
																		(new Date(lease.endDate).getTime() -
																			today.getTime()) /
																			(1000 * 60 * 60 * 24)
																	)
															  )} day${
																	Math.abs(
																		Math.ceil(
																			(new Date(lease.endDate).getTime() -
																				today.getTime()) /
																				(1000 * 60 * 60 * 24)
																		)
																	) !== 1
																		? "s"
																		: ""
															  } ago`
															: `${Math.ceil(
																	(new Date(lease.endDate).getTime() -
																		today.getTime()) /
																		(1000 * 60 * 60 * 24)
															  )} day${
																	Math.ceil(
																		(new Date(lease.endDate).getTime() -
																			today.getTime()) /
																			(1000 * 60 * 60 * 24)
																	) !== 1
																		? "s"
																		: ""
															  } left`}
													</span>
												</div>
											</TableCell>
											<TableCell>
												<span className="text-sm font-semibold truncate max-w-[150px]">
													{formatCurrency(
														lease.unit?.monthlyRent ||
															lease.property?.monthlyRent ||
															lease.rentAmount ||
															0
													)}
												</span>
											</TableCell>
											<TableCell>
												<Badge className={getStatusColor(lease.status)}>
													{getStatusLabel(lease.status)}
												</Badge>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex items-center justify-end space-x-2">
													<Button variant="ghost" size="sm" asChild>
														<Link href={`/dashboard/owner/leases/${lease.id}`}>
															<Eye className="h-4 w-4" />
														</Link>
													</Button>
													<Button variant="ghost" size="sm">
														<Download className="h-4 w-4" />
													</Button>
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
				{filteredLeases.length === 0 && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3 text-center">
							<FileText className="h-8 w-8 text-gray-400 mx-auto mb-2" />
							<h3 className="text-base font-medium text-gray-900 mb-1">
								No leases found
							</h3>
							<p className="text-sm text-gray-600">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "No lease agreements available."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
