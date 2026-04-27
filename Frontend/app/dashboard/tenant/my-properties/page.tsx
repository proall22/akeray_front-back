"use client";

import { useEffect, useState } from "react";
import {
	Building,
	Search,
	Eye,
	Calendar,
	DollarSign,
	Wrench,
	FileText,
	Phone,
	Mail,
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
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import api from "@/lib/api";

interface Property {
	id: number;
	name: string;
	address: string;
	unit: string;
	monthlyRent: number;
	leaseStart: string;
	leaseEnd: string;
	status: string;
	totalUnits: number;
	daysRemaining: number;
	paymentStatus: string;
	maintenanceRequests: number;
	image: string;
	owner?: Owner;
}

interface Owner {
	firstname: string;
	lastname: string;
	phone?: string;
	email?: string;
	avatar?: string;
}

interface MaintenanceRequest {
	id: string;
	title: string;
	status: "open" | "pending" | "completed" | "cancelled";
}

interface Lease {
	id: string;
	startDate: string;
	endDate: string;
	status: string;
	tenant: {
		id: number;
		firstname: string;
		lastname: string;
		email: string;
		phone: string;
	};
	property: {
		id: number;
		name: string;
		address: string;
		totalUnits: number;
		monthlyRent: number;
	};
	unit: { id: number; unitNumber: string; monthlyRent: number };
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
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

function getPaymentStatusColor(status: string) {
	switch (status) {
		case "current":
			return "bg-emerald-100 text-emerald-800";
		case "due":
			return "bg-yellow-100 text-yellow-800";
		case "overdue":
			return "bg-red-100 text-red-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

export default function MyPropertiesPage() {
	const [properties, setProperties] = useState<Property[]>([]);
	const [maintenanceRequests, setMaintenanceRequests] = useState<
		MaintenanceRequest[]
	>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [leasesByProperty, setLeasesByProperty] = useState<
		Record<number, Lease>
	>({});
	const [ownerData, setOwnerData] = useState<Owner | null>(null);
	const { tenantId } = useParams();
	const router = useRouter();

	useEffect(() => {
		async function fetchData() {
			setIsLoading(true);
			setError("");

			try {
				// Fetch properties
				const propertiesRes = await api.get<Property[]>(
					"/tenant/my-properties"
				);
				const propertiesData = Array.isArray(propertiesRes.data)
					? propertiesRes.data
					: [];
				setProperties(propertiesData);

				// Fetch maintenance requests
				const maintenanceRes = await api.get<MaintenanceRequest[]>(
					"tenant/maintenance"
				);
				setMaintenanceRequests(maintenanceRes.data);

				// Fetch leases and owners
				const leaseRes = await api.get<Lease[]>("/tenant/leases");
				if (!leaseRes.data || leaseRes.data.length === 0) {
					setError("No lease found for this tenant.");
					setLeasesByProperty({});
					setOwnerData(null);
					return;
				}

				const leaseMap = leaseRes.data.reduce((acc, lease) => {
					const propertyId = lease.property.id;
					if (propertyId) acc[propertyId] = lease;
					return acc;
				}, {} as Record<number, Lease>);
				setLeasesByProperty(leaseMap);

				const firstLease = leaseRes.data[0];
				const ownerId = firstLease.property.ownerId;
				if (ownerId) {
					const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);
					setOwnerData(ownerRes.data);
				}
			} catch (err: any) {
				setError(err?.response?.data?.message || "Failed to load data.");
			} finally {
				setIsLoading(false);
			}
		}

		fetchData();
	}, []);

	const filteredProperties = properties.filter((property) => {
		const search = searchTerm?.toLowerCase() ?? "";
		const matchesSearch =
			(property.name?.toLowerCase() ?? "").includes(search) ||
			(property.address?.toLowerCase() ?? "").includes(search) ||
			(property.unit?.toLowerCase() ?? "").includes(search);
		return matchesSearch;
	});

	const getLeaseProgress = (startDate: string, endDate: string) => {
		const start = new Date(startDate).getTime();
		const end = new Date(endDate).getTime();
		const now = new Date().getTime();
		const progress = ((now - start) / (end - start)) * 100;
		return Math.min(Math.max(progress, 0), 100);
	};

	const totalRent = properties.reduce(
		(sum, property) => sum + (property?.monthlyRent || 0),
		0
	);
	const activeLeases = filteredProperties.filter(
		(p) => p.status === "active"
	).length;
	const pendingMaintenance = maintenanceRequests.filter(
		(req) => req.status === "pending" || req.status === "open"
	).length;

	if (isLoading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading properties...</p>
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
								My Rented Properties
							</h1>
							<p className="text-sm text-gray-600">
								Manage all your current rental properties
							</p>
							<p className="text-xs text-gray-500">
								View lease details, payments, and maintenance for each property
							</p>
						</div>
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
										Active Leases
									</p>
									<p className="text-lg font-medium text-gray-900">
										{activeLeases}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<Building className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">
										Total Monthly Rent
									</p>
									<p className="text-lg font-medium text-gray-900 truncate max-w-[140px]">
										{formatCurrency(totalRent)}
									</p>
								</div>
								<div className="p-2 rounded-full bg-blue-50">
									<DollarSign className="h-6 w-6 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">
										Maintenance Requests
									</p>
									<p className="text-lg font-medium text-gray-900">
										{pendingMaintenance}
									</p>
								</div>
								<div className="p-2 rounded-full bg-purple-50">
									<Wrench className="h-6 w-6 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search */}
				<div className="flex flex-col gap-2">
					<div className="relative flex-1">
						<Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search by property name, unit, or address..."
							className="pl-8 border-gray-300 focus:border-emerald-500 bg-gray-50 text-xs"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
				</div>

				{/* Properties Grid */}
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
					{filteredProperties.map((property) => {
						const lease = leasesByProperty?.[property.id];
						const unitNumber = lease?.unit?.unitNumber ?? "N/A";
						const startDate = lease?.startDate;
						const endDate = lease?.endDate;
						const daysUntilExpiry = endDate
							? Math.ceil(
									(new Date(endDate).getTime() - Date.now()) /
										(1000 * 60 * 60 * 24)
							  )
							: null;

						return (
							<Card
								key={property.id}
								className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full"
							>
								<div className="relative">
									<img
										src={
											property.image
												? `http://localhost:5000${property.image}`
												: "/default.jpg"
										}
										alt={property.name}
										className="w-full h-32 object-cover rounded-t-lg"
										onError={(e) => (e.currentTarget.src = "/default.jpg")}
									/>
									<Badge
										className={`absolute top-2 left-2 ${getStatusColor(
											property.status
										)} text-xs`}
									>
										{property.status}
									</Badge>
									<Badge
										className={`absolute top-2 right-2 ${getPaymentStatusColor(
											property.paymentStatus
										)} text-xs`}
									>
										{property.paymentStatus}
									</Badge>
								</div>
								<CardHeader className="p-2">
									<CardTitle className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
										{property.name}
									</CardTitle>
									<CardDescription className="text-xs text-gray-600 flex items-center">
										<Building className="h-4 w-4 mr-1" />
										Unit {unitNumber} • {property.address}
									</CardDescription>
								</CardHeader>
								<CardContent className="p-2 space-y-2">
									{/* Lease Progress */}
									{startDate && endDate ? (
										<div className="space-y-1">
											<div className="flex justify-between items-center">
												<span className="text-xs font-medium text-gray-600">
													Lease Progress
												</span>
												<span className="text-xs text-gray-600">
													{daysUntilExpiry !== null
														? `${daysUntilExpiry} days remaining`
														: "N/A"}
												</span>
											</div>
											<Progress
												value={getLeaseProgress(startDate, endDate)}
												className="h-1.5"
											/>
											<div className="flex justify-between text-xs text-gray-500">
												<span className="truncate max-w-[100px]">
													{new Date(startDate).toLocaleDateString()}
												</span>
												<span className="truncate max-w-[100px]">
													{new Date(endDate).toLocaleDateString()}
												</span>
											</div>
										</div>
									) : (
										<div className="flex flex-col justify-center items-center p-2 bg-gray-50 rounded-lg">
											<Calendar className="h-5 w-5 text-gray-400 mb-1" />
											<p className="text-xs text-gray-600">
												No lease information available
											</p>
										</div>
									)}

									{/* Financial Info */}
									<div className="grid grid-cols-2 gap-2">
										<div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100">
											<DollarSign className="h-4 w-4 text-emerald-600 mx-auto mb-1" />
											<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
												{formatCurrency(lease?.unit?.monthlyRent)}
											</p>
											<p className="text-xs text-gray-600">Monthly Rent</p>
										</div>
										<div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
											<Calendar className="h-4 w-4 text-blue-600 mx-auto mb-1" />
											<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
												{endDate
													? new Date(endDate).toLocaleDateString()
													: "N/A"}
											</p>
											<p className="text-xs text-gray-600">Next Payment</p>
										</div>
									</div>

									{/* Landlord Info */}
									{property.owner ? (
										<div className="p-2 rounded-lg bg-gray-50 border border-gray-100 flex items-center space-x-2">
											<Avatar className="h-8 w-8 flex-shrink-0 ring-2 ring-gray-200">
												<AvatarImage
													src={property.owner.avatar}
													alt={`${property.owner.firstname} ${property.owner.lastname}`}
												/>
												<AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
													{property.owner.firstname
														? property.owner.firstname.charAt(0) +
														  (property.owner.lastname
																? property.owner.lastname.charAt(0)
																: "")
														: "PO"}
												</AvatarFallback>
											</Avatar>
											<div className="flex-1">
												<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
													{`${property.owner.firstname} ${property.owner.lastname}`.trim()}
												</p>
												<p className="text-xs text-gray-600">Property Owner</p>
											</div>
											<div className="flex space-x-1">
												{property.owner.phone && (
													<Button
														variant="ghost"
														size="sm"
														className="p-1 text-xs"
													>
														<Phone className="h-4 w-4 text-gray-600" />
													</Button>
												)}
												{property.owner.email && (
													<Button
														variant="ghost"
														size="sm"
														className="p-1 text-xs"
													>
														<Mail className="h-4 w-4 text-gray-600" />
													</Button>
												)}
											</div>
										</div>
									) : (
										<div className="p-2 rounded-lg bg-gray-50 border border-gray-100">
											<Building className="h-5 w-5 text-gray-400 mx-auto mb-1" />
											<p className="text-xs text-gray-600">
												No landlord information available
											</p>
										</div>
									)}

									{/* Quick Actions */}
									<div className="grid grid-cols-3 gap-2">
										<Button
											variant="outline"
											size="sm"
											className="flex-col h-auto border-gray-300 hover:bg-emerald-50 text-xs"
											asChild
										>
											<Link href={`/dashboard/tenant/payments`}>
												<DollarSign className="h-4 w-4 mb-1" />
												Payments
											</Link>
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="flex-col h-auto border-gray-300 hover:bg-purple-50 text-xs relative"
											asChild
										>
											<Link href={`/dashboard/tenant/maintenance`}>
												<Wrench className="h-4 w-4 mb-1" />
												Maintenance
												{property.maintenanceRequests > 0 && (
													<Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-white text-xs flex items-center justify-center">
														{property.maintenanceRequests}
													</Badge>
												)}
											</Link>
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="flex-col h-auto border-gray-300 hover:bg-blue-50 text-xs"
											asChild
										>
											<Link href={`/dashboard/tenant/lease`}>
												<FileText className="h-4 w-4 mb-1" />
												Lease
											</Link>
										</Button>
									</div>

									<Button
										variant="outline"
										className="w-full border-gray-300 hover:bg-gray-50 text-xs"
										onClick={() =>
											router.push(
												`/dashboard/tenant/my-properties/${property.id}`
											)
										}
									>
										<Eye className="h-4 w-4 mr-1" />
										View Full Details
									</Button>
								</CardContent>
							</Card>
						);
					})}
				</div>

				{/* Empty State */}
				{filteredProperties.length === 0 && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="text-center py-8">
							<Building className="h-10 w-10 text-gray-400 mx-auto mb-2" />
							<p className="text-sm font-medium text-gray-900 mb-1">
								No rented properties found
							</p>
							<p className="text-xs text-gray-600 mb-2">
								{searchTerm
									? "Try adjusting your search criteria."
									: "You don't have any active rental properties yet."}
							</p>
							<Button
								asChild
								className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
							>
								<Link href={`/dashboard/tenant/properties`}>
									Browse Available Properties
								</Link>
							</Button>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
