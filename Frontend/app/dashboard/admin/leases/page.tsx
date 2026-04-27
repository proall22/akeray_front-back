"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Search,
	Filter,
	Eye,
	Edit,
	Download,
	Calendar,
	Building,
	Clock,
	User,
	Plus,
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
import { useParams } from "next/navigation";
import api from "@/lib/api";

interface Lease {
	id: number;
	tenant: {
		id: string;
		profileImage?: string;
		firstname?: string;
		lastname?: string;
	};
	property: { id: number; name: string; avatar?: string };
	unit: { id: number; name: string; monthlyRent?: number };
	startDate: string;
	endDate: string;
	rentAmount: number;
	monthlyRent?: number;
	status: LeaseStatus;
}

type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";

export default function AdminLeasesPage() {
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

	const params = useParams();
	const adminId = params.adminId;

	useEffect(() => {
		const fetchLeases = async () => {
			try {
				setLoading(true);
				const response = await api.get<Lease[]>("admin/leases");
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
				return "bg-green-100 text-green-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "expired":
				return "bg-red-100 text-red-800";
			case "terminated":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-200 text-gray-600";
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
			default:
				return status;
		}
	};

	const filteredLeases = leases.filter((lease) => {
		const matchesSearch =
			!searchTerm || lease.id.toString().includes(searchTerm);
		const matchesStatus =
			filterStatus === "all" || lease.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	const activeLeases = filteredLeases.filter(
		(l) => l.status === "active"
	).length;
	const expiringLeases = filteredLeases.filter(
		(l) => l.status === "expiring"
	).length;
	const totalMonthly = filteredLeases.reduce(
		(sum, lease) => sum + (Number(lease.rentAmount) || 0),
		0
	);

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-lg font-semibold text-gray-900">Leases</h1>
						<p className="text-sm text-gray-600">
							Manage all rental lease agreements
						</p>
					</div>
					<Button asChild className="border-gray-300 hover:bg-gray-50">
						<Link href="/dashboard/admin/leases/new">
							<Plus className="h-4 w-4 mr-2" />
							New Lease
						</Link>
					</Button>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<FileText className="h-5 w-5 text-green-600" />
								<div>
									<p className="text-sm font-semibold">{activeLeases}</p>
									<p className="text-xs text-gray-600">Active Leases</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<Clock className="h-5 w-5 text-yellow-600" />
								<div>
									<p className="text-sm font-semibold">{expiringLeases}</p>
									<p className="text-xs text-gray-600">Expiring Soon</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<Building className="h-5 w-5 text-blue-600" />
								<div>
									<p className="text-sm font-semibold">
										{totalMonthly.toLocaleString()} ETB
									</p>
									<p className="text-xs text-gray-600">Total Monthly Rent</p>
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
							placeholder="Search by tenant, property, or lease ID..."
							className="pl-10 h-9 text-sm border-gray-300 focus:border-gray-400"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								variant="outline"
								className="h-9 text-sm border-gray-300 hover:bg-gray-50 w-full sm:w-auto"
							>
								<Filter className="h-4 w-4 mr-1" />
								Status:{" "}
								{filterStatus === "all" ? "All" : getStatusLabel(filterStatus)}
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
								Expiring
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => setFilterStatus("expired")}>
								Expired
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>

				{/* Leases Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-semibold">
							Lease Records
						</CardTitle>
						<CardDescription className="text-sm text-gray-600">
							Complete list of all rental leases and their status
						</CardDescription>
					</CardHeader>
					<CardContent className="p-0">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-sm font-medium text-gray-700">
										Lease ID
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Tenant
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Property & Unit
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Start Date
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										End Date
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Monthly Rent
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
								{filteredLeases.map((lease) => (
									<TableRow key={lease.id} className="hover:bg-gray-50">
										<TableCell className="text-sm text-gray-900">
											<span className="font-mono">{lease.id}</span>
										</TableCell>
										<TableCell className="text-sm">
											<div className="flex items-center space-x-2">
												<Avatar className="h-8 w-8 border">
													<AvatarImage
														src={
															lease.tenant.profileImage || "/placeholder.svg"
														}
													/>
													<AvatarFallback className="bg-gray-100 text-gray-600 font-medium">
														{[lease.tenant.firstname, lease.tenant.lastname]
															.filter(
																(name): name is string =>
																	typeof name === "string"
															)
															.map((n) => n[0])
															.join("")
															.toUpperCase()}
													</AvatarFallback>
												</Avatar>
												<span className="font-medium text-gray-900 truncate max-w-[100px] sm:max-w-[150px]">
													{lease.tenant.firstname} {lease.tenant.lastname}
													<br />
													ID: {lease.tenant?.id ?? "N/A"}
												</span>
											</div>
										</TableCell>
										<TableCell className="text-sm">
											<div>
												<p className="font-medium text-gray-900 truncate max-w-[100px] sm:max-w-[150px]">
													{lease.property.name}
												</p>
												<p className="text-xs text-gray-500 truncate max-w-[100px] sm:max-w-[150px]">
													Unit ID:{" "}
													{lease.unit ? lease.unit.id : "Standalone Property"}
												</p>
											</div>
										</TableCell>
										<TableCell className="text-sm text-gray-600">
											{new Date(lease.startDate).toLocaleDateString()}
										</TableCell>
										<TableCell className="text-sm text-gray-600">
											{new Date(lease.endDate).toLocaleDateString()}
										</TableCell>
										<TableCell className="text-sm text-gray-900">
											<span className="font-semibold truncate max-w-[100px] sm:max-w-[150px]">
												{(
													lease.unit?.monthlyRent ||
													lease.rentAmount ||
													0
												).toLocaleString()}{" "}
												ETB
											</span>
										</TableCell>
										<TableCell className="text-sm">
											<Badge className={getStatusColor(lease.status)}>
												{getStatusLabel(lease.status)}
											</Badge>
										</TableCell>
										<TableCell className="text-right">
											<div className="flex justify-end space-x-2">
												<Button
													variant="ghost"
													size="sm"
													className="text-blue-600 hover:text-blue-700"
													asChild
												>
													<Link href={`/dashboard/admin/leases/${lease.id}`}>
														<Eye className="h-4 w-4" />
													</Link>
												</Button>
												<Button
													variant="ghost"
													size="sm"
													className="text-green-600 hover:text-green-700"
													asChild
												>
													<Link
														href={`/dashboard/admin/leases/${lease.id}/edit`}
													>
														<Edit className="h-4 w-4" />
													</Link>
												</Button>
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				</Card>

				{/* Empty State */}
				{filteredLeases.length === 0 && (
					<Card className="border border-gray-200 text-center p-6">
						<CardContent>
							<FileText className="h-10 w-10 text-gray-400 mx-auto mb-3" />
							<h3 className="text-sm font-medium text-gray-900">
								No leases found
							</h3>
							<p className="text-xs text-gray-600">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "Get started by adding your first lease."}
							</p>
							{!searchTerm && filterStatus === "all" && (
								<Button asChild className="mt-4">
									<Link href="/dashboard/admin/leases/new">
										<Plus className="h-4 w-4 mr-2" />
										New Lease
									</Link>
								</Button>
							)}
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
