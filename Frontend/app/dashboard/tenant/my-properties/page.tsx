"use client";

import { useEffect, useState } from "react";
import axios from "axios";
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
	MapPin,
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
import { Progress } from "@/components/ui/progress";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import api from "@/lib/api";

interface Property {
	id: number;
	property: string;
	unit: string;
	name: string;
	address: string;
	monthlyRent: number;
	leaseStart: string;
	leaseEnd: string;
	status: string;
	totalUnits: number;
	daysRemaining: number;
	paymentStatus: string;
	occupiedUnits: number;
	monthlyRevenue: number;
	lastPayment: string;
	//nextPayment: string;
	maintenanceRequests: number;
	image: string;
	images: string[];
	owner?: Owner;
	
}
interface Owner {
	firstname: string;
	lastname: string;
	avatar?: string;
	phone?: string;
	email?: string;
	company?: string;
}


interface MaintenanceRequest {
	id: string;
	title: string;
	description: string;
	status: "open" | "pending" | "completed" | "cancelled";
	property?: { id: string };
	unit?: { id: string };
}
type Lease = {
  id: string;
  startDate: string;
  endDate: string;
  rentAmount: string;
  status: string;
  noticePeriod: string;
  tenant: {
    id:number;
    firstname: string;
    lastname: string;
    email: string;
    phone: string;
    avatar:string;
    profileImage:string
    
  };
  property: {
    id: number;
    name: string;
    address: string;
    city: string;
    images: string[];
    ownerId?:number;
    totalUnits:number;
    monthlyRent:number;
    deposit: number;
  };
  unit: {
    id: number;
    unitNumber: string;
    monthlyRent: number;
    deposit: number;
  };
};
function formatCurrency(value: number): { short: string; full: string } {
	const full = value.toLocaleString("en-US", { minimumFractionDigits: 0 });
	if (value === 0) return { short: "0 ETB", full: "0 ETB" };
	if (value >= 1e9)
		return { short: `${(value / 1e9).toFixed(1)}B ETB`, full: `${full} ETB` };
	if (value >= 1e6)
		return { short: `${(value / 1e6).toFixed(1)}M ETB`, full: `${full} ETB` };
	if (value >= 1e3)
		return { short: `${(value / 1e3).toFixed(1)}K ETB`, full: `${full} ETB` };
	return { short: `${full} ETB`, full: `${full} ETB` };
}

export default function MyPropertiesPage() {
	const [properties, setProperties] = useState<Property[]>([]);
	const [maintenanceRequests, setMaintenanceRequests] = useState<
		MaintenanceRequest[]
	>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);
	const backendUrl = "http://localhost:5000";
const [leasesByProperty, setLeasesByProperty] = useState<Record<number, Lease>>({});
		  const [ownerData, setOwnerData] = useState<Owner | null>(null);  
	const { tenantId } = useParams();
	 const [refreshFlag, setRefreshFlag] = useState(false);
	const router = useRouter();

	useEffect(() => {
		const fetchProperties = async () => {
			setLoading(true);
			setError(null);

			try {
				const response = await api.get<Property[]>("/tenant/my-properties");
				const data = Array.isArray(response.data) ? response.data : [];
				setProperties(data);
			} catch (e: unknown) {
				const message =
					typeof e === "object" &&
					e !== null &&
					"response" in e &&
					typeof (e as any).response === "object"
						? (e as any).response?.data?.message ?? "Failed to load properties"
						: "Failed to load properties";
				setError(message);
			} finally {
				setLoading(false);
			}
		};

		fetchProperties();
	}, []);

useEffect(() => {
  async function fetchMaintenanceRequests() {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get<MaintenanceRequest[]>('tenant/maintenance');

      const formattedRequests = response.data.map((request: MaintenanceRequest) => ({
        ...request,
        propertyId: request.property?.id ?? null,
        unitId: request.unit?.id ?? null,
      }));

      setMaintenanceRequests(formattedRequests);
    } catch (err: any) {
      console.error('Fetch failed:', err);
      setError(err.response?.data?.message || 'Failed to load maintenance requests');
      setMaintenanceRequests([]);
    } finally {
      setLoading(false);
    }
  }

  fetchMaintenanceRequests();
}, [refreshFlag]);

 
useEffect(() => {
  async function fetchLeasesAndOwners() {
    setLoading(true);
    setError(null);

    try {
      const leaseRes = await api.get<Lease[]>("/tenant/leases");

      if (!leaseRes.data || leaseRes.data.length === 0) {
        setError("No lease found for this tenant.");
        setLeasesByProperty({});
        setOwnerData(null);
        return;
      }

      // Build a map of leases by property ID
      const leaseMap = leaseRes.data.reduce((acc, lease) => {
        const propertyId = lease.property.id;
        if (propertyId) acc[propertyId] = lease;
        return acc;
      }, {} as Record<number, Lease>);

      setLeasesByProperty(leaseMap);

      // Optional: Fetch owner of the first lease (if needed)
      const firstLease = leaseRes.data[0];
      const ownerId = firstLease.property.ownerId;
      if (ownerId) {
        const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);
        setOwnerData(ownerRes.data);
      }

    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch lease data");
      setLeasesByProperty({});
    } finally {
      setLoading(false);
    }
  }

  fetchLeasesAndOwners();
}, []);

	const filteredProperties = properties.filter((property) => {
		const search = searchTerm?.toLowerCase() ?? "";
		const matchesSearch =
			(property.property?.toLowerCase() ?? "").includes(search) ||
			(property.address?.toLowerCase() ?? "").includes(search) ||
			(property.unit?.toLowerCase() ?? "").includes(search);
		const matchesStatus =
			filterStatus === "all" || property.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	function getOccupancyRate(
		occupiedUnits?: number,
		totalUnits?: number
	): number {
		if (
			typeof occupiedUnits !== "number" ||
			typeof totalUnits !== "number" ||
			totalUnits === 0
		) {
			return 0;
		}
		return Math.round((occupiedUnits / totalUnits) * 100);
	}

	const getStatusColor = (status: string) => {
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
	};

	const getPaymentStatusColor = (status: string) => {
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
	};

	const handleView = (id: string) => {
		router.push(`/dashboard/tenant/my-properties/${id}`);
	};

	const getLeaseProgress = (startDate: string, endDate: string) => {
		const start = new Date(startDate).getTime();
		const end = new Date(endDate).getTime();
		const now = new Date().getTime();
		const progress = ((now - start) / (end - start)) * 100;
		return Math.min(Math.max(progress, 0), 100);
	};

	const totalRent = properties.reduce(
		(sum, property) => sum + (property.monthlyRent || 0),
		0
	);
	const activeLeases = filteredProperties.filter(
		(p) => p.status === "active"
	).length;


	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-64 space-y-4">
					<div className="w-7 h-7 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
						<div className="w-full h-full bg-white rounded-full m-1"></div>
					</div>
					<p className="text-blue-600 text-sm font-medium animate-pulse">
						<span className="animate-bounce">...</span>
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-64 space-y-4">
					<Building className="h-12 w-12 text-gray-400" />
					<h3 className="text-lg font-medium text-gray-900">Error</h3>
					<p className="text-red-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								My Rented Properties
							</h1>
							<p className="text-lg text-gray-600">
								Manage all your current rental properties
							</p>
							<p className="text-sm text-gray-500">
								View lease details, payments, and maintenance for each property
							</p>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Active Leases
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{activeLeases}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Building className="h-8 w-8 text-emerald-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Monthly Rent
										</p>
										{totalRent > 0 ? (
											<TooltipProvider>
												<Tooltip>
													<TooltipTrigger asChild>
														<p className="text-3xl font-bold text-gray-900">
															{formatCurrency(totalRent).short}
														</p>
													</TooltipTrigger>
													<TooltipContent>
														<p>{formatCurrency(totalRent).full}</p>
													</TooltipContent>
												</Tooltip>
											</TooltipProvider>
										) : (
											<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
												<DollarSign className="h-8 w-8 text-gray-400 mb-1" />
												<p className="text-gray-500 text-sm">
													No rental information available
												</p>
											</div>
										)}
									</div>
									<div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<DollarSign className="h-8 w-8 text-blue-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-purple-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Maintenance Requests
										</p>
										{maintenanceRequests.length >= 0 ? (
											<>
												<p className="text-3xl font-bold text-gray-900">
													{
														maintenanceRequests.filter(
															(req) =>
																req.status === "pending" ||
																req.status === "open"
														).length
													}
												</p>
												<div className="flex space-x-2">
													{["open", "pending"].map((status) => {
														const count = maintenanceRequests.filter(
															(r) => r.status === status
														).length;
														if (count === 0) return null;
														return (
															<span
																key={status}
																className={`px-3 py-1 text-xs rounded-full font-medium ${getStatusColor(
																	status
																)}`}
															>
																{status.charAt(0).toUpperCase() +
																	status.slice(1)}{" "}
																({count})
															</span>
														);
													})}
												</div>
											</>
										) : (
											<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
												<Wrench className="h-8 w-8 text-gray-400 mb-1" />
												<p className="text-gray-500 text-sm">
													No maintenance requests available
												</p>
											</div>
										)}
									</div>
									<div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Wrench className="h-8 w-8 text-purple-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Search and Filter */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750"
					style={{ animationFillMode: "forwards" }}
				>
					<div className="flex flex-col sm:flex-row gap-4">
						<div className="relative flex-1">
							<Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
							<Input
								placeholder="Search by property name, unit, or address..."
								className="pl-10"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
					</div>
				</div>

				{/* Properties Grid */}
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
  {filteredProperties.map((property, index) => {
    const lease = leasesByProperty?.[property.id];
    const unitNumber = lease?.unit?.unitNumber ?? "N/A";
    const startDate = lease?.startDate;
    const endDate = lease?.endDate;
    const daysUntilExpiry = endDate
      ? Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null;

    return (
      <div
        key={property.id}
        className="animate-in fade-in slide-in-from-bottom-4 duration-700"
        style={{
          animationDelay: `${index * 200 + 900}ms`,
          animationFillMode: "forwards",
        }}
      >
<Card className="hover:shadow-xl transition-all duration-500 group cursor-pointer transform hover:scale-105 bg-white/90 backdrop-blur-sm">
								<div className="relative">
									<img
										src={
											property.images?.length
												? `${backendUrl}${property.images[0]}`
												: "/default.jpg"
										}
										alt={property.property}
										className="w-full h-48 object-cover rounded-t-lg"
										onError={(e) => {
											(e.currentTarget as HTMLImageElement).src =
												"/default.jpg";
										}}
									/>
									<Badge
										className={`absolute top-3 left-3 ${getStatusColor(
											property.status
										)}`}
									>
										{property.status}
									</Badge>
									<Badge
										className={`absolute top-3 right-3 ${getPaymentStatusColor(
											property.paymentStatus
										)}`}
									>
										{property.paymentStatus}
									</Badge>
								</div>

								<CardHeader className="pb-3">
									<div className="flex items-start justify-between">
										<div className="flex-1">
											<CardTitle className="text-lg font-semibold group-hover:text-emerald-600 transition-colors">
												{property.name}
											</CardTitle>
											<CardDescription className="flex items-center mt-1">
												<Building className="h-4 w-4 mr-1" />
												Unit {lease?.unit.unitNumber} • {property.address}
											</CardDescription>
										</div>
									</div>
								</CardHeader>

								<CardContent className="space-y-4">
									{/* Lease Progress */}
									{lease?.startDate && lease.endDate ? (
										<div className="space-y-2">
											<div className="flex justify-between items-center">
												<span className="text-sm font-medium text-gray-700">
													Lease Progress
												</span>
												<span className="text-sm text-gray-500">
													  <p className="text-sm text-gray-600">
                        {daysUntilExpiry !== null
                          ? `${daysUntilExpiry} days remaining`
                          : "N/A"}
                      </p>
												</span>
											</div>
											<Progress
												value={getLeaseProgress(
													lease?.startDate,
													lease?.endDate
												)}
												className="h-2"
											/>
											<div className="flex justify-between text-xs text-gray-500">
												<span>
													{new Date(lease?.startDate).toLocaleDateString()}
												</span>
												<span>
													{new Date(lease?.endDate).toLocaleDateString()}
												</span>
											</div>
										</div>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Calendar className="h-8 w-8 text-gray-400 mb-1" />
											<p className="text-gray-500 text-sm">
												No lease information available
											</p>
										</div>
									)}

									{/* Financial Info */}
									<div className="grid grid-cols-2 gap-4 text-center">
										{property.monthlyRent ? (
											<div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
												<DollarSign className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
												<TooltipProvider>
													<Tooltip>
														<TooltipTrigger asChild>
															<p className="text-lg font-bold text-emerald-600">
																{formatCurrency(lease?.unit.monthlyRent).short}
															</p>
														</TooltipTrigger>
														<TooltipContent>
															<p>{formatCurrency(lease?.unit.monthlyRent).full}</p>
														</TooltipContent>
													</Tooltip>
												</TooltipProvider>
												<p className="text-xs text-emerald-700">Monthly Rent</p>
											</div>
										) : (
											<div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
												<DollarSign className="h-5 w-5 text-gray-400 mx-auto mb-1" />
												<p className="text-sm text-gray-500">
													No rental information available
												</p>
											</div>
										)}
										{lease?.endDate ? (
											<div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
												<Calendar className="h-5 w-5 text-blue-600 mx-auto mb-1" />
												<p className="text-sm font-medium text-blue-600">
													{new Date(lease.endDate).toLocaleDateString()}
												</p>
												<p className="text-xs text-blue-700">Next Payment</p>
											</div>
										) : (
											<div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
												<Calendar className="h-5 w-5 text-gray-400 mx-auto mb-1" />
												<p className="text-sm text-gray-500">
													No payment information available
												</p>
											</div>
										)}
									</div>

									{/* Landlord Info */}
									{property.owner? (
										<div className="flex items-center space-x-3 p-3 rounded-xl bg-gray-50 border border-gray-200">
											   <Avatar className="h-16 w-16 ring-4 ring-purple-200">
													{property.owner.avatar ? (
													  <AvatarImage src={property.owner.avatar} />
													) : (
													  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-bold text-lg">
														{property.owner.firstname
														  ? property.owner.firstname
															  .split(" ")
															  .map((n) => n[0])
															  .join("")
														  : "PO"}
													  </AvatarFallback>
													)}
												  </Avatar> 
											<div className="flex-1">
												<p className="font-medium text-sm text-gray-900">
  {property.owner
    ? `${property.owner.firstname ?? ''} ${property.owner.lastname ?? ''}`.trim()
    : 'No owner name'}
</p>

												<p className="text-xs text-gray-500">Property Owner</p>
											</div>
											<div className="flex space-x-1">
												<Button
													variant="ghost"
													size="sm"
													className="h-8 w-8 p-0"
												>
													<Phone className="h-4 w-4" />
												</Button>
												<Button
													variant="ghost"
													size="sm"
													className="h-8 w-8 p-0"
												>
													<Mail className="h-4 w-4" />
												</Button>
											</div>
										</div>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Building className="h-8 w-8 text-gray-400 mb-1" />
											<p className="text-gray-500 text-sm">
												No landlord information available
											</p>
										</div>
									)}

									{/* Quick Actions */}
									<div className="grid grid-cols-3 gap-2">
										<Button
											variant="outline"
											size="sm"
											className="flex-col h-auto bg-transparent"
											asChild
										>
											<Link
												href={`/dashboard/tenant/payments`}
											>
												<DollarSign className="h-4 w-4 mb-1" />
												<span className="text-xs">Payments</span>
											</Link>
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="flex-col h-auto bg-transparent"
											asChild
										>
											<Link
												href={`/dashboard/tenant/maintenance`}
											>
												<Wrench className="h-4 w-4 mb-1" />
												<span className="text-xs">Maintenance</span>
												{property.maintenanceRequests > 0 && (
													<Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-xs text-white flex items-center justify-center">
														{property.maintenanceRequests}
													</Badge>
												)}
											</Link>
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="flex-col h-auto bg-transparent"
											asChild
										>
											<Link
												href={`/dashboard/tenant/lease`}
											>
												<FileText className="h-4 w-4 mb-1" />
												<span className="text-xs">Lease</span>
											</Link>
										</Button>
									</div>

<Button
  variant="outline"
  className="w-full border-2 !border-emerald-500 text-gray-600 hover:!border-gray-400"
  onClick={() => handleView(property.id.toString())}
>
  <Eye className="h-4 w-4 mr-2" />
  View Full Details
</Button>
								</CardContent>
							</Card>
      </div>
    );
  })}
</div>


				{/* Empty State */}
				{filteredProperties.length === 0 && (
					<Card className="text-center py-12">
						<CardContent>
							<Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 mb-1">
								No rented properties found
							</h3>
							<p className="text-gray-600 mb-4">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "You don't have any active rental properties yet."}
							</p>
							<Button
								asChild
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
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
