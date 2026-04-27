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

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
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
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading units...</p>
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
					<Button
						variant="outline"
						asChild
						className="mt-4 border-gray-300 hover:bg-gray-50 text-sm"
					>
						<Link href={`/dashboard/tenant/properties/${propertyId}`}>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Property Details
						</Link>
					</Button>
				</div>
			</DashboardLayout>
		);
	}

	if (!property) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-400" />
					<h3 className="mt-4 text-base font-medium text-gray-900">
						Property Not Found
					</h3>
					<p className="text-sm text-gray-600">
						The requested property could not be found.
					</p>
					<Button
						variant="outline"
						asChild
						className="mt-4 border-gray-300 hover:bg-gray-50 text-sm"
					>
						<Link href="/dashboard/tenant/properties">
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Properties
						</Link>
					</Button>
				</div>
			</DashboardLayout>
		);
	}

	const availableUnits = units.filter((unit) => unit.status === "vacant");

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex items-center space-x-2 mb-2">
						<Button
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-50 text-sm"
						>
							<Link href={`/dashboard/tenant/properties/${propertyId}`}>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Property Details
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Available Units
						</h1>
						<p className="text-sm text-gray-600 flex items-center">
							<Building className="h-4 w-4 mr-1" />
							{property.name}
						</p>
						<p className="text-xs text-gray-500 flex items-center mt-1">
							<MapPin className="h-3 w-3 mr-1" />
							{property.address}
						</p>
					</div>
				</div>

				{/* Available Units Grid */}
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
					{availableUnits.map((unit, index) => (
						<Card
							key={unit.id}
							className="border border-gray-200 hover:shadow-md transition-shadow duration-200"
						>
							<div className="relative">
								{unit.images && unit.images.length > 0 ? (
									<img
										src={`${backendUrl.replace(/\/$/, "")}${unit.images[0]}`}
										alt={`Unit ${unit.unitNumber}`}
										className="w-full h-40 object-cover rounded-t-lg"
										loading="lazy"
										onError={(e) =>
											(e.currentTarget.src = "/default-unit-image.jpg")
										}
									/>
								) : (
									<div className="flex flex-col justify-center items-center h-40 bg-gray-50 rounded-t-lg">
										<Home className="h-10 w-10 text-gray-400" />
										<p className="text-xs text-gray-600 mt-2">
											No images available
										</p>
									</div>
								)}
								<div className="absolute top-2 left-2 flex space-x-1">
									<Badge className="bg-emerald-500 text-white text-xs">
										{unit.status === "vacant" ? "Available" : "Occupied"}
									</Badge>
									{unit.listingType === "rent" && (
										<Badge className="bg-blue-500 text-white text-xs">
											For Rent
										</Badge>
									)}
									{unit.listingType === "sell" && (
										<Badge className="bg-blue-500 text-white text-xs">
											For Sale
										</Badge>
									)}
									{unit.listingType === "both" && (
										<Badge className="bg-blue-500 text-white text-xs">
											For Rent & Sale
										</Badge>
									)}
								</div>
								<Badge className="absolute top-2 right-2 bg-blue-500 text-white text-xs">
									Floor {unit.floor}
								</Badge>
							</div>

							<CardHeader className="p-3">
								<div className="flex items-start justify-between">
									<div>
										<CardTitle className="text-base font-medium text-gray-900 truncate">
											Unit {unit.unitNumber}
										</CardTitle>
										<CardDescription className="text-xs text-gray-600 truncate max-w-[200px]">
											{unit.area} • {unit.bedrooms} bed • {unit.bathrooms} bath
										</CardDescription>
									</div>
									<div className="text-right">
										{unit.listingType === "rent" && (
											<div>
												<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
													{formatCurrency(unit.monthlyRent ?? 0)}
												</p>
												<p className="text-xs text-gray-500">per month</p>
											</div>
										)}
										{unit.listingType === "sell" && (
											<div>
												<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
													{formatCurrency(unit.salePrice ?? 0)}
												</p>
												<p className="text-xs text-gray-500">Sale Price</p>
											</div>
										)}
										{unit.listingType === "both" && (
											<div className="flex flex-col space-y-1">
												<div>
													<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
														{formatCurrency(unit.monthlyRent ?? 0)}
													</p>
													<p className="text-xs text-gray-500">per month</p>
												</div>
												<div>
													<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
														{formatCurrency(unit.salePrice ?? 0)}
													</p>
													<p className="text-xs text-gray-500">Sale Price</p>
												</div>
											</div>
										)}
									</div>
								</div>
							</CardHeader>

							<CardContent className="p-3 space-y-3">
								<div className="grid grid-cols-3 gap-2 text-center">
									<div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
										<Bed className="h-4 w-4 text-blue-600 mx-auto mb-1" />
										<p className="text-xs font-medium text-gray-700">
											{unit.bedrooms}
										</p>
										<p className="text-xs text-gray-500">
											Bedroom{unit.bedrooms > 1 ? "s" : ""}
										</p>
									</div>
									<div className="p-2 rounded-lg bg-purple-50 border border-purple-100">
										<Bath className="h-4 w-4 text-purple-600 mx-auto mb-1" />
										<p className="text-xs font-medium text-gray-700">
											{unit.bathrooms}
										</p>
										<p className="text-xs text-gray-500">
											Bathroom{unit.bathrooms > 1 ? "s" : ""}
										</p>
									</div>
									<div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100">
										<Home className="h-4 w-4 text-emerald-600 mx-auto mb-1" />
										<p className="text-xs font-medium text-gray-700">
											{unit.area} m²
										</p>
										<p className="text-xs text-gray-500">Total Area</p>
									</div>
								</div>

								{unit.description ? (
									<p className="text-xs text-gray-600 leading-relaxed truncate max-w-full">
										{unit.description}
									</p>
								) : (
									<div className="flex flex-col justify-center items-center p-2 bg-gray-50 rounded-lg">
										<Home className="h-5 w-5 text-gray-400 mb-1" />
										<p className="text-xs text-gray-500">
											No description available
										</p>
									</div>
								)}

								{Array.isArray(property.amenities) &&
								property.amenities.length > 0 ? (
									<div className="space-y-1">
										<p className="text-xs font-medium text-gray-700">
											Unit Features:
										</p>
										<div className="flex flex-wrap gap-1">
											{property.amenities.slice(0, 3).map((amenity, i) => (
												<Badge
													key={i}
													variant="outline"
													className="text-xs text-gray-600"
												>
													{amenity}
												</Badge>
											))}
											{property.amenities.length > 3 && (
												<Badge
													variant="outline"
													className="text-xs text-gray-600"
												>
													+{property.amenities.length - 3} more
												</Badge>
											)}
										</div>
									</div>
								) : (
									<div className="flex flex-col justify-center items-center p-2 bg-gray-50 rounded-lg">
										<Home className="h-5 w-5 text-gray-400 mb-1" />
										<p className="text-xs text-gray-500">
											No amenities available
										</p>
									</div>
								)}

								{["rent", "both"].includes(unit.listingType) ||
								["sell", "both"].includes(unit.listingType) ||
								unit.deposit ||
								unit.availableFrom ? (
									<div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
										<div className="grid grid-cols-2 gap-2 text-xs">
											{["rent", "both"].includes(unit.listingType) && (
												<div>
													<p className="text-gray-600">Monthly Rent:</p>
													<p className="font-medium text-emerald-600 truncate max-w-[150px]">
														{formatCurrency(unit.monthlyRent ?? 0)}
													</p>
												</div>
											)}
											{["sell", "both"].includes(unit.listingType) && (
												<div>
													<p className="text-gray-600">Sale Price:</p>
													<p className="font-medium text-emerald-600 truncate max-w-[150px]">
														{formatCurrency(unit.salePrice ?? 0)}
													</p>
												</div>
											)}
											<div>
												<p className="text-gray-600">Security Deposit:</p>
												<p className="font-medium text-gray-700 truncate max-w-[150px]">
													{formatCurrency(unit.deposit ?? 0)}
												</p>
											</div>
											<div>
												<p className="text-gray-600">Available From:</p>
												<p className="font-medium text-gray-700">
													{unit.availableFrom
														? new Date(unit.availableFrom).toLocaleDateString()
														: "N/A"}
												</p>
											</div>
											<div>
												<p className="text-gray-600">Lease Term:</p>
												<p className="font-medium text-gray-700">12 months</p>
											</div>
										</div>
									</div>
								) : (
									<div className="flex flex-col justify-center items-center p-2 bg-gray-50 rounded-lg">
										<Home className="h-5 w-5 text-gray-400 mb-1" />
										<p className="text-xs text-gray-500">
											No financial information available
										</p>
									</div>
								)}

								<div className="flex space-x-2 pt-2">
									<Button
										variant="outline"
										size="sm"
										className="flex-1 border-gray-300 hover:bg-gray-50 text-sm"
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
												className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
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
												className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm"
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
					))}
				</div>

				{availableUnits.length === 0 && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 text-center py-8">
						<CardContent>
							<Home className="h-10 w-10 text-gray-400 mx-auto mb-2" />
							<h3 className="text-base font-medium text-gray-900 mb-2">
								No Available Units
							</h3>
							<p className="text-sm text-gray-600 mb-3">
								All units in this property are currently occupied. You can join
								the waiting list to be notified when units become available.
							</p>
							<Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
								Join Waiting List
							</Button>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
