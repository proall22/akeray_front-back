"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { Building, MapPin, ArrowLeft, Home, Bed, Bath } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";

interface Unit {
	id: number;
	unitNumber: string;
	floor: number;
	bedrooms: number;
	bathrooms: number;
	area: string;
	listingType: string;
	monthlyRent: number;
	salePrice: number;
	deposit: number;
	status: string;
	description: string;
	amenities: string[];
	images: string[];
	availableFrom: string | null;
}

interface Property {
	id: number;
	name: string;
	address: string;
	amenities: string[];
}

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

export default function PropertyUnitsPage() {
	const params = useParams();
	const propertyId = Array.isArray(params.id) ? params.id[0] : params.id;
	const [units, setUnits] = useState<Unit[]>([]);
	const [property, setProperty] = useState<Property | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const backendUrl = "http://localhost:5000";

	useEffect(() => {
		if (!propertyId) return;

		async function fetchData() {
			setLoading(true);
			setError(null);

			try {
				const token = localStorage.getItem("accessToken") || "";

				const [propertyResponse, unitsResponse] = await Promise.all([
					axios.get<Property>(`${backendUrl}/tenant/properties/${propertyId}`, {
						headers: { Authorization: `Bearer ${token}` },
					}),
					axios.get<Unit[]>(`${backendUrl}/properties/${propertyId}/units`, {
						headers: { Authorization: `Bearer ${token}` },
					}),
				]);

				setProperty(propertyResponse.data);
				const unitsWithArea = unitsResponse.data.map((unit) => ({
					...unit,
					area: (unit.area || (unit as any).size)?.toString() || "N/A",
				}));
				setUnits(unitsWithArea);
			} catch (err: any) {
				setError(err.message || "Failed to load property or units");
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, [propertyId]);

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
					<p className="text-red-600 text-lg font-medium">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	if (!property) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-64 space-y-4">
					<Building className="h-12 w-12 text-gray-400" />
					<h3 className="text-lg font-medium text-gray-900">
						Property Not Found
					</h3>
					<p className="text-gray-600">
						The requested property could not be found.
					</p>
				</div>
			</DashboardLayout>
		);
	}

	const availableUnits = units.filter((unit) => unit.status === "vacant");

	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex items-center space-x-4 mb-6">
						<Button
							variant="outline"
							asChild
							className="!border-emerald-300 hover:bg-emerald-50"
						>
							<Link href={`/dashboard/tenant/properties/${propertyId}`}>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Property Details
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
							Available Units
						</h1>
						<p className="text-lg text-gray-600 flex items-center">
							<Building className="h-5 w-5 mr-2" />
							{property.name}
						</p>
						<p className="text-sm text-gray-500 flex items-center mt-1">
							<MapPin className="h-4 w-4 mr-1" />
							{property.address}
						</p>
					</div>
				</div>

				{/* Available Units Grid */}
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
					{availableUnits.map((unit, index) => (
						<div
							key={unit.id}
							className="animate-in fade-in slide-in-from-bottom-4 duration-700"
							style={{
								animationDelay: `${index * 200 + 300}ms`,
								animationFillMode: "forwards",
							}}
						>
							<Card className="hover:shadow-xl transition-all duration-500 group cursor-pointer transform hover:scale-105 bg-white/90 backdrop-blur-sm">
								<div className="relative">
									{unit.images && unit.images.length > 0 ? (
										<img
											src={`${backendUrl.replace(/\/$/, "")}${unit.images[0]}`}
											alt={`Unit ${unit.unitNumber}`}
											className="w-full h-48 object-cover rounded-t-lg"
											loading="lazy"
											onError={(e) => {
												(e.currentTarget as HTMLImageElement).src =
													"/default-unit-image.jpg";
											}}
										/>
									) : (
										<div className="flex flex-col justify-center items-center h-48 bg-gray-100 rounded-t-lg">
											<Home className="h-12 w-12 text-gray-400" />
											<p className="text-gray-600 text-sm mt-2">
												No images available
											</p>
										</div>
									)}
									<div className="absolute top-3 left-3 flex space-x-2">
										<Badge className="bg-emerald-500 text-white">
											{unit.status === "vacant" ? "Available" : "Occupied"}
										</Badge>
										{unit.listingType === "rent" && (
											<Badge className="bg-blue-500 text-white">For Rent</Badge>
										)}
										{unit.listingType === "sell" && (
											<Badge className="bg-blue-500 text-white">For Sale</Badge>
										)}
										{unit.listingType === "both" && (
											<Badge className="bg-blue-500 text-white">
												For Rent & Sale
											</Badge>
										)}
									</div>
									<Badge className="absolute top-3 right-3 bg-blue-500 text-white">
										Floor {unit.floor}
									</Badge>
								</div>

								<CardHeader className="pb-3">
									<div className="flex items-start justify-between">
										<div>
											<CardTitle className="text-xl font-semibold">
												Unit {unit.unitNumber}
											</CardTitle>
											<CardDescription className="mt-1">
												{unit.area} • {unit.bedrooms} bed • {unit.bathrooms}{" "}
												bath
											</CardDescription>
										</div>
										<div className="text-right">
											{unit.listingType === "rent" && (
												<TooltipProvider>
													<Tooltip>
														<TooltipTrigger asChild>
															<div>
																<p className="text-2xl font-bold text-emerald-600">
																	{formatCurrency(unit.monthlyRent ?? 0).short}
																</p>
																<p className="text-sm text-gray-500">
																	per month
																</p>
															</div>
														</TooltipTrigger>
														<TooltipContent>
															<p>
																{formatCurrency(unit.monthlyRent ?? 0).full}
															</p>
														</TooltipContent>
													</Tooltip>
												</TooltipProvider>
											)}
											{unit.listingType === "sell" && (
												<TooltipProvider>
													<Tooltip>
														<TooltipTrigger asChild>
															<div>
																<p className="text-2xl font-bold text-emerald-600">
																	{formatCurrency(unit.salePrice ?? 0).short}
																</p>
																<p className="text-sm text-gray-500">
																	Sale Price
																</p>
															</div>
														</TooltipTrigger>
														<TooltipContent>
															<p>{formatCurrency(unit.salePrice ?? 0).full}</p>
														</TooltipContent>
													</Tooltip>
												</TooltipProvider>
											)}
											{unit.listingType === "both" && (
												<div className="flex justify-end space-x-4">
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<div>
																	<p className="text-2xl font-bold text-emerald-600">
																		{
																			formatCurrency(unit.monthlyRent ?? 0)
																				.short
																		}
																	</p>
																	<p className="text-sm text-gray-500">
																		per month
																	</p>
																</div>
															</TooltipTrigger>
															<TooltipContent>
																<p>
																	{formatCurrency(unit.monthlyRent ?? 0).full}
																</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<div>
																	<p className="text-2xl font-bold text-emerald-600">
																		{formatCurrency(unit.salePrice ?? 0).short}
																	</p>
																	<p className="text-sm text-gray-500">
																		Sale Price
																	</p>
																</div>
															</TooltipTrigger>
															<TooltipContent>
																<p>
																	{formatCurrency(unit.salePrice ?? 0).full}
																</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
												</div>
											)}
										</div>
									</div>
								</CardHeader>

								<CardContent className="space-y-4">
									{/* Unit Details */}
									<div className="grid grid-cols-3 gap-4 text-center">
										<div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
											<Bed className="h-5 w-5 text-blue-600 mx-auto mb-1" />
											<p className="text-sm font-medium">{unit.bedrooms}</p>
											<p className="text-xs text-gray-500">
												Bedroom{unit.bedrooms > 1 ? "s" : ""}
											</p>
										</div>
										<div className="p-3 rounded-xl bg-purple-50 border border-purple-200">
											<Bath className="h-5 w-5 text-purple-600 mx-auto mb-1" />
											<p className="text-sm font-medium">{unit.bathrooms}</p>
											<p className="text-xs text-gray-500">
												Bathroom{unit.bathrooms > 1 ? "s" : ""}
											</p>
										</div>
										<div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
											<Home className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
											<p className="text-sm font-medium">{unit.area} m²</p>
											<p className="text-xs text-gray-500">Total Area</p>
										</div>
									</div>

									{/* Description */}
									{unit.description ? (
										<p className="text-gray-600 text-sm leading-relaxed">
											{unit.description}
										</p>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Home className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No description available
											</p>
										</div>
									)}

								{/* Amenities */}
{Array.isArray(property.amenities) && property.amenities.length > 0 ? (
  <div className="space-y-2">
    <p className="text-sm font-medium text-gray-700">
      Unit Features:
    </p>
    <div className="flex flex-wrap gap-1">
      {property.amenities.map((amenity, i) => (
        <Badge key={i} variant="outline" className="text-xs">
          {amenity}
        </Badge>
      ))}
    </div>
  </div>
) : (
  <div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
    <Home className="h-8 w-8 text-gray-400 mb-2" />
    <p className="text-gray-500 text-sm">
      No amenities available
    </p>
  </div>
)}


									{/* Financial Info */}
									{["rent", "both"].includes(unit.listingType) ||
									["sell", "both"].includes(unit.listingType) ||
									unit.deposit ||
									unit.availableFrom ? (
										<div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
											<div className="grid grid-cols-2 gap-4 text-sm">
												{["rent", "both"].includes(unit.listingType) && (
													<div>
														<p className="text-gray-600">Monthly Rent:</p>
														<TooltipProvider>
															<Tooltip>
																<TooltipTrigger asChild>
																	<p className="font-semibold text-emerald-600">
																		{
																			formatCurrency(unit.monthlyRent ?? 0)
																				.short
																		}
																	</p>
																</TooltipTrigger>
																<TooltipContent>
																	<p>
																		{formatCurrency(unit.monthlyRent ?? 0).full}
																	</p>
																</TooltipContent>
															</Tooltip>
														</TooltipProvider>
													</div>
												)}
												{["sell", "both"].includes(unit.listingType) && (
													<div>
														<p className="text-gray-600">Sale Price:</p>
														<TooltipProvider>
															<Tooltip>
																<TooltipTrigger asChild>
																	<p className="font-semibold text-emerald-600">
																		{formatCurrency(unit.salePrice ?? 0).short}
																	</p>
																</TooltipTrigger>
																<TooltipContent>
																	<p>
																		{formatCurrency(unit.salePrice ?? 0).full}
																	</p>
																</TooltipContent>
															</Tooltip>
														</TooltipProvider>
													</div>
												)}
												<div>
													<p className="text-gray-600">Security Deposit:</p>
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<p className="font-semibold">
																	{formatCurrency(unit.deposit ?? 0).short}
																</p>
															</TooltipTrigger>
															<TooltipContent>
																<p>{formatCurrency(unit.deposit ?? 0).full}</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
												</div>
												<div>
													<p className="text-gray-600">Available From:</p>
													<p className="font-semibold">
														{unit.availableFrom
															? new Date(
																	unit.availableFrom
															  ).toLocaleDateString()
															: "N/A"}
													</p>
												</div>
												<div>
													<p className="text-gray-600">Lease Term:</p>
													<p className="font-semibold">12 months</p>
												</div>
											</div>
										</div>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Home className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No financial information available
											</p>
										</div>
									)}

									{/* Actions */}
									<div className="flex space-x-2 pt-2">
										<Button
											variant="outline"
											size="sm"
											className="flex-1 bg-transparent"
											asChild
										>
											<Link
												href={`/dashboard/tenant/properties/${propertyId}/units/${unit.id}`}
											>
												View Details
											</Link>
										</Button>
										<div className="flex-1 flex space-x-1">
											{["rent", "both"].includes(unit.listingType) && (
												<Button
													size="sm"
													className="flex-1 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700"
													asChild
												>
													<Link
														href={`/dashboard/tenant/properties/${propertyId}/units/${unit.id}/rent`}
													>
														Rent
													</Link>
												</Button>
											)}
											{["sell", "both"].includes(unit.listingType) && (
												<Button
													size="sm"
													variant="outline"
													className="flex-1 !border-emerald-400 hover:bg-emerald-50"
													asChild
												>
													<Link
														href={`/dashboard/tenant/properties/${propertyId}/units/${unit.id}/buy`}
													>
														Buy
													</Link>
												</Button>
											)}
										</div>
									</div>
								</CardContent>
							</Card>
						</div>
					))}
				</div>

				{/* No Available Units */}
				{availableUnits.length === 0 && (
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="text-center py-12">
							<CardContent>
								<Home className="h-12 w-12 text-gray-400 mx-auto mb-4" />
								<h3 className="text-lg font-medium text-gray-900 mb-2">
									No Available Units
								</h3>
								<p className="text-gray-600 mb-4">
									All units in this property are currently occupied. You can
									join the waiting list to be notified when units become
									available.
								</p>
								<Button className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700">
									Join Waiting List
								</Button>
							</CardContent>
						</Card>
					</div>
				)}
			</div>
		</DashboardLayout>
	);
}
