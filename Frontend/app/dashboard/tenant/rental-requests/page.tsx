"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Search,
	Filter,
	Eye,
	Clock,
	CheckCircle,
	AlertCircle,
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
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DashboardLayout from "@/components/dashboard-layout";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

interface RentalRequest {
	id: string;
	property: string;
	unit: string;
	monthlyRent: number;
	submittedDate: string;
	status: "pending" | "approved" | "rejected" | string;
	leaseType: string;
	moveInDate: string;
	response?: string | null;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function RentalRequestsPage() {
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [rentalRequests, setRentalRequests] = useState<RentalRequest[]>([]);
	const { toast } = useToast();

	useEffect(() => {
		async function fetchRentalRequests() {
			try {
				setLoading(true);
				setError(null);
				const response = await api.get<RentalRequest[]>("/rental-requests");
				setRentalRequests(response.data);
			} catch (err: any) {
				setError(
					err.response?.data?.message || "Failed to fetch rental requests."
				);
			} finally {
				setLoading(false);
			}
		}
		fetchRentalRequests();
	}, []);

	const filteredRequests = rentalRequests.filter((request) => {
		const matchesSearch =
			request.property.toLowerCase().includes(searchTerm.toLowerCase()) ||
			request.unit.toLowerCase().includes(searchTerm.toLowerCase()) ||
			request.id.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus =
			filterStatus === "all" || request.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	const getStatusColor = (status: string) => {
		switch (status) {
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "approved":
				return "bg-emerald-100 text-emerald-800";
			case "rejected":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "pending":
				return Clock;
			case "approved":
				return CheckCircle;
			case "rejected":
				return AlertCircle;
			default:
				return Clock;
		}
	};

	function showSubmissionToast(unitNumber: string) {
		toast({
			title: "Rental Request Submitted!",
			description: `Your request for Unit ${unitNumber} has been submitted successfully. You'll receive updates via SMS and email.`,
		});
	}

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading rental requests...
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
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								My Rental Requests
							</h1>
							<p className="text-sm text-gray-600">
								Track your rental applications and their status
							</p>
							<p className="text-xs text-gray-500">
								View responses from property owners and next steps
							</p>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-700">
										Pending Requests
									</p>
									<p className="text-lg font-semibold text-gray-900">
										{
											filteredRequests.filter((r) => r.status === "pending")
												.length
										}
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
									<p className="text-sm font-medium text-gray-700">Approved</p>
									<p className="text-lg font-semibold text-gray-900">
										{
											filteredRequests.filter((r) => r.status === "approved")
												.length
										}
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
									<p className="text-sm font-medium text-gray-700">Rejected</p>
									<p className="text-lg font-semibold text-gray-900">
										{
											filteredRequests.filter((r) => r.status === "rejected")
												.length
										}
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
							<DropdownMenuItem onClick={() => setFilterStatus("pending")}>
								Pending
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => setFilterStatus("approved")}>
								Approved
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => setFilterStatus("rejected")}>
								Rejected
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>

				{/* Requests Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base">Rental Request History</CardTitle>
						<CardDescription>
							All your rental applications and their current status
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-sm">ID</TableHead>
									<TableHead className="text-sm">Property</TableHead>
									<TableHead className="text-sm">Unit</TableHead>
									<TableHead className="text-sm">Monthly Rent</TableHead>
									<TableHead className="text-sm">Request Date</TableHead>
									<TableHead className="text-sm">Status</TableHead>
									<TableHead className="text-sm">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredRequests.length === 0 ? (
									<TableRow>
										<TableCell
											colSpan={7}
											className="text-center py-8 text-sm text-gray-500"
										>
											No rental requests found.
										</TableCell>
									</TableRow>
								) : (
									filteredRequests.map((request) => {
										const StatusIcon = getStatusIcon(request.status);
										return (
											<TableRow key={request.id}>
												<TableCell className="text-sm truncate max-w-[100px]">
													{request.id}
												</TableCell>
												<TableCell className="text-sm truncate max-w-[150px]">
													{request.property}
												</TableCell>
												<TableCell className="text-sm">
													{request.unit}
												</TableCell>
												<TableCell className="text-sm truncate max-w-[120px]">
													{formatCurrency(request.monthlyRent)}
												</TableCell>
												<TableCell className="text-sm">
													{new Date(request.submittedDate).toLocaleDateString(
														"en-US",
														{
															year: "numeric",
															month: "short",
															day: "numeric",
														}
													)}
												</TableCell>
												<TableCell>
													<Badge
														className={`inline-flex items-center gap-1 px-2 py-1 text-sm ${getStatusColor(
															request.status
														)}`}
													>
														<StatusIcon className="h-4 w-4" />
														{request.status.charAt(0).toUpperCase() +
															request.status.slice(1)}
													</Badge>
												</TableCell>
												<TableCell>
													<DropdownMenu>
														<DropdownMenuTrigger asChild>
															<Button
																variant="outline"
																size="sm"
																className="border-gray-300 hover:bg-gray-50"
																aria-label="View request details"
															>
																<Eye className="h-4 w-4" />
															</Button>
														</DropdownMenuTrigger>
														<DropdownMenuContent align="end">
															<DropdownMenuLabel>
																Request Actions
															</DropdownMenuLabel>
															<DropdownMenuSeparator />
															<DropdownMenuItem
																onClick={() => {
																	toast({
																		title: "Viewing Details",
																		description: `Details for request ${request.id}`,
																	});
																}}
															>
																View Details
															</DropdownMenuItem>
														</DropdownMenuContent>
													</DropdownMenu>
												</TableCell>
											</TableRow>
										);
									})
								)}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
