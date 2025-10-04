"use client";

import axios from "axios";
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
	Sliders,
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
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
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

function formatCurrency(value: number): { short: string; full: string } {
	const full = value.toLocaleString("en-US");
	if (value === 0) return { short: "0 ETB", full: "0 ETB" };
	if (value >= 1e9)
		return { short: `${(value / 1e9).toFixed(1)}B ETB`, full: `${full} ETB` };
	if (value >= 1e6)
		return { short: `${(value / 1e6).toFixed(1)}M ETB`, full: `${full} ETB` };
	if (value >= 1e3)
		return { short: `${(value / 1e3).toFixed(0)}K ETB`, full: `${full} ETB` };
	return { short: `${full} ETB`, full: `${full} ETB` };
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
	const [loading, setLoading] = useState(false);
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
				console.error("Error fetching properties:", message);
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
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
						<div className="w-full h-full bg-white rounded-full m-1"></div>
					</div>
					<p className="text-lg text-gray-600 font-medium animate-pulse">
						Loading properties...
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
								Browse Properties
							</h1>
							<p className="text-lg text-gray-600">
								Discover your perfect home from verified properties
							</p>
							<p className="text-sm text-gray-500">
								Explore available units and submit rental applications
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
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Properties
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{totalProperties}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Building className="h-8 w-8 text-blue-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Available Properties
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{availableProperties}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Users className="h-8 w-8 text-emerald-600" />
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
											Available Units
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{availableUnits}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<DollarSign className="h-8 w-8 text-purple-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											For Sale
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{forSaleProperties}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Home className="h-8 w-8 text-emerald-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-900"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											For Rent
										</p>
										<p className="text-3xl font-bold text-gray-900">
											{forRentProperties}
										</p>
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Home className="h-8 w-8 text-emerald-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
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
								placeholder="Search properties by name or location..."
								className="pl-10"
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
						<div className="flex space-x-2">
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant="outline"
										className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
									>
										<Filter className="h-4 w-4 mr-2" />
										Availability:{" "}
										{filterAvailability === "all" ? "All" : filterAvailability}
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuLabel>Filter by Availability</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										onClick={() => setFilterAvailability("all")}
									>
										All Properties
									</DropdownMenuItem>
									<DropdownMenuItem
										onClick={() => setFilterAvailability("available")}
									>
										Available Units
									</DropdownMenuItem>
									<DropdownMenuItem
										onClick={() => setFilterAvailability("full")}
									>
										Fully Occupied
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant="outline"
										className="border-blue-300 hover:bg-blue-50 bg-transparent"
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
									<DropdownMenuItem
										onClick={() => setFilterListingType("rent")}
									>
										For Rent
									</DropdownMenuItem>
									<DropdownMenuItem
										onClick={() => setFilterListingType("sell")}
									>
										For Sale
									</DropdownMenuItem>
									<DropdownMenuItem
										onClick={() => setFilterListingType("both")}
									>
										Both
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant="outline"
										className="border-purple-300 hover:bg-purple-50 bg-transparent"
									>
										<Filter className="h-4 w-4 mr-2" />
										Lease: {filterMinLease === "all" ? "All" : filterMinLease}
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuLabel>
										Filter by Min Lease Term
									</DropdownMenuLabel>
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
				</div>

				{/* Properties Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{filteredProperties
						.filter((property) => {
							if (property.totalUnits > 0 && property.availableUnits === 0) {
								return false;
							}
							if (
								property.totalUnits === 0 &&
								property.availability === "occupied"
							) {
								return false;
							}
							return true;
						})
						.map((property, index) => (
							<div
								key={property.id}
								className="animate-in fade-in slide-in-from-bottom-4 duration-700"
								style={{
									animationDelay: `${index * 150 + 900}ms`,
									animationFillMode: "forwards",
								}}
							>
								{property.availability !== "occupied" && (
									<Card className="hover:shadow-xl transition-all duration-500 group cursor-pointer transform hover:scale-105 bg-white/90 backdrop-blur-sm">
										<div className="relative">
											<img
												src={
													property.images?.length
														? `${backendUrl}${property.images[0]}`
														: "/default.jpg"
												}
												alt={property.name}
												className="w-full h-48 object-cover rounded-t-lg"
											/>
											<div className="absolute top-3 left-3 flex space-x-2">
												{property.featured && (
													<Badge className="bg-yellow-500 text-white">
														Featured
													</Badge>
												)}
												{(property.totalUnits > 0 &&
													property.availableUnits > 0) ||
												(property.totalUnits === 0 &&
													property.availability !== "occupied") ? (
													<Badge className="bg-emerald-500 text-white">
														Available
													</Badge>
												) : (
													<Badge className="bg-red-500 text-white">Full</Badge>
												)}
												<Badge
													className={
														property.listingType === "rent"
															? "bg-blue-500 text-white"
															: property.listingType === "sell"
															? "bg-emerald-500 text-white"
															: "bg-purple-500 text-white"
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
												className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/80 hover:bg-white"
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

										<CardHeader className="pb-3">
											<div className="flex items-start justify-between">
												<div className="flex-1">
													<CardTitle className="text-lg font-semibold group-hover:text-emerald-600 transition-colors">
														{property.name}
													</CardTitle>
													<CardDescription className="flex items-center mt-1">
														<MapPin className="h-4 w-4 mr-1" />
														{property.address}
													</CardDescription>
												</div>
											</div>
										</CardHeader>

										<CardContent className="space-y-4">
											{/* Rating and Reviews */}
											<div className="flex items-center space-x-2">
												<div className="flex items-center space-x-1">
													<Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
													<span className="font-medium">{property.rating}</span>
												</div>
												<span className="text-sm text-gray-500">
													({property.reviews} views)
												</span>
											</div>

											{/* Stats */}
											<div className="grid grid-cols-3 gap-4 text-center">
												{/* Total Units */}
												<div>
													<div className="flex items-center justify-center mb-1">
														<Building className="h-4 w-4 text-gray-500" />
													</div>
													<p className="text-sm font-medium">
														{property.totalUnits === 0
															? "Standalone Homes"
															: property.totalUnits}
													</p>
													<p className="text-xs text-gray-500">Total Units</p>
												</div>

												{/* Available Units */}
												<div>
													<div className="flex items-center justify-center mb-1">
														<Users className="h-4 w-4 text-gray-500" />
													</div>
													<p className="text-sm font-medium">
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

												{/* Price */}
												<div>
													<div className="flex items-center justify-center mb-1">
														<DollarSign className="h-4 w-4 text-gray-500" />
													</div>
													{property.totalUnits === 0 ? (
														<>
															{["sell", "both"].includes(
																property.listingType || ""
															) && property.salePrice ? (
																<TooltipProvider>
																	<Tooltip>
																		<TooltipTrigger asChild>
																			<p className="text-sm font-medium text-yellow-600">
																				{
																					formatCurrency(property.salePrice)
																						.short
																				}
																			</p>
																		</TooltipTrigger>
																		<TooltipContent>
																			<p>
																				{
																					formatCurrency(property.salePrice)
																						.full
																				}
																			</p>
																		</TooltipContent>
																	</Tooltip>
																</TooltipProvider>
															) : ["rent", "both"].includes(
																	property.listingType || ""
															  ) && property.monthlyRent ? (
																<TooltipProvider>
																	<Tooltip>
																		<TooltipTrigger asChild>
																			<p className="text-sm font-medium">
																				{
																					formatCurrency(property.monthlyRent)
																						.short
																				}
																			</p>
																		</TooltipTrigger>
																		<TooltipContent>
																			<p>
																				{
																					formatCurrency(property.monthlyRent)
																						.full
																				}
																			</p>
																		</TooltipContent>
																	</Tooltip>
																</TooltipProvider>
															) : (
																<p className="text-sm font-medium">-</p>
															)}
															<p className="text-xs text-gray-500">
																{["sell", "both"].includes(
																	property.listingType || ""
																) && property.salePrice
																	? "Sale Price"
																	: ["rent", "both"].includes(
																			property.listingType || ""
																	  ) && property.monthlyRent
																	? "Monthly Rent"
																	: "Price"}
															</p>
														</>
													) : (
														<>
															<TooltipProvider>
																<Tooltip>
																	<TooltipTrigger asChild>
																		<p className="text-sm font-medium">
																			{property.pricePerUnit ?? "-"}
																		</p>
																	</TooltipTrigger>
																	<TooltipContent>
																		<p>{property.pricePerUnit ?? "-"}</p>
																	</TooltipContent>
																</Tooltip>
															</TooltipProvider>
															<p className="text-xs text-gray-500">
																{property.listingType === "sell"
																	? "Sale Price Range"
																	: "Rent Range"}
															</p>
														</>
													)}
												</div>
											</div>

											{/* Amenities */}
											<div className="space-y-2">
												<p className="text-sm font-medium text-gray-700">
													Amenities:
												</p>
												<div className="flex flex-wrap gap-1 justify-center">
													{(property.amenities ?? []).length > 0 ? (
														(property.amenities ?? [])
															.slice(0, 3)
															.map((amenity, i) => (
																<Badge
																	key={i}
																	variant="outline"
																	className="text-xs"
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
														<Badge variant="outline" className="text-xs">
															+{(property.amenities ?? []).length - 3} more
														</Badge>
													)}
												</div>
											</div>

											{/* Lease Term Info */}
											{property.listingType !== "sell" &&
											property.minLeaseTerm ? (
												<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-200">
													<p className="text-xs text-blue-700">
														Min Lease: {property.minLeaseTerm} months
													</p>
												</div>
											) : (
												<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-200">
													<p className="text-xs text-blue-700">
														No rental information available
													</p>
												</div>
											)}

											{/* Actions */}
											<div className="flex justify-center space-x-4 pt-4">
												<Button
													variant="outline"
													size="sm"
													className="flex-1 bg-transparent"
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
																	className="flex-1 bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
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
																	className="flex-1 bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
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
														className="flex-1 bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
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
								)}
							</div>
						))}
				</div>

				{/* Empty State */}
				{filteredProperties.length === 0 && (
					<Card className="text-center py-12">
						<CardContent>
							<Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
							<h3 className="text-lg font-medium text-gray-900 mb-2">
								No properties found
							</h3>
							<p className="text-gray-600 mb-4">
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
