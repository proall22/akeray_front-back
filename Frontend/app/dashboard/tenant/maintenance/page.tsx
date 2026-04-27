"use client";

import { useState, useEffect } from "react";
import { Wrench, Plus, Search, Filter, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	CardDescription,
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
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";

interface Property {
	id: string;
	name: string;
}

interface Unit {
	id: string;
	unitNumber: string;
}

interface Owner {
	id: number;
	firstname: string;
	lastname: string;
}

interface MaintenanceRequest {
	id: string;
	title: string;
	description: string;
	category?: string | null;
	priority: "low" | "medium" | "high";
	status: "open" | "pending" | "completed" | "cancelled";
	createdAt: string;
	property?: Property | null;
	unit?: Unit | null;
	assignedTo?: Owner | null;
}

function getStatusColor(status: string) {
	switch (status) {
		case "open":
			return "bg-red-100 text-red-800";
		case "pending":
			return "bg-yellow-100 text-yellow-800";
		case "completed":
			return "bg-emerald-100 text-emerald-800";
		case "cancelled":
			return "bg-gray-100 text-gray-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

function getPriorityColor(priority: string) {
	switch (priority) {
		case "high":
			return "bg-red-100 text-red-800";
		case "medium":
			return "bg-yellow-100 text-yellow-800";
		case "low":
			return "bg-emerald-100 text-emerald-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

function getStatusIcon(status: string) {
	switch (status) {
		case "open":
			return <Wrench className="h-4 w-4 text-red-600" />;
		case "pending":
			return <Wrench className="h-4 w-4 text-yellow-600" />;
		case "completed":
			return <Wrench className="h-4 w-4 text-emerald-600" />;
		default:
			return <Wrench className="h-4 w-4 text-gray-600" />;
	}
}

function getCategoryLabel(category?: string | null) {
	if (!category) return "Unspecified";
	switch (category.toLowerCase()) {
		case "plumbing":
			return "Plumbing";
		case "electrical":
			return "Electrical";
		case "hvac":
			return "HVAC";
		case "general":
			return "General";
		default:
			return category;
	}
}

export default function TenantMaintenancePage() {
	const { tenantId } = useParams<{ tenantId: string }>();
	const [maintenanceRequests, setMaintenanceRequests] = useState<
		MaintenanceRequest[]
	>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState<
		"all" | "open" | "pending" | "completed" | "cancelled"
	>("all");
	const [filterPriority, setFilterPriority] = useState<
		"all" | "low" | "medium" | "high"
	>("all");

	const openRequests = maintenanceRequests.filter((r) => r.status === "open");
	const pendingRequests = maintenanceRequests.filter(
		(r) => r.status === "pending"
	);
	const completedRequests = maintenanceRequests.filter(
		(r) => r.status === "completed"
	);

	const filteredRequests = maintenanceRequests.filter((req) => {
		const matchesSearch = searchTerm
			? req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			  req.description.toLowerCase().includes(searchTerm.toLowerCase())
			: true;
		const matchesStatus = filterStatus === "all" || req.status === filterStatus;
		const matchesPriority =
			filterPriority === "all" || req.priority === filterPriority;
		return matchesSearch && matchesStatus && matchesPriority;
	});

	useEffect(() => {
		async function fetchMaintenanceRequests() {
			setIsLoading(true);
			setError("");

			try {
				const response = await api.get<MaintenanceRequest[]>(
					"/tenant/maintenance"
				);
				setMaintenanceRequests(response.data);
			} catch (err: any) {
				setError(
					err?.response?.data?.message || "Failed to load maintenance requests."
				);
				setMaintenanceRequests([]);
			} finally {
				setIsLoading(false);
			}
		}

		fetchMaintenanceRequests();
	}, []);

	if (isLoading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Wrench className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading maintenance requests...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-3 p-3">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Maintenance Requests
							</h1>
							<p className="text-sm text-gray-600">
								Submit and track maintenance requests for your apartment
							</p>
							<p className="text-xs text-gray-500">
								Report issues and monitor repair progress
							</p>
						</div>
						<Button
							asChild
							className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
						>
							<Link href={`/dashboard/tenant/maintenance/new`}>
								<Plus className="h-4 w-4 mr-2" />
								New Request
							</Link>
						</Button>
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-3">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">
										Open Requests
									</p>
									<p className="text-lg font-medium text-gray-900">
										{openRequests.length}
									</p>
								</div>
								<div className="p-2 rounded-full bg-red-50">
									<Wrench className="h-6 w-6 text-red-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">Pending</p>
									<p className="text-lg font-medium text-gray-900">
										{pendingRequests.length}
									</p>
								</div>
								<div className="p-2 rounded-full bg-yellow-50">
									<Wrench className="h-6 w-6 text-yellow-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">Completed</p>
									<p className="text-lg font-medium text-gray-900">
										{completedRequests.length}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<Wrench className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-2">
					<div className="relative flex-1">
						<Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search by title, description, or request ID..."
							className="pl-8 border-gray-300 focus:border-emerald-500 bg-gray-50 text-xs"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-emerald-50 text-xs"
								>
									<Filter className="h-4 w-4 mr-1" />
									Status: {filterStatus === "all" ? "All" : filterStatus}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="text-xs">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Status
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("open")}>
									Open
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("pending")}>
									Pending
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("completed")}>
									Completed
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("cancelled")}>
									Cancelled
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-blue-50 text-xs"
								>
									<Filter className="h-4 w-4 mr-1" />
									Priority: {filterPriority === "all" ? "All" : filterPriority}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="text-xs">
								<DropdownMenuLabel>Filter by Priority</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterPriority("all")}>
									All Priority
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterPriority("high")}>
									High
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterPriority("medium")}>
									Medium
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterPriority("low")}>
									Low
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Maintenance Requests */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
					<CardHeader>
						<CardTitle className="text-base font-medium text-gray-900">
							My Maintenance Requests
						</CardTitle>
						<CardDescription className="text-xs text-gray-600">
							Track all your maintenance requests and their current status
						</CardDescription>
					</CardHeader>
					<CardContent className="p-2">
						{/* Desktop Table */}
						<div className="hidden sm:block">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="text-xs">Request ID</TableHead>
										<TableHead className="text-xs">Property & Unit</TableHead>
										<TableHead className="text-xs">
											Title & Description
										</TableHead>
										<TableHead className="text-xs">Category</TableHead>
										<TableHead className="text-xs">Priority</TableHead>
										<TableHead className="text-xs">Status</TableHead>
										<TableHead className="text-xs">Submitted</TableHead>
										<TableHead className="text-xs">Assigned To</TableHead>
										<TableHead className="text-right text-xs">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredRequests.length === 0 ? (
										<TableRow>
											<TableCell
												colSpan={9}
												className="text-center py-4 text-xs text-gray-500"
											>
												No maintenance requests found.
											</TableCell>
										</TableRow>
									) : (
										filteredRequests.map((request) => (
											<TableRow key={request.id} className="hover:bg-gray-50">
												<TableCell className="text-xs font-mono">
													{request.id}
												</TableCell>
												<TableCell>
													<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
														{request.property?.name ?? "N/A"}
													</p>
													<p className="text-xs text-gray-600">
														Unit {request.unit?.unitNumber ?? "N/A"}
													</p>
												</TableCell>
												<TableCell className="max-w-[140px]">
													<p className="text-xs font-medium text-gray-900 truncate">
														{request.title}
													</p>
													<p className="text-xs text-gray-600 truncate">
														{request.description}
													</p>
												</TableCell>
												<TableCell>
													<Badge variant="outline" className="text-xs">
														{getCategoryLabel(request.category)}
													</Badge>
												</TableCell>
												<TableCell>
													<Badge
														className={`${getPriorityColor(
															request.priority
														)} text-xs`}
													>
														{request.priority}
													</Badge>
												</TableCell>
												<TableCell>
													<div className="flex items-center space-x-1">
														{getStatusIcon(request.status)}
														<Badge
															className={`${getStatusColor(
																request.status
															)} text-xs`}
														>
															{request.status}
														</Badge>
													</div>
												</TableCell>
												<TableCell className="text-xs">
													{request.createdAt &&
													!isNaN(new Date(request.createdAt).getTime())
														? new Date(request.createdAt).toLocaleDateString()
														: "Unspecified"}
												</TableCell>
												<TableCell>
													<p className="text-xs text-gray-900 truncate max-w-[140px]">
														{request.assignedTo
															? `${request.assignedTo.firstname} ${request.assignedTo.lastname}`
															: "Unassigned"}
													</p>
													<Badge className="bg-gray-100 text-gray-600 text-xs mt-1">
														ID: {request.assignedTo?.id ?? "N/A"}
													</Badge>
												</TableCell>
												<TableCell className="text-right">
													<Button
														variant="ghost"
														size="sm"
														asChild
														className="text-blue-600 hover:text-blue-700 text-xs"
													>
														<Link
															href={`/dashboard/tenant/maintenance/${request.id}`}
														>
															<Eye className="h-4 w-4" />
														</Link>
													</Button>
												</TableCell>
											</TableRow>
										))
									)}
								</TableBody>
							</Table>
						</div>

						{/* Mobile Cards */}
						<div className="sm:hidden space-y-2">
							{filteredRequests.length === 0 ? (
								<div className="text-center py-8">
									<Wrench className="h-10 w-10 text-gray-400 mx-auto mb-2" />
									<p className="text-sm font-medium text-gray-900 mb-1">
										No maintenance requests found
									</p>
									<p className="text-xs text-gray-600">
										{searchTerm ||
										filterStatus !== "all" ||
										filterPriority !== "all"
											? "Try adjusting your search or filter criteria."
											: "You haven't submitted any maintenance requests yet."}
									</p>
								</div>
							) : (
								filteredRequests.map((request) => (
									<Card
										key={request.id}
										className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full"
									>
										<CardContent className="p-2">
											<div className="space-y-2">
												<div className="flex justify-between items-center">
													<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
														{request.id}
													</p>
													<Button
														variant="ghost"
														size="sm"
														asChild
														className="text-blue-600 hover:text-blue-700 text-xs"
													>
														<Link
															href={`/dashboard/tenant/maintenance/${request.id}`}
														>
															<Eye className="h-4 w-4" />
														</Link>
													</Button>
												</div>
												<div>
													<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
														{request.property?.name ?? "N/A"}
													</p>
													<p className="text-xs text-gray-600">
														Unit {request.unit?.unitNumber ?? "N/A"}
													</p>
												</div>
												<div>
													<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
														{request.title}
													</p>
													<p className="text-xs text-gray-600 truncate max-w-[140px]">
														{request.description}
													</p>
												</div>
												<div className="flex flex-wrap gap-1">
													<Badge variant="outline" className="text-xs">
														{getCategoryLabel(request.category)}
													</Badge>
													<Badge
														className={`${getPriorityColor(
															request.priority
														)} text-xs`}
													>
														{request.priority}
													</Badge>
													<Badge
														className={`${getStatusColor(
															request.status
														)} text-xs`}
													>
														{request.status}
													</Badge>
												</div>
												<div>
													<p className="text-xs text-gray-600">
														Submitted:{" "}
														{request.createdAt &&
														!isNaN(new Date(request.createdAt).getTime())
															? new Date(request.createdAt).toLocaleDateString()
															: "Unspecified"}
													</p>
													<p className="text-xs text-gray-600 truncate max-w-[140px]">
														Assigned:{" "}
														{request.assignedTo
															? `${request.assignedTo.firstname} ${request.assignedTo.lastname}`
															: "Unassigned"}
													</p>
													<Badge className="bg-gray-100 text-gray-600 text-xs">
														ID: {request.assignedTo?.id ?? "N/A"}
													</Badge>
												</div>
											</div>
										</CardContent>
									</Card>
								))
							)}
						</div>
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
