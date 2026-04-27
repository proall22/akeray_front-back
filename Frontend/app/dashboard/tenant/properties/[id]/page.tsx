"use client";

import React, { useState, useEffect, useRef } from "react";
import {
	Building,
	MapPin,
	Star,
	Users,
	DollarSign,
	ArrowLeft,
	Heart,
	Phone,
	Mail,
	Calendar,
	Info,
	Eye,
	ZoomIn,
	ZoomOut,
	ChevronLeft,
	ChevronRight,
	X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";

type OwnerType = "individual" | "company" | "other";

interface LocationType {
	city: string;
	state: string;
	country: string;
	address: string;
	nearby?: string[];
	transportation?: string[];
}

interface Property {
	id: string;
	name: string;
	address: string;
	totalUnits: number;
	occupiedUnits: number;
	monthlyRevenue: number;
	description: string;
	pricePerUnit: number;
	bedrooms?: number;
	bathrooms?: number;
	squareMeters?: number;
	amenities?: string[];
	images?: string[];
	rating?: number;
	reviews?: number;
	type?: string;
	status?: string;
	featured?: boolean;
	owner?: Owner;
	location?: LocationType;
	propertyType: string;
	availableUnits?: number;
	yearBuilt?: string;
}

interface Tenant {
	id: number;
	firstname: string;
	unit: string;
	phone: string;
	email: string;
	leaseStart: string;
	leaseEnd: string;
	monthlyRent: number;
	status: string;
	avatar: string;
}

interface Owner {
	firstname: string;
	lastname: string;
	type: OwnerType;
	avatar?: string;
	phone?: string;
	email?: string;
	company?: string;
}

interface Unit {
	id: number;
	unitNumber: string;
	floor?: number;
	bedrooms?: number;
	bathrooms?: number;
	squareMeters?: number;
	rentPrice?: number;
	status?: string;
	tenantId?: number;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function PropertyDetailsPage() {
	const { id } = useParams();
	const { toast } = useToast();

	const [property, setProperty] = useState<Property | null>(null);
	const [tenants, setTenants] = useState<Tenant[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedImage, setSelectedImage] = useState(0);
	const [isFavorite, setIsFavorite] = useState(false);
	const [units, setUnits] = useState<Unit[]>([]);
	const [isFullScreenImageOpen, setIsFullScreenImageOpen] = useState(false);
	const [zoomLevel, setZoomLevel] = useState(1);
	const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
	const [isDragging, setIsDragging] = useState(false);
	const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
	const imageRef = useRef<HTMLImageElement>(null);

	const backendUrl = "http://localhost:5000";

	useEffect(() => {
		async function fetchData() {
			if (!id) return;
			try {
				setLoading(true);
				setError(null);

				const token = localStorage.getItem("accessToken") || "";

				const [propertyRes, unitsRes] = await Promise.all([
					axios.get<Property>(`${backendUrl}/tenant/properties/${id}`, {
						headers: { Authorization: `Bearer ${token}` },
					}),
					axios.get<Unit[]>(`${backendUrl}/properties/${id}/units`, {
						headers: { Authorization: `Bearer ${token}` },
					}),
				]);

				setProperty(propertyRes.data);
				setUnits(unitsRes.data);
			} catch (err: any) {
				setError(
					err.response?.data?.message ||
						err.message ||
						"Failed to load property data."
				);
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, [id]);

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (!isFullScreenImageOpen) return;
			switch (e.key) {
				case "Escape":
					handleCloseFullScreenImage();
					break;
				case "ArrowLeft":
					handlePrevImage(e as any);
					break;
				case "ArrowRight":
					handleNextImage(e as any);
					break;
				case "+":
				case "=":
					handleZoomIn(e as any);
					break;
				case "-":
					handleZoomOut(e as any);
					break;
			}
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [isFullScreenImageOpen, selectedImage, zoomLevel]);

	const toggleFavorite = () => {
		setIsFavorite(!isFavorite);
		toast({
			title: isFavorite ? "Removed from favorites" : "Added to favorites",
		});
	};

	const handleImageClick = () => {
		setIsFullScreenImageOpen(true);
		setZoomLevel(1);
		setDragPosition({ x: 0, y: 0 });
	};

	const handleCloseFullScreenImage = () => {
		setIsFullScreenImageOpen(false);
		setZoomLevel(1);
		setDragPosition({ x: 0, y: 0 });
	};

	const handleZoomIn = (e: React.MouseEvent) => {
		e.stopPropagation();
		setZoomLevel((prev) => Math.min(prev + 0.2, 3));
	};

	const handleZoomOut = (e: React.MouseEvent) => {
		e.stopPropagation();
		setZoomLevel((prev) => Math.max(prev - 0.2, 1));
	};

	const handlePrevImage = (e: React.MouseEvent) => {
		e.stopPropagation();
		setSelectedImage((prev) =>
			prev === 0 ? (property?.images?.length || 1) - 1 : prev - 1
		);
		setZoomLevel(1);
		setDragPosition({ x: 0, y: 0 });
	};

	const handleNextImage = (e: React.MouseEvent) => {
		e.stopPropagation();
		setSelectedImage((prev) =>
			prev === (property?.images?.length || 1) - 1 ? 0 : prev + 1
		);
		setZoomLevel(1);
		setDragPosition({ x: 0, y: 0 });
	};

	const handleWheel = (e: React.WheelEvent) => {
		e.stopPropagation();
		if (e.deltaY < 0) {
			setZoomLevel((prev) => Math.min(prev + 0.1, 3));
		} else {
			setZoomLevel((prev) => Math.max(prev - 0.1, 1));
		}
	};

	const handleMouseDown = (e: React.MouseEvent<HTMLImageElement>) => {
		if (zoomLevel > 1) {
			setIsDragging(true);
			setDragStart({
				x: e.clientX - dragPosition.x,
				y: e.clientY - dragPosition.y,
			});
		}
	};

	const handleMouseMove = (e: React.MouseEvent<HTMLImageElement>) => {
		if (isDragging) {
			setDragPosition({
				x: e.clientX - dragStart.x,
				y: e.clientY - dragStart.y,
			});
		}
	};

	const handleMouseUp = () => {
		setIsDragging(false);
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading property details...
					</p>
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
						<Link href="/dashboard/tenant/properties">
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Properties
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

	const availableUnitsCount = units.filter(
		(unit) => unit.status === "vacant"
	).length;
	const availableUnits = availableUnitsCount;
	const occupancyRate =
		property.totalUnits > 0
			? Math.round((property.occupiedUnits / property.totalUnits) * 100)
			: 0;
	const owner = property.owner;
	const images = property.images ?? [];
	const amenities = property.amenities ?? [];
	const location = property.location;

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<div className="flex items-center space-x-2 mb-2">
								<Button
									variant="outline"
									asChild
									className="border-gray-300 hover:bg-gray-50 text-sm"
								>
									<Link href="/dashboard/tenant/properties">
										<ArrowLeft className="h-4 w-4 mr-2" />
										Back to Properties
									</Link>
								</Button>
							</div>
							<h1 className="text-lg font-semibold text-gray-900">
								{property.name}
							</h1>
							<p className="text-sm text-gray-600 flex items-center">
								<MapPin className="h-4 w-4 mr-1" />
								{property.address}
							</p>
							<div className="flex items-center space-x-2 mt-1">
								<div className="flex items-center space-x-1">
									<Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
									<span className="text-sm font-medium text-gray-700">
										{property.rating ?? 0}
									</span>
								</div>
								<span className="text-xs text-gray-500">
									({property.reviews ?? 0} reviews)
								</span>
								<Badge className="bg-emerald-100 text-emerald-800 text-xs">
									{property.type}
								</Badge>
							</div>
						</div>
						<div className="flex space-x-2">
							<Button
								variant="outline"
								onClick={toggleFavorite}
								className={`border-gray-300 hover:bg-gray-50 text-sm ${
									isFavorite ? "bg-red-50" : ""
								}`}
							>
								<Heart
									className={`h-4 w-4 mr-2 ${
										isFavorite ? "fill-red-500 text-red-500" : "text-gray-600"
									}`}
								/>
								{isFavorite ? "Saved" : "Save"}
							</Button>
							<Button
								className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
								asChild
							>
								<Link
									href={`/dashboard/tenant/properties/${property.id}/units`}
								>
									View Available Units
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{/* Property Overview */}
				<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
					{/* Images and Details */}
					<div className="xl:col-span-2 space-y-4">
						{/* Image Gallery */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									Property Images
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Visual showcase of the property
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-3">
									<div className="relative">
										{images.length > 0 ? (
											<>
												<img
													src={`${backendUrl.replace(/\/$/, "")}${
														images[selectedImage]
													}`}
													alt={`Property ${selectedImage + 1}`}
													className="w-full h-64 object-cover rounded-lg"
													loading="lazy"
													onError={(e) =>
														(e.currentTarget.src = "/default.jpg")
													}
													onClick={handleImageClick}
												/>
												<button
													onClick={handleImageClick}
													className="absolute top-2 right-2 p-1 bg-white/80 rounded-full hover:bg-white"
													aria-label="View image in full screen"
												>
													<Eye className="h-4 w-4 text-gray-600" />
												</button>
												<div className="absolute top-2 left-2">
													<Badge className="bg-white/80 text-gray-700 text-xs">
														{selectedImage + 1} / {images.length}
													</Badge>
												</div>
											</>
										) : (
											<div className="flex flex-col justify-center items-center h-64 bg-gray-50 rounded-lg">
												<Building className="h-10 w-10 text-gray-400" />
												<p className="text-sm text-gray-600 mt-2">
													No images available
												</p>
											</div>
										)}
									</div>
									{images.length > 0 && (
										<div className="grid grid-cols-4 gap-2">
											{images.map((image, index) => (
												<button
													key={index}
													onClick={() => setSelectedImage(index)}
													className={`relative rounded-md overflow-hidden ${
														selectedImage === index
															? "ring-2 ring-emerald-500"
															: "hover:ring-2 hover:ring-gray-300"
													}`}
												>
													<img
														src={`${backendUrl.replace(/\/$/, "")}${image}`}
														alt={`Thumbnail ${index + 1}`}
														className="w-full h-16 object-cover"
														onError={(e) =>
															(e.currentTarget.src = "/default.jpg")
														}
													/>
												</button>
											))}
										</div>
									)}
								</div>
							</CardContent>
						</Card>

						{/* Full-Screen Image Viewer */}
						{isFullScreenImageOpen && (
							<div
								className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
								onClick={handleCloseFullScreenImage}
							>
								<div className="relative flex items-center justify-center">
									<img
										ref={imageRef}
										src={`${backendUrl.replace(/\/$/, "")}${
											images[selectedImage]
										}`}
										alt={`Property ${selectedImage + 1}`}
										className="max-w-[90vw] max-h-[90vh] object-contain cursor-move"
										style={{
											transform: `scale(${zoomLevel}) translate(${dragPosition.x}px, ${dragPosition.y}px)`,
										}}
										onError={(e) => (e.currentTarget.src = "/default.jpg")}
										onClick={(e) => e.stopPropagation()}
										onWheel={handleWheel}
										onMouseDown={handleMouseDown}
										onMouseMove={handleMouseMove}
										onMouseUp={handleMouseUp}
										onMouseLeave={handleMouseUp}
									/>
									<button
										onClick={handleCloseFullScreenImage}
										className="absolute top-2 right-2 p-1 bg-white/80 rounded-full hover:bg-white"
										aria-label="Close full-screen image"
									>
										<X className="h-4 w-4 text-gray-600" />
									</button>
									{images.length > 1 && (
										<>
											<button
												onClick={handlePrevImage}
												className="absolute left-2 top-1/2 transform -translate-y-1/2 p-1 bg-white/80 rounded-full hover:bg-white"
												aria-label="Previous image"
											>
												<ChevronLeft className="h-4 w-4 text-gray-600" />
											</button>
											<button
												onClick={handleNextImage}
												className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1 bg-white/80 rounded-full hover:bg-white"
												aria-label="Next image"
											>
												<ChevronRight className="h-4 w-4 text-gray-600" />
											</button>
										</>
									)}
									<div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
										<button
											onClick={handleZoomIn}
											className="p-1 bg-white/80 rounded-full hover:bg-white"
											aria-label="Zoom in"
										>
											<ZoomIn className="h-4 w-4 text-gray-600" />
										</button>
										<button
											onClick={handleZoomOut}
											className="p-1 bg-white/80 rounded-full hover:bg-white"
											aria-label="Zoom out"
										>
											<ZoomOut className="h-4 w-4 text-gray-600" />
										</button>
										<Badge className="bg-white/80 text-gray-700 text-xs">
											{selectedImage + 1} / {images.length}
										</Badge>
									</div>
								</div>
							</div>
						)}

						{/* Property Description */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									About This Property
								</CardTitle>
							</CardHeader>
							<CardContent className="p-3">
								<p className="text-sm text-gray-600 leading-relaxed mb-3">
									{property.description || "No description available."}
								</p>
								<div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
									<div className="text-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
										<Building className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{property.totalUnits}
										</p>
										<p className="text-xs text-gray-500">Total Units</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-100">
										<Users className="h-5 w-5 text-blue-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{availableUnits} unit{availableUnits > 1 ? "s" : ""}
										</p>
										<p className="text-xs text-gray-500">Available</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-purple-50 border border-purple-100">
										<Calendar className="h-5 w-5 text-purple-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{property.yearBuilt || "N/A"}
										</p>
										<p className="text-xs text-gray-500">Year Built</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-yellow-50 border border-yellow-100">
										<Star className="h-5 w-5 text-yellow-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{property.rating ?? "N/A"}
										</p>
										<p className="text-xs text-gray-500">Rating</p>
									</div>
								</div>
								<Separator className="my-3" />
								<div>
									<h4 className="text-sm font-medium text-gray-700 mb-2">
										Property Amenities
									</h4>
									{amenities.length > 0 ? (
										<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
											{amenities.map((amenity, index) => (
												<div
													key={index}
													className="flex items-center space-x-1 p-2 rounded-lg bg-emerald-50 border border-emerald-100"
												>
													<div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
													<span className="text-xs text-gray-600 truncate">
														{amenity}
													</span>
												</div>
											))}
										</div>
									) : (
										<div className="flex flex-col justify-center items-center p-3 bg-gray-50 rounded-lg">
											<Building className="h-6 w-6 text-gray-400 mb-1" />
											<p className="text-xs text-gray-500">
												No amenities available
											</p>
										</div>
									)}
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Sidebar */}
					<div className="xl:col-span-1 space-y-4">
						{/* Property Owner */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									Property Owner
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Contact information
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-3">
									<div className="flex items-center space-x-3 p-2 rounded-lg bg-purple-50 border border-purple-100">
										<Avatar className="h-10 w-10">
											{owner?.avatar ? (
												<AvatarImage src={owner.avatar} />
											) : (
												<AvatarFallback className="bg-purple-100 text-purple-600">
													{owner?.firstname
														? owner.firstname
																.split(" ")
																.map((n) => n[0])
																.join("")
														: "PO"}
												</AvatarFallback>
											)}
										</Avatar>
										<div className="flex-1">
											<p className="text-sm font-medium text-gray-700 truncate">
												{owner?.firstname || "Unknown Owner"}
											</p>
											<p className="text-xs text-gray-500">Property Owner</p>
											<p className="text-xs text-purple-600 truncate">
												{owner?.company || "No company info"}
											</p>
										</div>
									</div>
									<div className="space-y-2">
										<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50">
											<div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
												<Phone className="h-4 w-4 text-emerald-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-700 truncate max-w-[200px]">
													{owner?.phone || "No phone available"}
												</p>
												<p className="text-xs text-gray-500">Phone</p>
											</div>
										</div>
										<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50">
											<div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center">
												<Mail className="h-4 w-4 text-blue-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-700 truncate max-w-[200px]">
													{owner?.email || "No email available"}
												</p>
												<p className="text-xs text-gray-500">Email</p>
											</div>
										</div>
									</div>
									<Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
										Contact Owner
									</Button>
								</div>
							</CardContent>
						</Card>

						{/* Location Info */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									Location & Nearby
								</CardTitle>
								<CardDescription className="text-xs text-gray-600 truncate">
									{property.address}
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-3">
									<div>
										<h4 className="text-sm font-medium text-gray-700 mb-2">
											Nearby Places
										</h4>
										{location?.nearby?.length ? (
											<div className="space-y-1">
												{location.nearby.map((place, index) => (
													<div
														key={index}
														className="flex items-center space-x-1 text-sm"
													>
														<div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
														<span className="text-xs text-gray-600 truncate max-w-[200px]">
															{place}
														</span>
													</div>
												))}
											</div>
										) : (
											<div className="flex flex-col justify-center items-center p-3 bg-gray-50 rounded-lg">
												<Building className="h-6 w-6 text-gray-400 mb-1" />
												<p className="text-xs text-gray-500">
													No nearby places available
												</p>
											</div>
										)}
									</div>
									<Separator />
									<div>
										<h4 className="text-sm font-medium text-gray-700 mb-2">
											Transportation
										</h4>
										{location?.transportation?.length ? (
											<div className="space-y-1">
												{location.transportation.map((transport, index) => (
													<div
														key={index}
														className="flex items-center space-x-1 text-sm"
													>
														<div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
														<span className="text-xs text-gray-600 truncate max-w-[200px]">
															{transport}
														</span>
													</div>
												))}
											</div>
										) : (
											<div className="flex flex-col justify-center items-center p-3 bg-gray-50 rounded-lg">
												<Building className="h-6 w-6 text-gray-400 mb-1" />
												<p className="text-xs text-gray-500">
													No transportation info available
												</p>
											</div>
										)}
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Action Section */}
				{availableUnits > 0 ? (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4 text-center">
							<h3 className="text-base font-medium text-gray-900 mb-2">
								Ready to Make This Your Home?
							</h3>
							<p className="text-sm text-gray-600 mb-3">
								{availableUnits} unit{availableUnits > 1 ? "s" : ""} available
								for rent
							</p>
							<div className="flex flex-col sm:flex-row gap-2 justify-center">
								<Button
									className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
									asChild
								>
									<Link
										href={`/dashboard/tenant/properties/${property.id}/units`}
									>
										View Available Units
									</Link>
								</Button>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-gray-50 text-sm"
								>
									Schedule Property Tour
								</Button>
							</div>
						</CardContent>
					</Card>
				) : (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-4 text-center">
							<Info className="h-6 w-6 text-gray-400 mx-auto mb-2" />
							<h3 className="text-base font-medium text-gray-900 mb-2">
								No Units Available
							</h3>
							<p className="text-sm text-gray-600">
								No units are currently available for rent.
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
