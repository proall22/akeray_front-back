"use client";

import { useState, useEffect } from "react";
import {
	Wrench,
	Plus,
	Search,
	Filter,
	Eye,
	Edit,
	Clock,
	AlertTriangle,
	CheckCircle,
	User,
	MapPin,
	Calendar,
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
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";

interface Property {
	id: string;
}

interface Unit {
	id: string;
}

interface MaintenanceRequest {
	id: string | number;
	title: string;
	description: string;
	category?: string | null;
	priority: "low" | "medium" | "high" | "emergency";
	status: "open" | "pending" | "completed" | "cancelled" | "in_progress";
	createdAt: string;
	tenant?: {
		id: number;
		firstname?: string;
		lastname?: string;
		email?: string;
		profileImage?: string;
	};
	property?: {
		id: number;
		name: string;
	};
	unit?: {
		id: number;
		name?: string;
		unitNumber: string;
	};
	assignedToId?: number;
	assignedTo?: {
		id: number;
		firstname?: string;
		lastname?: string;
	};
	landlord?: {
		id: number;
		firstname?: string;
		lastname?: string;
	};
}

interface User {
	id: number;
	firstname: string;
	lastname: string;
	email: string;
}

export default function AdminMaintenancePage() {
	const [maintenanceRequests, setMaintenanceRequests] = useState<
		MaintenanceRequest[]
	>([]);
	const [loading, setLoading] = useState(false);
	const [refreshFlag, setRefreshFlag] = useState(false);
	const { toast } = useToast();
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState<string | null>(null);
	const [filterPriority, setFilterPriority] = useState<string | null>(null);
	const [filterCategory, setFilterCategory] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const openRequests = maintenanceRequests.filter((r) => r.status === "open");
	const inProgressRequests = maintenanceRequests.filter(
		(r) => r.status === "pending"
	);
	const completedRequests = maintenanceRequests.filter(
		(r) => r.status === "completed"
	);
	const cancelledRequests = maintenanceRequests.filter(
		(r) => r.status === "cancelled"
	);
	const filteredRequests = maintenanceRequests.filter((req) => {
		const matchesSearch = searchTerm
			? req.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			  req.description.toLowerCase().includes(searchTerm.toLowerCase())
			: true;
		const matchesStatus =
			filterStatus && filterStatus !== "all"
				? req.status === filterStatus
				: true;
		const matchesPriority =
			filterPriority && filterPriority !== "all"
				? req.priority === filterPriority
				: true;
		const matchesCategory =
			filterCategory && filterCategory !== "all"
				? req.category === filterCategory
				: true;
		return matchesSearch && matchesStatus && matchesPriority && matchesCategory;
	});

	const [isEditModalOpen, setIsEditModalOpen] = useState(false);
	const [editingRequest, setEditingRequest] =
		useState<MaintenanceRequest | null>(null);
	const [editedData, setEditedData] = useState<{
		title: string;
		description: string;
		category?: string | null;
		priority: "low" | "medium" | "high" | "emergency";
		status: string;
		assignedToId: number | null;
	}>({
		title: "",
		description: "",
		category: null,
		priority: "low",
		status: "open",
		assignedToId: null,
	});

	function openEditModal(request: MaintenanceRequest) {
		setEditingRequest(request);
		setEditedData({
			title: request.title,
			description: request.description,
			category: request.category || null,
			priority: request.priority,
			status: request.status,
			assignedToId: request.assignedToId || null,
		});
		setIsEditModalOpen(true);
	}

	async function saveEdit() {
		if (!editingRequest) return;
		try {
			await api.put(`admin/maintenance/${editingRequest.id}`, editedData);
			setIsEditModalOpen(false);
			setEditingRequest(null);
			setRefreshFlag((f) => !f);
		} catch (error) {}
	}

	useEffect(() => {
		async function fetchMaintenanceRequests() {
			setLoading(true);
			setError(null);
			try {
				const response = await api.get<MaintenanceRequest[]>(
					"admin/maintenance"
				);
				const formattedRequests = response.data.map(
					(request: MaintenanceRequest) => ({
						...request,
						propertyId: request.property?.id ?? null,
						unitId: request.unit?.id ?? null,
					})
				);
				setMaintenanceRequests(formattedRequests);
			} catch (err: any) {
				setError(
					err.response?.data?.message || "Failed to load maintenance requests"
				);
				setMaintenanceRequests([]);
			} finally {
				setLoading(false);
			}
		}
		fetchMaintenanceRequests();
	}, [refreshFlag]);

	const onChange = (field: keyof MaintenanceRequest, value: any) => {
		setEditedData((prev) => ({ ...prev, [field]: value }));
	};

	if (loading) {
		return (
			<div className="flex flex-col justify-center items-center h-64 space-y-4">
				<div className="w-7 h-7 rounded-full animate-spin border-t-2 border-blue-600"></div>
				<p className="text-blue-600 text-sm font-medium animate-pulse">
					Loading...
				</p>
			</div>
		);
	}
	if (error) return <div className="text-red-600">{error}</div>;

	const getStatusColor = (status: string) => {
		switch (status) {
			case "open":
				return "bg-red-100 text-red-800";
			case "in_progress":
				return "bg-yellow-100 text-yellow-800";
			case "completed":
				return "bg-green-100 text-green-800";
			case "cancelled":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getPriorityColor = (priority: string) => {
		switch (priority) {
			case "high":
				return "bg-red-100 text-red-800";
			case "medium":
				return "bg-yellow-100 text-yellow-800";
			case "low":
				return "bg-green-100 text-green-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "open":
				return AlertTriangle;
			case "in_progress":
				return Clock;
			case "completed":
				return CheckCircle;
			default:
				return Clock;
		}
	};

	const getCategoryLabel = (category?: string | null) => {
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
	};

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-lg font-semibold text-gray-900">Maintenance</h1>
						<p className="text-sm text-gray-600">
							Manage maintenance requests and work orders
						</p>
					</div>
					<Button asChild className="border-gray-300 hover:bg-gray-50">
						<Link href="/dashboard/admin/maintenance/new">
							<Plus className="h-4 w-4 mr-2" />
							New Request
						</Link>
					</Button>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<AlertTriangle className="h-5 w-5 text-red-600" />
								<div>
									<p className="text-sm font-semibold">{openRequests.length}</p>
									<p className="text-xs text-gray-600">Open Requests</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<Clock className="h-5 w-5 text-yellow-600" />
								<div>
									<p className="text-sm font-semibold">
										{inProgressRequests.length}
									</p>
									<p className="text-xs text-gray-600">In Progress</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<CheckCircle className="h-5 w-5 text-green-600" />
								<div>
									<p className="text-sm font-semibold">
										{completedRequests.length}
									</p>
									<p className="text-xs text-gray-600">Completed</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<AlertTriangle className="h-5 w-5 text-orange-600" />
								<div>
									<p className="text-sm font-semibold">
										{cancelledRequests.length}
									</p>
									<p className="text-xs text-gray-600">Cancelled</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-3">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search by title, description, or request ID..."
							className="pl-10 h-9 text-sm border-gray-300 focus:border-gray-400"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="h-9 text-sm border-gray-300 hover:bg-gray-50 w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-1" />
									Status: {filterStatus === "all" ? "All" : filterStatus}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Status
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("open")}>
									Open
								</DropdownMenuItem>
								<DropdownMenuItem
									onClick={() => setFilterStatus("in_progress")}
								>
									In Progress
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
									className="h-9 text-sm border-gray-300 hover:bg-gray-50 w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-1" />
									Priority: {filterPriority === "all" ? "All" : filterPriority}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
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

				{/* Maintenance Requests Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-semibold">
							Maintenance Requests
						</CardTitle>
						<CardDescription className="text-sm text-gray-600">
							All maintenance requests with their current status and priority
						</CardDescription>
					</CardHeader>
					<CardContent className="p-0">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-sm font-medium text-gray-700">
										Request-ID
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Title & Description
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Tenant(Req-By)
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Property & Unit
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Category
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Priority
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Status
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Submitted Date
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Assigned To
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700 text-right">
										Actions
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{maintenanceRequests.length === 0 ? (
									<TableRow>
										<TableCell
											colSpan={10}
											className="text-center py-4 text-gray-500"
										>
											No maintenance requests found.
										</TableCell>
									</TableRow>
								) : (
									maintenanceRequests.map((request) => {
										const StatusIcon = getStatusIcon(request.status);

										return (
											<TableRow key={request.id} className="hover:bg-gray-50">
												<TableCell className="text-sm text-gray-900">
													<span className="font-mono">REQ-{request.id}</span>
												</TableCell>
												<TableCell className="text-sm max-w-[150px] sm:max-w-[250px]">
													<p className="font-medium text-gray-900">
														{request.title}
													</p>
													<p className="text-xs text-gray-500 truncate">
														{request.description}
													</p>
												</TableCell>
												<TableCell className="text-sm">
													{request.tenant ? (
														<div className="flex items-center space-x-2">
															<Avatar className="h-8 w-8 border">
																<AvatarImage
																	src={
																		request.tenant.profileImage ||
																		"/images/default-avatar.png"
																	}
																	alt="Tenant Avatar"
																/>
																<AvatarFallback className="bg-gray-100 text-gray-600 font-medium">
																	{(
																		(request.tenant.firstname?.[0] ?? "") +
																		(request.tenant.lastname?.[0] ?? "")
																	).toUpperCase()}
																</AvatarFallback>
															</Avatar>
															<div>
																<div className="text-sm font-semibold text-gray-900 whitespace-nowrap">
																	{request.tenant.firstname}{" "}
																	{request.tenant.lastname}
																</div>
																<div className="text-xs text-gray-600 whitespace-nowrap">
																	ID: {request.tenant.id}
																</div>
															</div>
														</div>
													) : (
														<span className="text-sm text-gray-500">
															No Tenant
														</span>
													)}
												</TableCell>
												<TableCell className="text-sm">
													<div className="text-sm font-semibold text-gray-900 whitespace-nowrap">
														{request.property ? request.property.name : "N/A"}{" "}
														(ID: {request.property?.id ?? "N/A"})
													</div>
													{request.unit && (
														<div className="text-xs text-gray-600 whitespace-nowrap">
															Unit: {request.unit.unitNumber} (ID:{" "}
															{request.unit.id})
														</div>
													)}
												</TableCell>
												<TableCell className="text-sm">
													<Badge variant="outline" className="text-xs">
														{getCategoryLabel(request.category)}
													</Badge>
												</TableCell>
												<TableCell className="text-sm">
													<Badge
														className={`text-xs ${getPriorityColor(
															request.priority
														)}`}
													>
														{request.priority}
													</Badge>
												</TableCell>
												<TableCell className="text-sm">
													<div className="flex items-center space-x-1">
														{StatusIcon && <StatusIcon className="h-4 w-4" />}
														<Badge
															className={`text-xs ${getStatusColor(
																request.status
															)}`}
														>
															{request.status.replace("_", " ")}
														</Badge>
													</div>
												</TableCell>
												<TableCell className="text-sm text-gray-600">
													{request.createdAt &&
													!isNaN(new Date(request.createdAt).getTime())
														? new Date(request.createdAt).toLocaleDateString()
														: "Unspecified"}
												</TableCell>
												<TableCell className="text-sm text-gray-600">
													<span className="truncate max-w-[100px] sm:max-w-[150px]">
														{request.assignedTo
															? `${request.assignedTo.firstname} ${request.assignedTo.lastname}`
															: "Unassigned"}
													</span>
												</TableCell>
												<TableCell className="text-right">
													<div className="flex justify-end space-x-2">
														<Button
															variant="ghost"
															size="sm"
															className="text-blue-600 hover:text-blue-700"
															onClick={() => openEditModal(request)}
														>
															<Edit className="h-4 w-4" />
														</Button>
														<Button
															variant="ghost"
															size="sm"
															className="text-green-600 hover:text-green-700"
															asChild
														>
															<Link
																href={`/dashboard/admin/maintenance/${request.id}`}
															>
																<Eye className="h-4 w-4" />
															</Link>
														</Button>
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

				{/* Edit Modal */}
				{isEditModalOpen && editingRequest && (
					<div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
						<div className="bg-white rounded-lg p-4 w-full max-w-md shadow-lg max-h-[90vh] overflow-auto">
							<h2 className="text-sm font-semibold mb-3">
								Edit Maintenance Request
							</h2>
							<div className="space-y-3">
								<label className="block">
									Title:
									<input
										type="text"
										className="w-full border p-2 rounded text-sm"
										value={editedData.title}
										onChange={(e) =>
											setEditedData({ ...editedData, title: e.target.value })
										}
									/>
								</label>
								<label className="block">
									Description:
									<textarea
										className="w-full border p-2 rounded text-sm resize-none"
										rows={3}
										value={editedData.description}
										onChange={(e) =>
											setEditedData({
												...editedData,
												description: e.target.value,
											})
										}
									/>
								</label>
								<label className="block">
									Category:
									<input
										type="text"
										className="w-full border p-2 rounded text-sm"
										value={editedData.category || ""}
										onChange={(e) =>
											setEditedData({
												...editedData,
												category: e.target.value || null,
											})
										}
									/>
								</label>
								<label className="block">
									Priority:
									<select
										className="w-full border p-2 rounded text-sm"
										value={editedData.priority}
										onChange={(e) =>
											setEditedData({
												...editedData,
												priority: e.target.value as any,
											})
										}
									>
										<option value="low">Low</option>
										<option value="medium">Medium</option>
										<option value="high">High</option>
										<option value="emergency">Emergency</option>
									</select>
								</label>
								<label className="block">
									Status:
									<select
										className="w-full border p-2 rounded text-sm"
										value={editedData.status}
										onChange={(e) =>
											setEditedData({
												...editedData,
												status: e.target.value as any,
											})
										}
									>
										<option value="open">Open</option>
										<option value="in_progress">In Progress</option>
										<option value="completed">Completed</option>
										<option value="cancelled">Cancelled</option>
									</select>
								</label>
								<label className="block">
									Assigned To (User ID):
									<input
										type="number"
										className="w-full border p-2 rounded text-sm"
										value={editedData.assignedToId ?? ""}
										onChange={(e) =>
											setEditedData({
												...editedData,
												assignedToId: Number(e.target.value) || null,
											})
										}
									/>
								</label>
							</div>
							<div className="flex justify-end space-x-2 mt-4">
								<button
									onClick={() => setIsEditModalOpen(false)}
									className="px-3 py-1 rounded bg-gray-300 hover:bg-gray-400 text-sm"
								>
									Cancel
								</button>
								<button
									onClick={() => {
										saveEdit()
											.then(() => {
												toast({
													title: "Success",
													description:
														"Maintenance request updated successfully!",
													variant: "default",
												});
												setIsEditModalOpen(false);
											})
											.catch(() => {
												toast({
													title: "Error",
													description: "Failed to update maintenance request.",
													variant: "destructive",
												});
											});
									}}
									className="px-3 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 text-sm"
								>
									Save
								</button>
							</div>
						</div>
					</div>
				)}

				{/* Empty State */}
				{filteredRequests.length === 0 && (
					<Card className="border border-gray-200 text-center p-6">
						<CardContent>
							<Wrench className="h-10 w-10 text-gray-400 mx-auto mb-3" />
							<h3 className="text-sm font-medium text-gray-900">
								No maintenance requests found
							</h3>
							<p className="text-xs text-gray-600">
								{searchTerm ||
								filterStatus !== "all" ||
								filterPriority !== "all" ||
								filterCategory !== "all"
									? "Try adjusting your search or filter criteria."
									: "No maintenance requests have been submitted yet."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
