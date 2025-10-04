"use client";

import { useState, useEffect } from "react";
import {
	Building,
	Plus,
	Search,
	Filter,
	Eye,
	Edit,
	MapPin,
	Users,
	DollarSign,
	TrendingUp,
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
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

type Property = {
	id: number;
	name: string;
	address: string;
	totalUnits: number;
	pricePerUnit: number;
	status: string;
	images?: string[];
	units?: Unit[];
	revenue: number;
};

interface Unit {
	id: number;
	status: "occupied" | "vacant" | "maintenance" | string;
	propertyId: number;
	monthlyRent: number;
}

interface Stats {
	propertiesCount: number;
	totalRevenue: number;
	occupancyRate: number;
	activeTenants: number;
}

function formatNumber(num: number): string {
	if (num >= 1e9) return (num / 1e9).toFixed(1) + "B";
	if (num >= 1e6) return (num / 1e6).toFixed(1) + "M";
	if (num >= 1e3) return (num / 1e3).toFixed(0) + "K";
	return num.toString();
}

function formatCurrency(value: number): string {
	if (value === 0) return "0 ETB";
	return `${formatNumber(value)} ETB`;
}

function getOccupancyRate(occupied: number, total: number): number {
	if (total === 0) return 0;
	return Math.round((occupied / total) * 100);
}

function getStatusColor(status: string): string {
	switch (status.toLowerCase()) {
		case "active":
			return "bg-emerald-100 text-emerald-800";
		case "maintenance":
			return "bg-orange-100 text-orange-800";
		case "inactive":
			return "bg-gray-100 text-gray-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

export default function OwnerPropertiesPage() {
	const [properties, setProperties] = useState<Property[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const router = useRouter();
	const backendUrl = "http://localhost:5000";

	useEffect(() => {
		async function fetchPropertiesWithUnits() {
			setLoading(true);
			setError("");
			try {
				const propertyResp = await api.get<Property[]>("/owner/properties");
				const propertiesWithUnits = await Promise.all(
					propertyResp.data.map(async (property) => {
						const unitsResp = await api.get<Unit[]>(
							`/owner/properties/${property.id}/units`
						);
						return {
							...property,
							units: unitsResp.data,
						};
					})
				);
				setProperties(propertiesWithUnits);
			} catch (err: any) {
				console.error("Failed to load properties:", err);
				setError("Failed to load properties. Please try again later.");
			} finally {
				setLoading(false);
			}
		}

		fetchPropertiesWithUnits();
	}, []);

	const filteredProperties = properties.filter((property) => {
		const matchesSearch =
			property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			property.address.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesFilter =
			filterStatus === "all" || property.status.toLowerCase() === filterStatus;
		return matchesSearch && matchesFilter;
	});

	const totalUnits = properties.reduce(
		(sum, p) => sum + (p.totalUnits || 0),
		0
	);
	const totalOccupiedUnits = properties.reduce((sum, p) => {
		const occupied =
			p.units?.filter((u) => u.status.toLowerCase() === "occupied").length || 0;
		return sum + occupied;
	}, 0);
	const totalRevenue = properties.reduce((sum, property) => {
		const occupiedUnits =
			property.units?.filter(
				(unit) => unit.status.toLowerCase() === "occupied"
			) || [];
		const totalRent = occupiedUnits.reduce(
			(acc, unit) => acc + (unit.monthlyRent || 0),
			0
		);
		const expense = (property.pricePerUnit || 0) * occupiedUnits.length;
		return sum + (totalRent - expense);
	}, 0);
	const avgOccupancy =
		properties.length > 0
			? Math.round((totalOccupiedUnits / totalUnits) * 100)
			: 0;

	const statsCards = [
		{
			title: "Total Properties",
			value: formatNumber(properties.length),
			icon: <Building className="h-8 w-8 text-emerald-600" />,
			borderColor: "border-emerald-200",
			bgColor: "bg-emerald-50",
		},
		{
			title: "Total Units",
			value: formatNumber(totalUnits),
			icon: <Users className="h-8 w-8 text-blue-600" />,
			borderColor: "border-blue-200",
			bgColor: "bg-blue-50",
		},
		{
			title: "Monthly Revenue",
			value: formatCurrency(totalRevenue),
			icon: <DollarSign className="h-8 w-8 text-purple-600" />,
			borderColor: "border-purple-200",
			bgColor: "bg-purple-50",
		},
		{
			title: "Avg Occupancy",
			value: `${avgOccupancy}%`,
			icon: <TrendingUp className="h-8 w-8 text-orange-600" />,
			borderColor: "border-orange-200",
			bgColor: "bg-orange-50",
		},
	];

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
						<div className="w-full h-full bg-white rounded-full m-1"></div>
					</div>
					<p className="text-lg text-gray-600 font-medium animate-pulse">
						Loading your properties...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<Building className="h-12 w-12 text-gray-400" />
					<h3 className="text-lg font-medium text-gray-900">Error</h3>
					<p className="text-gray-600">{error}</p>
					<Button
						variant="outline"
						className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
						onClick={() => window.location.reload()}
					>
						Try Again
					</Button>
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
								My Properties
							</h1>
							<p className="text-lg text-gray-600">
								Manage and monitor your property portfolio
							</p>
							<p className="text-sm text-gray-500">
								Track performance, occupancy, and revenue across all properties
							</p>
						</div>
						<Button
							asChild
							className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
						>
							<Link href="/dashboard/owner/properties/new">
								<Plus className="h-4 w-4 mr-2" />
								Add Property
							</Link>
						</Button>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
					{statsCards.map((stat, index) => (
						<div
							key={index}
							className="animate-in fade-in slide-in-from-bottom-4 duration-700"
							style={{
								animationDelay: `${index * 150 + 300}ms`,
								animationFillMode: "forwards",
							}}
						>
							<Card
								className={`hover:shadow-xl transition-all duration-500 border-l-4 ${stat.borderColor} group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm`}
							>
								<CardContent className="p-6">
									<div className="flex items-center justify-between">
										<div className="space-y-3">
											<p className="text-sm font-semibold text-gray-600">
												{stat.title}
											</p>
											<p className="text-3xl font-bold text-gray-900 truncate max-w-[120px]">
												{stat.value}
											</p>
										</div>
										<div
											className={`p-4 rounded-3xl ${stat.bgColor} group-hover:scale-125 transition-transform duration-500 shadow-lg`}
										>
											{stat.icon}
										</div>
									</div>
								</CardContent>
							</Card>
						</div>
					))}
				</div>

				{/* Search and Filter */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900"
					style={{ animationFillMode: "forwards" }}
				>
					<div className="flex flex-col sm:flex-row gap-4">
						<div className="relative flex-1">
							<Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
							<Input
								placeholder="Search properties by name or address..."
								className="pl-10"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
								>
									<Filter className="h-4 w-4 mr-2" />
									Status: {filterStatus === "all" ? "All" : filterStatus}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Properties
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("active")}>
									Active
								</DropdownMenuItem>
								<DropdownMenuItem
									onClick={() => setFilterStatus("maintenance")}
								>
									Under Maintenance
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("inactive")}>
									Inactive
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Properties Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{filteredProperties.map((property, index) => {
						const totalOccupied =
							property.units?.filter(
								(u) => u.status.toLowerCase() === "occupied"
							).length || 0;
						const revenue = (() => {
							if (!property.units || property.units.length === 0) return 0;
							const occupiedUnits = property.units.filter(
								(u) => u.status.toLowerCase() === "occupied"
							);
							const totalRent = occupiedUnits.reduce(
								(sum, unit) => sum + (unit.monthlyRent ?? 0),
								0
							);
							const totalCost =
								occupiedUnits.length * (property.pricePerUnit || 0);
							return totalRent - totalCost;
						})();

						return (
							<div
								key={property.id}
								className="animate-in fade-in slide-in-from-bottom-4 duration-700"
								style={{
									animationDelay: `${index * 150 + 1100}ms`,
									animationFillMode: "forwards",
								}}
							>
								<Card className="hover:shadow-xl transition-all duration-500 group cursor-pointer transform hover:scale-105 bg-white/90 backdrop-blur-sm">
									<div className="relative">
										{property.images?.length ? (
											<img
												src={`${backendUrl}${property.images[0]}`}
												alt={property.name}
												className="w-full h-48 object-cover rounded-t-lg"
											/>
										) : (
											<img
												src="/default.jpg"
												alt="Default property"
												className="w-full h-48 object-cover rounded-t-lg"
											/>
										)}
										<Badge
											className={`absolute top-3 right-3 ${getStatusColor(
												property.status
											)}`}
										>
											{property.status}
										</Badge>
									</div>

									<CardHeader className="pb-3">
										<div className="flex items-start justify-between">
											<div>
												<CardTitle className="text-lg font-semibold truncate max-w-[200px]">
													{property.name}
												</CardTitle>
												<CardDescription className="flex items-center mt-1 truncate max-w-[200px]">
													<MapPin className="h-4 w-4 mr-1 flex-shrink-0" />
													{property.address}
												</CardDescription>
											</div>
										</div>
									</CardHeader>

									<CardContent className="space-y-4">
										<div className="grid grid-cols-3 gap-4 text-center">
											<div>
												<div className="flex items-center justify-center mb-1">
													<Building className="h-4 w-4 text-gray-500" />
												</div>
												<p className="text-sm font-medium">
													{formatNumber(property.totalUnits)}
												</p>
												<p className="text-xs text-gray-500">Total Units</p>
											</div>
											<div>
												<div className="flex items-center justify-center mb-1">
													<Users className="h-4 w-4 text-gray-500" />
												</div>
												<p className="text-sm font-medium">
													{getOccupancyRate(totalOccupied, property.totalUnits)}
													%
												</p>
												<p className="text-xs text-gray-500">Occupied</p>
											</div>
											<div>
												<div className="flex items-center justify-center mb-1">
													<DollarSign className="h-4 w-4 text-gray-500" />
												</div>
												<p className="text-sm font-medium truncate max-w-[80px]">
													{formatCurrency(revenue)}
												</p>
												<p className="text-xs text-gray-500">Monthly Revenue</p>
											</div>
										</div>

										<div className="flex space-x-2 pt-2">
											<Button
												variant="outline"
												size="sm"
												className="flex-1 bg-transparent border-emerald-300 hover:bg-emerald-50"
												onClick={() =>
													router.push(
														`/dashboard/owner/properties/${property.id}`
													)
												}
											>
												<Eye className="h-4 w-4 mr-1" />
												View Details
											</Button>
											<Button
												variant="outline"
												size="sm"
												className="flex-1 bg-transparent border-emerald-300 hover:bg-emerald-50"
												onClick={() =>
													router.push(
														`/dashboard/owner/properties/${property.id}/edit`
													)
												}
											>
												<Edit className="h-4 w-4 mr-1" />
												Edit
											</Button>
										</div>
									</CardContent>
								</Card>
							</div>
						);
					})}
				</div>

				{/* Empty State */}
				{filteredProperties.length === 0 && (
					<Card className="text-center py-12 bg-white/90 backdrop-blur-sm">
						<CardContent>
							<Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 mb-2">
								No properties found
							</h3>
							<p className="text-gray-600 mb-4">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "Get started by adding your first property."}
							</p>
							{!searchTerm && filterStatus === "all" && (
								<Button
									asChild
									className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg"
								>
									<Link href="/dashboard/owner/properties/new">
										<Plus className="h-4 w-4 mr-2" />
										Add Property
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
