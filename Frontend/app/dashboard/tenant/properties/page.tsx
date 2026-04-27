"use client";

import { useState, useEffect } from "react";
import {
	Search,
	Filter,
	Eye,
	MapPin,
	DollarSign,
	Users,
	Star,
	Heart,
	Building,
	Home,
} from "lucide-react";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";

type Unit = {
	id: number;
	unitNumber: string;
	floor?: number;
	bedrooms?: number;
	bathrooms?: number;
	squareMeters?: number;
	rentPrice?: number;
	status?: string;
	tenantId?: number;
};

type Property = {
	availability: string;
	id: number;
	name: string;
	address: string;
	totalUnits: number;
	availableUnits: number;
	monthlyRent: number;
	salePrice: number;
	rating: number;
	reviews: number;
	amenities: string[];
	images?: string[];
	featured: boolean;
	pricePerUnit: string;
	units?: Unit[];
	listingType?: "rent" | "sell" | "both";
	minLeaseTerm?: number;
	salePriceRange?: [number, number];
	rentPriceRange?: [number, number];
	squareMeters: number;
};

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function TenantPropertiesPage() {
	const [properties, setProperties] = useState<Property[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterAvailability, setFilterAvailability] = useState<
		"all" | "available" | "full"
	>("all");
	const [filterMinLease, setFilterMinLease] = useState<
		"all" | "short" | "long"
	>("all");
	const [filterListingType, setFilterListingType] = useState("all");
	const [favorites, setFavorites] = useState<number[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const { tenantId } = useParams();
	const backendUrl = "http://localhost:5000";
	const availableUnits = properties.reduce(
		(sum, p) => sum + p.availableUnits,
		0
	);

	useEffect(() => {
		async function fetchProperties() {
			setLoading(true);
			setError(null);
			try {
				const response = await api.get<Property[]>("/properties");
				const viewedKey = "viewedProperties";
				const viewed = JSON.parse(localStorage.getItem(viewedKey) || "[]");
				const updatedProperties = response.data.map((property) => {
					let availableUnitsCount = 0;
					if (property.totalUnits > 0) {
						availableUnitsCount =
							property.units?.filter((unit) => unit.status === "vacant")
								.length ?? 0;
					}
					let localViews = property.reviews ?? 0;
					if (!viewed.includes(property.id)) {
						localViews += 1;
						viewed.push(property.id);
					}
					return {
						...property,
						availableUnits: availableUnitsCount,
						reviews: localViews,
					};
				});
				localStorage.setItem(viewedKey, JSON.stringify(viewed));
				setProperties(updatedProperties);
			} catch (error: unknown) {
				let message = "Failed to fetch properties";
				if (error instanceof Error) message = error.message;
				setError(message);
			} finally {
				setLoading(false);
			}
		}
		fetchProperties();
	}, []);

	const visibleProperties = properties.filter(
		(p) => !(p.totalUnits === 0 && p.availability === "occupied")
	);
	const filteredProperties = visibleProperties.filter((property) => {
		const matchesSearch =
			property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			property.address.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesAvailability =
			filterAvailability === "all" ||
			(filterAvailability === "available" &&
				(property.availableUnits > 0 || property.totalUnits === 0)) ||
			(filterAvailability === "full" &&
				property.availableUnits === 0 &&
				property.totalUnits > 0);
		const matchesListingType =
			filterListingType === "all" ||
			property.listingType === filterListingType ||
			property.listingType === "both";
		const matchesMinLease =
			filterMinLease === "all" ||
			!property.minLeaseTerm ||
			(filterMinLease === "short" && property.minLeaseTerm <= 6) ||
			(filterMinLease === "long" && property.minLeaseTerm > 6);
		return (
			matchesSearch &&
			matchesAvailability &&
			matchesListingType &&
			matchesMinLease
		);
	});

	const availablePropertyList = filteredProperties.filter(
		(p) =>
			(p.totalUnits > 0 && p.availableUnits > 0) ||
			(p.totalUnits === 0 && p.availability !== "occupied")
	);
	const availableProperties = availablePropertyList.length;
	const totalProperties = availableProperties;
	const forSaleProperties = availablePropertyList.filter(
		(p) => p.listingType === "sell" || p.listingType === "both"
	).length;
	const forRentProperties = availablePropertyList.filter(
		(p) => p.listingType === "rent" || p.listingType === "both"
	).length;

	const toggleFavorite = (propertyId: number) => {
		setFavorites((prev) =>
			prev.includes(propertyId)
				? prev.filter((id) => id !== propertyId)
				: [...prev, propertyId]
		);
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading properties...</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-red-600" />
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
								Browse Properties
							</h1>
							<p className="text-sm text-gray-600">
								Discover your perfect home from verified properties
							</p>
							<p className="text-xs text-gray-500">
								Explore available units and submit rental applications
							</p>
						</div>
					</div>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-600">
										Total Properties
									</p>
									<p className="text-base font-semibold text-gray-900">
										{totalProperties}
									</p>
								</div>
								<div className="p-2 rounded-full bg-blue-50">
									<Building className="h-6 w-6 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-600">
										Available Properties
									</p>
									<p className="text-base font-semibold text-gray-900">
										{availableProperties}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<Users className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-600">
										Available Units
									</p>
									<p className="text-base font-semibold text-gray-900">
										{availableUnits}
									</p>
								</div>
								<div className="p-2 rounded-full bg-purple-50">
									<DollarSign className="h-6 w-6 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-600">For Sale</p>
									<p className="text-base font-semibold text-gray-900">
										{forSaleProperties}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<Home className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-600">For Rent</p>
									<p className="text-base font-semibold text-gray-900">
										{forRentProperties}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<Home className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-3">
					<div className="relative flex-1">
						<Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search properties by name or location..."
							className="pl-8 h-10 border-gray-200"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-gray-50 text-sm"
								>
									<Filter className="h-4 w-4 mr-2" />
									Availability:{" "}
									{filterAvailability === "all" ? "All" : filterAvailability}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Availability</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterAvailability("all")}>
									All Properties
								</DropdownMenuItem>
								<DropdownMenuItem
									onClick={() => setFilterAvailability("available")}
								>
									Available Units
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterAvailability("full")}>
									Fully Occupied
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-gray-50 text-sm"
								>
									<Filter className="h-4 w-4 mr-2" />
									Type:{" "}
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
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-gray-50 text-sm"
								>
									<Filter className="h-4 w-4 mr-2" />
									Lease: {filterMinLease === "all" ? "All" : filterMinLease}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Min Lease Term</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterMinLease("all")}>
									All Terms
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterMinLease("short")}>
									Short Term (≤6 months)
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterMinLease("long")}>
									Long Term (&gt;6 months)
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Properties Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
					{filteredProperties
						.filter((property) => {
							if (property.totalUnits > 0 && property.availableUnits === 0)
								return false;
							if (
								property.totalUnits === 0 &&
								property.availability === "occupied"
							)
								return false;
							return true;
						})
						.map((property, index) => (
							<Card
								key={property.id}
								className="border border-gray-200 hover:shadow-md transition-shadow duration-200"
							>
								<div className="relative">
									<img
										src={
											property.images?.length
												? `${backendUrl}${property.images[0]}`
												: "/default.jpg"
										}
										alt={property.name}
										className="w-full h-40 object-cover rounded-t-lg"
									/>
									<div className="absolute top-2 left-2 flex space-x-1">
										{property.featured && (
											<Badge className="bg-yellow-500 text-white text-xs">
												Featured
											</Badge>
										)}
										{(property.totalUnits > 0 && property.availableUnits > 0) ||
										(property.totalUnits === 0 &&
											property.availability !== "occupied") ? (
											<Badge className="bg-emerald-500 text-white text-xs">
												Available
											</Badge>
										) : (
											<Badge className="bg-red-500 text-white text-xs">
												Full
											</Badge>
										)}
										<Badge
											className={
												property.listingType === "rent"
													? "bg-blue-500 text-white text-xs"
													: property.listingType === "sell"
													? "bg-emerald-500 text-white text-xs"
													: "bg-purple-500 text-white text-xs"
											}
										>
											{property.listingType === "rent"
												? "Rent"
												: property.listingType === "sell"
												? "Sale"
												: "Rent & Sale"}
										</Badge>
									</div>
									<Button
										variant="ghost"
										size="sm"
										className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white/80 hover:bg-white"
										onClick={() => toggleFavorite(property.id)}
									>
										<Heart
											className={`h-4 w-4 ${
												favorites.includes(property.id)
													? "fill-red-500 text-red-500"
													: "text-gray-600"
											}`}
										/>
									</Button>
								</div>
								<CardHeader className="p-3">
									<div className="flex items-start justify-between">
										<div className="flex-1">
											<CardTitle className="text-base font-medium text-gray-900 truncate">
												{property.name}
											</CardTitle>
											<CardDescription className="flex items-center mt-1 text-xs text-gray-600 truncate max-w-[200px]">
												<MapPin className="h-3 w-3 mr-1" />
												{property.address}
											</CardDescription>
										</div>
									</div>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="flex items-center space-x-2">
										<div className="flex items-center space-x-1">
											<Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
											<span className="text-sm font-medium text-gray-700">
												{property.rating}
											</span>
										</div>
										<span className="text-xs text-gray-500">
											({property.reviews} views)
										</span>
									</div>
									<div className="grid grid-cols-3 gap-2 text-center">
										<div>
											<div className="flex items-center justify-center mb-1">
												<Building className="h-3 w-3 text-gray-500" />
											</div>
											<p className="text-xs font-medium text-gray-700">
												{property.totalUnits === 0
													? "Standalone Homes"
													: property.totalUnits}
											</p>
											<p className="text-xs text-gray-500">Total Units</p>
										</div>
										<div>
											<div className="flex items-center justify-center mb-1">
												<Users className="h-3 w-3 text-gray-500" />
											</div>
											<p className="text-xs font-medium text-gray-700">
												{property.totalUnits === 0
													? `${property.squareMeters} m²`
													: property.availableUnits ?? "N/A"}
											</p>
											<p className="text-xs text-gray-500">
												{property.totalUnits === 0
													? "Property Size"
													: "Available Units"}
											</p>
										</div>
										<div>
											<div className="flex items-center justify-center mb-1">
												<DollarSign className="h-3 w-3 text-gray-500" />
											</div>
											<p className="text-xs font-medium text-gray-700 truncate">
												{property.totalUnits === 0
													? ["sell", "both"].includes(
															property.listingType || ""
													  ) && property.salePrice
														? formatCurrency(property.salePrice)
														: ["rent", "both"].includes(
																property.listingType || ""
														  ) && property.monthlyRent
														? formatCurrency(property.monthlyRent)
														: "-"
													: property.pricePerUnit ?? "-"}
											</p>
											<p className="text-xs text-gray-500">
												{property.totalUnits === 0
													? ["sell", "both"].includes(
															property.listingType || ""
													  ) && property.salePrice
														? "Sale Price"
														: ["rent", "both"].includes(
																property.listingType || ""
														  ) && property.monthlyRent
														? "Monthly Rent"
														: "Price"
													: property.listingType === "sell"
													? "Sale Price Range"
													: "Rent Range"}
											</p>
										</div>
									</div>
									<div className="space-y-1">
										<p className="text-sm font-medium text-gray-700">
											Amenities:
										</p>
										<div className="flex flex-wrap gap-1">
											{(property.amenities ?? []).length > 0 ? (
												property.amenities.slice(0, 3).map((amenity, i) => (
													<Badge
														key={i}
														variant="outline"
														className="text-xs text-gray-600"
													>
														{amenity}
													</Badge>
												))
											) : (
												<Badge
													variant="outline"
													className="text-xs text-gray-500"
												>
													No amenities available
												</Badge>
											)}
											{(property.amenities ?? []).length > 3 && (
												<Badge
													variant="outline"
													className="text-xs text-gray-600"
												>
													+{(property.amenities ?? []).length - 3} more
												</Badge>
											)}
										</div>
									</div>
									{property.listingType !== "sell" && property.minLeaseTerm ? (
										<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-100">
											<p className="text-xs text-blue-600">
												Min Lease: {property.minLeaseTerm} months
											</p>
										</div>
									) : (
										<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-100">
											<p className="text-xs text-blue-600">
												No rental information available
											</p>
										</div>
									)}
									<div className="flex justify-center space-x-2 pt-2">
										<Button
											variant="outline"
											size="sm"
											className="flex-1 border-gray-300 hover:bg-gray-50 text-sm"
											asChild
										>
											<Link
												href={`/dashboard/tenant/properties/${property.id}`}
											>
												<Eye className="h-4 w-4 mr-1" />
												View Details
											</Link>
										</Button>
										{property.totalUnits === 0 ? (
											<>
												{["rent", "both"].includes(
													property.listingType || ""
												) &&
													property.monthlyRent &&
													property.availability !== "occupied" && (
														<Button
															size="sm"
															className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
															asChild
														>
															<Link
																href={`/dashboard/tenant/properties/${property.id}/rent`}
															>
																Rent Now
															</Link>
														</Button>
													)}
												{["sell", "both"].includes(
													property.listingType || ""
												) &&
													property.salePrice &&
													property.availability !== "occupied" && (
														<Button
															size="sm"
															className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
															asChild
														>
															<Link
																href={`/dashboard/tenant/properties/${property.id}/buy`}
															>
																Buy
															</Link>
														</Button>
													)}
											</>
										) : (
											<Button
												size="sm"
												className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
												asChild
											>
												<Link
													href={`/dashboard/tenant/properties/${property.id}/units`}
												>
													View Units
												</Link>
											</Button>
										)}
									</div>
								</CardContent>
							</Card>
						))}
				</div>

				{/* Empty State */}
				{filteredProperties.length === 0 && (
					<Card className="border border-gray-200 text-center py-8">
						<CardContent>
							<Building className="h-12 w-12 text-gray-400 mx-auto mb-2" />
							<h3 className="text-base font-medium text-gray-900 mb-2">
								No properties found
							</h3>
							<p className="text-sm text-gray-600">
								{searchTerm || filterAvailability !== "all"
									? "Try adjusting your search or filter criteria."
									: "No properties available at the moment."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
