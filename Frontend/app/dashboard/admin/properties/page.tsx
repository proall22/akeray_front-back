"use client";

import axios from "axios";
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
	Tag,
	Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
	CardFooter,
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
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import DashboardLayout from "@/components/dashboard-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import api from "@/lib/api";

type Property = {
	id: number;
	name: string;
	address: string;
	totalUnits: number;
	pricePerUnit: number;
	status: string;
	images?: string[];
	listingType?: "rent" | "sell" | "both";
	units?: Unit[];
	owner: Owner;
	revenue: number;
	availability: string;
	availableUnits: number;
	monthlyRent: number;
	monthlyRevenue: number;
	salePrice: number;
	occupiedUnits: number;
	rating: number;
	reviews: number;
	amenities: string[];
	featured: boolean;
	minLeaseTerm?: number;
	salePriceRange?: [number, number];
	rentPriceRange?: [number, number];
	squareMeters: number;
};

interface Props {
	id: string;
}

interface Stats {
	propertiesCount: number;
	totalRevenue: number;
	occupancyRate: number;
	activeTenants: number;
}

interface Unit {
	id: number;
	status: "occupied" | "vacant" | "maintenance" | string;
	propertyId: number;
	monthlyRent: number;
}

type Owner = {
	id: number;
	firstname: string;
	lastname: string;
	email: string;
	phone: string;
	profileImage: string;
};

export default function OwnerPropertiesPage(props: Props) {
	const [properties, setProperties] = useState<Property[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [filterListingType, setFilterListingType] = useState("all");

	const filteredProperties = properties.filter((property) => {
		const matchesSearch =
			property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			property.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
			`${property.owner?.firstname ?? ""} ${property.owner?.lastname ?? ""}`
				.toLowerCase()
				.includes(searchTerm.toLowerCase());

		const matchesFilter =
			filterStatus === "all" || property.status === filterStatus;

		const matchesListingType =
			filterListingType === "all" ||
			property.listingType === filterListingType ||
			property.listingType === "both";

		return matchesSearch && matchesFilter && matchesListingType;
	});

	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const router = useRouter();
	const backendUrl = "http://localhost:5000";
	const [stats, setStats] = useState<Stats>({
		propertiesCount: 0,
		totalRevenue: 0,
		occupancyRate: 0,
		activeTenants: 0,
	});

	useEffect(() => {
		async function fetchPropertiesWithUnits() {
			try {
				const propertyResp = await api.get<Property[]>("/properties");

				const propertiesWithUnits = await Promise.all(
					propertyResp.data.map(async (property) => {
						const unitsResp = await api.get<Unit[]>(
							`/properties/${property.id}/units`
						);
						return {
							...property,
							units: unitsResp.data,
						};
					})
				);

				setProperties(propertiesWithUnits);
			} catch (err: any) {
				console.error(err);
				setError("Failed to load properties.");
			} finally {
				setLoading(false);
			}
		}

		fetchPropertiesWithUnits();
	}, []);

	const handleEdit = (id: number) => {
		router.push(`/dashboard/admin/properties/${id}/edit`);
	};

	const handleView = (id: number) => {
		router.push(`/dashboard/admin/properties/${id}`);
	};

	function getOccupancyRate(units?: Unit[], totalUnits?: number): string {
		if (!units || !totalUnits) return "0%";
		const occupied = units.filter(
			(u) => u.status?.toLowerCase() === "occupied"
		).length;
		const rate = (occupied / totalUnits) * 100;
		return `${rate.toFixed(1)}%`;
	}

	const getStatusColor = (status: string) => {
		switch (status) {
			case "active":
				return "bg-emerald-100 text-emerald-800";
			case "maintenance":
				return "bg-orange-100 text-orange-800";
			case "inactive":
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	if (loading) {
		return (
			<div className="flex flex-col justify-center items-center h-64 space-y-4">
				<div className="w-7 h-7 rounded-full animate-spin border-t-2 border-blue-600"></div>
				<p className="text-gray-600 text-sm font-medium">Loading...</p>
			</div>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-6 p-4 sm:p-6 bg-gray-50 min-h-screen">
				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
					<div>
						<h1 className="text-xl font-semibold text-gray-900">
							ንብረቶች / Properties
						</h1>
						<p className="text-sm text-gray-600 mt-1">
							ሁሉንም ንብረቶችዎን እና ክፍሎችዎን ያስተዳድሩ / Manage all your properties and
							units
						</p>
					</div>
					<Button className="border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors duration-200">
						<Link href="/dashboard/admin/properties/new">
							<Plus className="h-4 w-4 mr-2" /> ንብረት ጨምር / Add Property
						</Link>
					</Button>
				</div>

				<div className="flex flex-col sm:flex-row gap-4">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-3 h-4 w-4 text-gray-500" />
						<Input
							placeholder="ንብረቶችን፣ አድራሻዎችን ወይም ባለቤቶችን ይፈልጉ... / Search properties, addresses, or owners..."
							className="pl-10 text-sm border-gray-300"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors duration-200"
								>
									<Filter className="h-4 w-4 mr-2" /> Status:{" "}
									{filterStatus === "all" ? "All" : filterStatus}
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

						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors duration-200"
								>
									<Tag className="h-4 w-4 mr-2" /> Type:{" "}
									{filterListingType === "all" ? "All" : filterListingType}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Listing Type</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterListingType("all")}>
									All Types
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterListingType("rent")}>
									For Rent
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterListingType("sell")}>
									For Sale
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterListingType("both")}>
									Both
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
					{filteredProperties.map((property, index) => (
						<Card
							key={property.id}
							className="border border-gray-200 hover:shadow-sm transition-shadow duration-200"
						>
							<div className="relative">
								<img
									src={
										property.images?.length
											? `${backendUrl}${property.images[0]}`
											: "/default.jpg"
									}
									alt={property.name}
									className="w-full h-32 object-cover rounded-t-lg"
								/>
								<Badge
									className={`absolute top-2 right-2 ${getStatusColor(
										property.status
									)} text-xs`}
								>
									{property.status}
								</Badge>
								<Badge
									className={`absolute top-2 left-2 ${
										property.listingType === "rent"
											? "bg-blue-100 text-blue-800"
											: property.listingType === "sell"
											? "bg-emerald-100 text-emerald-800"
											: "bg-purple-100 text-purple-800"
									} text-xs`}
								>
									{property.listingType === "rent"
										? "For Rent"
										: property.listingType === "sell"
										? "For Sale"
										: "Rent & Sale"}
								</Badge>
							</div>

							<CardHeader className="p-4 pb-2">
								<CardTitle className="text-sm font-medium text-gray-900 truncate">
									{property.name}
								</CardTitle>
								<CardDescription className="text-xs text-gray-600 flex items-center">
									<MapPin className="h-3 w-3 mr-1" />
									{property.address.length > 30
										? `${property.address.slice(0, 30)}...`
										: property.address}
								</CardDescription>
							</CardHeader>

							<CardContent className="p-4 pt-0 space-y-3">
								<div className="grid grid-cols-3 gap-2 text-center">
									<div>
										<div className="flex items-center justify-center mb-1">
											<Building className="h-3 w-3 text-gray-500" />
										</div>
										<p className="text-xs font-medium">{property.totalUnits}</p>
										<p className="text-[10px] text-gray-500">Total Units</p>
									</div>
									<div>
										<div className="flex items-center justify-center mb-1">
											<Users className="h-3 w-3 text-gray-500" />
										</div>
										<p className="text-xs font-medium">
											{getOccupancyRate(property.units, property.totalUnits)}
										</p>
										<p className="text-[10px] text-gray-500">Occupancy</p>
									</div>
									<div>
										<div className="flex items-center justify-center mb-1">
											{property.listingType === "sell" ||
											property.listingType === "both" ? (
												<Tag className="h-3 w-3 text-gray-500" />
											) : (
												<DollarSign className="h-3 w-3 text-gray-500" />
											)}
										</div>
										{property.listingType === "sell" ? (
											<>
												<p className="text-xs font-medium">
													{property.salePrice
														? (property.salePrice / 1000000).toFixed(1) +
														  "M ETB"
														: "N/A"}
												</p>
												<p className="text-[10px] text-gray-500">Sale Price</p>
											</>
										) : property.listingType === "both" ? (
											<>
												<p className="text-xs font-medium">
													{property.monthlyRevenue
														? (property.monthlyRevenue / 1000).toFixed(0) +
														  "K ETB"
														: "N/A"}
												</p>
												<p className="text-[10px] text-gray-500">Rent/Sale</p>
											</>
										) : (
											<>
												<p className="text-xs font-medium">
													{property.units && property.units.length > 0
														? `${(
																property.units.reduce(
																	(sum, unit) => sum + unit.monthlyRent,
																	0
																) /
																property.units.length /
																1000
														  ).toFixed(0)}K ETB`
														: "N/A"}
												</p>
												<p className="text-[10px] text-gray-500">Monthly</p>
											</>
										)}
									</div>
								</div>

								<div className="flex items-center space-x-2 pt-2 border-t border-gray-200">
									<Avatar className="h-10 w-10">
										<AvatarImage
											src={
												property.owner.profileImage
													? property.owner.profileImage.startsWith("http")
														? property.owner.profileImage
														: `${backendUrl}${property.owner.profileImage}`
													: undefined
											}
											alt={`${property.owner.firstname ?? ""} ${
												property.owner.lastname ?? ""
											}`}
										/>
										<AvatarFallback className="bg-gray-200 text-gray-700 font-medium text-sm">
											{property.owner.firstname?.charAt(0) ?? ""}
											{property.owner.lastname?.charAt(0) ?? ""}
										</AvatarFallback>
									</Avatar>
									<span className="text-xs text-gray-600 truncate">
										Owner:{" "}
										{`${property.owner.firstname} ${property.owner.lastname}`
											.length > 15
											? `${
													property.owner.firstname
											  } ${property.owner.lastname.slice(0, 12)}...`
											: `${property.owner.firstname} ${property.owner.lastname}`}
									</span>
								</div>

								{property.listingType !== "sell" && property.minLeaseTerm && (
									<div className="flex justify-end">
										<Badge className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200">
											Min Lease: {property.minLeaseTerm} months
										</Badge>
									</div>
								)}
							</CardContent>

							<CardFooter className="p-4 pt-0 flex justify-between">
								<Button
									variant="outline"
									size="sm"
									className="flex-1 text-gray-700 border-gray-300 hover:bg-gray-100 transition-colors duration-200 mr-1"
									asChild
								>
									<Link href={`/dashboard/admin/properties/${property.id}`}>
										<Eye className="h-3 w-3 mr-1" /> View
									</Link>
								</Button>
								<Button
									variant="outline"
									size="sm"
									className="flex-1 text-gray-700 border-gray-300 hover:bg-gray-100 mr-1"
									asChild
								>
									<Link
										href={`/dashboard/admin/properties/${property.id}/edit`}
									>
										<Edit className="h-3 w-3 mr-1" /> Edit
									</Link>
								</Button>
								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button
											variant="outline"
											size="sm"
											className="text-red-600 border-gray-300 hover:bg-gray-100"
										>
											<Trash2 className="h-3 w-3" />
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent>
										<AlertDialogHeader>
											<AlertDialogTitle>Delete Property</AlertDialogTitle>
											<AlertDialogDescription>
												Are you sure you want to delete "{property.name}"? This
												action cannot be undone.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter>
											<AlertDialogCancel>Cancel</AlertDialogCancel>
											<AlertDialogAction className="bg-red-600 text-white hover:bg-red-700">
												Delete
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>
							</CardFooter>
						</Card>
					))}
				</div>

				{filteredProperties.length === 0 && (
					<Card className="border border-gray-200 text-center py-6">
						<CardContent>
							<Building className="h-8 w-8 text-gray-500 mx-auto mb-2" />
							<h3 className="text-sm font-medium text-gray-900 mb-1">
								No properties found
							</h3>
							<p className="text-xs text-gray-600 mb-2">
								{searchTerm || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "Get started by adding your first property."}
							</p>
							{!searchTerm && filterStatus === "all" && (
								<Button className="border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors duration-200">
									<Link href="/dashboard/admin/properties/new">
										<Plus className="h-4 w-4 mr-2" /> Add Property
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

function StatsCard({
	title,
	value,
	icon,
}: {
	title: string;
	value: string | number;
	icon: React.ReactNode;
}) {
	return (
		<Card className="border border-gray-200 hover:shadow-sm transition-shadow duration-200">
			<CardContent className="p-4 flex items-center justify-between">
				<div>
					<p className="text-xs text-gray-600">{title}</p>
					<p className="text-sm font-medium text-gray-900">{value}</p>
				</div>
				<div className="p-2 bg-gray-50 rounded-full">{icon}</div>
			</CardContent>
		</Card>
	);
}
