"use client";

import React, { useState, useEffect, useRef } from "react";
import {
	Building,
	MapPin,
	ArrowLeft,
	Home,
	Bed,
	Bath,
	Star,
	Phone,
	Mail,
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
import api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Property {
	id: number;
	name: string;
	address: string;
	amenities?: string[];
	rating?: number;
	owner: Owner;
	reviews?: number;
}

interface Unit {
	id: number;
	unitNumber: string;
	floor?: number;
	bedrooms?: number;
	bathrooms?: number;
	area?: string;
	monthlyRent?: number;
	deposit?: number;
	listingType?: string;
	status?: string;
	description?: string;
	amenities?: string[];
	salePrice?: number;
	images?: string[];
	availableFrom?: string;
	leaseTerm?: string;
	size?: number;
	furnished?: boolean;
	petsAllowed?: boolean;
	smokingAllowed?: boolean;
}

interface Owner {
	firstname: string;
	lastname: string;
	phone: string;
	email: string;
	company?: string;
	avatar?: string;
}

interface Lease {
	id: string;
	startDate: string;
	endDate: string;
	rentAmount: string;
	status: string;
	noticePeriod: string;
	tenant: {
		id: number;
		firstname: string;
		lastname: string;
		email: string;
		phone: string;
		avatar: string;
		profileImage: string;
	};
	property: {
		id: number;
		name: string;
		address: string;
		city: string;
		images: string[];
		ownerId?: number;
		totalUnits: number;
		monthlyRent: number;
		deposit: number;
	};
	unit: {
		id: number;
		unitNumber: string;
		monthlyRent: number;
		deposit: number;
	};
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function UnitDetailsPage() {
	const params = useParams() as {
		id: string;
		unitId: string;
		tenantId: string;
	};
	const propertyId = Number(params.id);
	const unitId = Number(params.unitId);
	const { toast } = useToast();

	const [property, setProperty] = useState<Property | null>(null);
	const [unit, setUnit] = useState<Unit | null>(null);
	const [owner, setOwner] = useState<Owner | null>(null);
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedImage, setSelectedImage] = useState(0);
	const [isFullScreenImageOpen, setIsFullScreenImageOpen] = useState(false);
	const [zoomLevel, setZoomLevel] = useState(1);
	const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
	const [isDragging, setIsDragging] = useState(false);
	const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
	const imageRef = useRef<HTMLImageElement>(null);
	const backendUrl = "http://localhost:5000";

	useEffect(() => {
		if (
			!propertyId ||
			!unitId ||
			isNaN(Number(propertyId)) ||
			isNaN(Number(unitId))
		) {
			setError("Invalid property or unit ID.");
			setLoading(false);
			return;
		}

		async function fetchData() {
			setLoading(true);
			setError(null);

			const token = localStorage.getItem("accessToken") || "";

			try {
				const [propertyRes, unitRes, leaseRes] = await Promise.all([
					axios
						.get<Property>(`${backendUrl}/tenant/properties/${propertyId}`, {
							headers: { Authorization: `Bearer ${token}` },
						})
						.catch((err) => {
							if (err.response?.status === 404) {
								throw new Error("Property not found.");
							}
							throw err;
						}),
					axios
						.get<Unit>(
							`${backendUrl}/properties/${propertyId}/units/${unitId}`,
							{
								headers: { Authorization: `Bearer ${token}` },
							}
						)
						.catch((err) => {
							if (err.response?.status === 404) {
								throw new Error("Unit not found.");
							}
							throw err;
						}),
					api.get<Lease[]>("/tenant/leases").catch((err) => {
						throw new Error("Failed to load lease data.");
					}),
				]);

				setProperty(propertyRes.data);
				setUnit(unitRes.data);
				setOwner(propertyRes.data.owner);
				setLeaseData(leaseRes.data[0] || null);
			} catch (err: any) {
				setError(err.message || "Failed to load data.");
				toast({
					title: "Error",
					description: err.message,
					variant: "destructive",
				});
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, [propertyId, unitId, toast]);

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
			prev === 0 ? (unit?.images?.length || 1) - 1 : prev - 1
		);
		setZoomLevel(1);
		setDragPosition({ x: 0, y: 0 });
	};

	const handleNextImage = (e: React.MouseEvent) => {
		e.stopPropagation();
		setSelectedImage((prev) =>
			prev === (unit?.images?.length || 1) - 1 ? 0 : prev + 1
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

	function calculateLeaseTerm(start: string, end: string): number {
		const startDate = new Date(start);
		const endDate = new Date(end);
		const yearsDiff = endDate.getFullYear() - startDate.getFullYear();
		const monthsDiff = endDate.getMonth() - startDate.getMonth();
		return yearsDiff * 12 + monthsDiff;
	}

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading unit details...</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !property || !unit) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-red-600" />
					<p className="mt-4 text-sm text-red-600">
						{error ||
							(!property && !unit
								? "Invalid property and unit ID."
								: !property
								? "Invalid property ID."
								: "Invalid unit ID.")}
					</p>
					<Button
						variant="outline"
						asChild
						className="mt-4 border-gray-300 hover:bg-gray-50 text-sm"
					>
						<Link href={`/dashboard/tenant/properties/${propertyId}/units`}>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Units
						</Link>
					</Button>
				</div>
			</DashboardLayout>
		);
	}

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
							<Link href={`/dashboard/tenant/properties/${propertyId}/units`}>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Units
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Unit {unit.unitNumber}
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
						<div className="flex space-x-2">
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-gray-50 text-sm"
							>
								Schedule Tour
							</Button>
							{["rent", "both"].includes(unit.listingType ?? "") && (
								<Button
									asChild
									className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
								>
									<Link
										href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/rent`}
									>
										Request to Rent
									</Link>
								</Button>
							)}
							{["sell", "both"].includes(unit.listingType ?? "") && (
								<Button
									asChild
									className="bg-blue-600 hover:bg-blue-700 text-white text-sm"
								>
									<Link
										href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/buy`}
									>
										Request to Buy
									</Link>
								</Button>
							)}
						</div>
					</div>
				</div>

				{/* Unit Overview */}
				<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
					{/* Images and Details */}
					<div className="xl:col-span-2 space-y-4">
						{/* Image Gallery */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									Unit Images
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Visual tour of Unit {unit.unitNumber}
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-3">
									{unit.images && unit.images.length > 0 ? (
										<>
											<div className="relative">
												<img
													src={`${backendUrl.replace(/\/$/, "")}${
														unit.images[selectedImage]
													}`}
													alt={`Unit ${unit.unitNumber} - Image ${
														selectedImage + 1
													}`}
													className="w-full h-64 object-cover rounded-lg"
													loading="lazy"
													onError={(e) =>
														(e.currentTarget.src = "/default-unit-image.jpg")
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
														{selectedImage + 1} / {unit.images.length}
													</Badge>
												</div>
											</div>
											<div className="grid grid-cols-4 gap-2">
												{unit.images.map((imgPath, index) => (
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
															src={`${backendUrl.replace(/\/$/, "")}${imgPath}`}
															alt={`Thumbnail ${index + 1}`}
															className="w-full h-16 object-cover"
															onError={(e) =>
																(e.currentTarget.src =
																	"/default-unit-image.jpg")
															}
														/>
													</button>
												))}
											</div>
										</>
									) : (
										<div className="flex flex-col justify-center items-center h-64 bg-gray-50 rounded-lg">
											<Home className="h-10 w-10 text-gray-400" />
											<p className="text-xs text-gray-600 mt-2">
												No images available
											</p>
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
											unit.images?.[selectedImage]
										}`}
										alt={`Unit ${unit.unitNumber} - Image ${selectedImage + 1}`}
										className="max-w-[90vw] max-h-[90vh] object-contain cursor-move"
										style={{
											transform: `scale(${zoomLevel}) translate(${dragPosition.x}px, ${dragPosition.y}px)`,
										}}
										onError={(e) =>
											(e.currentTarget.src = "/default-unit-image.jpg")
										}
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
									{unit.images && unit.images.length > 1 && (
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
										{unit.images && unit.images.length > 0 && (
											<Badge className="bg-white/80 text-gray-700 text-xs">
												{selectedImage + 1} / {unit.images.length}
											</Badge>
										)}
									</div>
								</div>
							</div>
						)}

						{/* Unit Description */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									About This Unit
								</CardTitle>
							</CardHeader>
							<CardContent className="p-3">
								{unit.description ? (
									<p className="text-sm text-gray-600 leading-relaxed mb-3">
										{unit.description}
									</p>
								) : (
									<div className="flex flex-col justify-center items-center p-3 bg-gray-50 rounded-lg mb-3">
										<Home className="h-6 w-6 text-gray-400 mb-1" />
										<p className="text-xs text-gray-500">
											No description available
										</p>
									</div>
								)}
								<div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
									<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-100">
										<Bed className="h-5 w-5 text-blue-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{unit.bedrooms ?? 0}
										</p>
										<p className="text-xs text-gray-500">
											Bedroom{unit.bedrooms > 1 ? "s" : ""}
										</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-purple-50 border border-purple-100">
										<Bath className="h-5 w-5 text-purple-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{unit.bathrooms ?? 0}
										</p>
										<p className="text-xs text-gray-500">
											Bathroom{unit.bathrooms > 1 ? "s" : ""}
										</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
										<Home className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{unit.area ?? (unit.size ? `${unit.size} m²` : "N/A")}
										</p>
										<p className="text-xs text-gray-500">Total Area</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-orange-50 border border-orange-100">
										<Building className="h-5 w-5 text-orange-600 mx-auto mb-1" />
										<p className="text-sm font-medium text-gray-700">
											{unit.floor ?? "N/A"}
										</p>
										<p className="text-xs text-gray-500">Floor</p>
									</div>
								</div>
								<Separator className="my-3" />
								<div>
									<h4 className="text-sm font-medium text-gray-700 mb-2">
										Unit Features
									</h4>
									{Array.isArray(unit.amenities) &&
									unit.amenities.length > 0 ? (
										<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
											{unit.amenities.map((amenity, i) => (
												<div
													key={i}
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
											<Home className="h-6 w-6 text-gray-400 mb-1" />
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
						{/* Rental Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									Rental Information
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Financial details and terms
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3 space-y-3">
								{["rent", "both"].includes(unit.listingType ?? "") ||
								["sell", "both"].includes(unit.listingType ?? "") ||
								unit.deposit ||
								unit.availableFrom ||
								unit.leaseTerm ? (
									<div className="space-y-2">
										{["rent", "both"].includes(unit.listingType ?? "") && (
											<div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
												<span className="text-xs font-medium text-gray-700">
													Monthly Rent:
												</span>
												<span className="text-xs font-medium text-emerald-600 truncate max-w-[150px]">
													{formatCurrency(unit.monthlyRent ?? 0)}
												</span>
											</div>
										)}
										{["sell", "both"].includes(unit.listingType ?? "") && (
											<div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
												<span className="text-xs font-medium text-gray-700">
													Sale Price:
												</span>
												<span className="text-xs font-medium text-emerald-600 truncate max-w-[150px]">
													{formatCurrency(unit.salePrice ?? 0)}
												</span>
											</div>
										)}
										<div className="flex justify-between items-center p-2 rounded-lg bg-blue-50 border border-blue-100">
											<span className="text-xs font-medium text-gray-700">
												Security Deposit:
											</span>
											<span className="text-xs font-medium text-blue-600 truncate max-w-[150px]">
												{formatCurrency(unit.deposit ?? 0)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-purple-50 border border-purple-100">
											<span className="text-xs font-medium text-gray-700">
												Available From:
											</span>
											<span className="text-xs font-medium text-purple-600">
												{unit.availableFrom
													? new Date(unit.availableFrom).toLocaleDateString()
													: "N/A"}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-orange-50 border border-orange-100">
											<span className="text-xs font-medium text-gray-700">
												Lease Term:
											</span>
											<span className="text-xs font-medium text-orange-600">
												{leaseData?.startDate && leaseData.endDate
													? `${calculateLeaseTerm(
															leaseData.startDate,
															leaseData.endDate
													  )} months`
													: "N/A"}
											</span>
										</div>
									</div>
								) : (
									<div className="flex flex-col justify-center items-center p-3 bg-gray-50 rounded-lg">
										<Home className="h-6 w-6 text-gray-400 mb-1" />
										<p className="text-xs text-gray-500">
											No rental information available
										</p>
									</div>
								)}
								<Separator />
								<div className="space-y-2">
									<h4 className="text-sm font-medium text-gray-700">
										Unit Policies
									</h4>
									<div className="space-y-1 text-xs">
										<div className="flex justify-between p-2 rounded-lg hover:bg-gray-50">
											<span className="text-gray-600">Furnished:</span>
											<Badge
												className={
													unit.furnished
														? "bg-emerald-100 text-emerald-800"
														: "bg-gray-100 text-gray-800"
												}
											>
												{unit.furnished ? "Yes" : "No"}
											</Badge>
										</div>
										<div className="flex justify-between p-2 rounded-lg hover:bg-gray-50">
											<span className="text-gray-600">Pets Allowed:</span>
											<Badge
												className={
													unit.petsAllowed
														? "bg-emerald-100 text-emerald-800"
														: "bg-gray-100 text-gray-800"
												}
											>
												{unit.petsAllowed ? "Yes" : "No"}
											</Badge>
										</div>
										<div className="flex justify-between p-2 rounded-lg hover:bg-gray-50">
											<span className="text-gray-600">Smoking:</span>
											<Badge
												className={
													unit.smokingAllowed
														? "bg-emerald-100 text-emerald-800"
														: "bg-gray-100 text-gray-800"
												}
											>
												{unit.smokingAllowed ? "Allowed" : "Not Allowed"}
											</Badge>
										</div>
									</div>
								</div>
								{["rent", "both"].includes(unit.listingType ?? "") && (
									<Button
										asChild
										className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
									>
										<Link
											href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/rent`}
										>
											Request to Rent This Unit
										</Link>
									</Button>
								)}
								{["sell", "both"].includes(unit.listingType ?? "") && (
									<Button
										asChild
										className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm"
									>
										<Link
											href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/buy`}
										>
											Request to Buy This Unit
										</Link>
									</Button>
								)}
							</CardContent>
						</Card>

						{/* Owner Contact */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
							<CardHeader>
								<CardTitle className="text-base font-medium text-gray-900">
									Property Owner
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Contact for inquiries
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3 space-y-3">
								{owner ? (
									<div className="space-y-3">
										<div className="flex items-center space-x-3 p-2 rounded-lg bg-purple-50 border border-purple-100">
											<Avatar className="h-10 w-10">
												{owner.avatar ? (
													<AvatarImage src={owner.avatar} />
												) : (
													<AvatarFallback className="bg-purple-100 text-purple-600">
														{owner.firstname
															? owner.firstname
																	.split(" ")
																	.map((n) => n[0])
																	.join("")
															: "PO"}
													</AvatarFallback>
												)}
											</Avatar>
											<div className="flex-1">
												<p className="text-sm font-medium text-gray-700 truncate max-w-[200px]">
													{`${owner.firstname ?? ""} ${
														owner.lastname ?? ""
													}`.trim() || "Unknown Owner"}
												</p>
												<p className="text-xs text-gray-500">Property Owner</p>
												{owner.company && (
													<p className="text-xs text-purple-600 truncate max-w-[200px]">
														{owner.company}
													</p>
												)}
											</div>
										</div>
										<div className="space-y-2">
											<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50">
												<div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
													<Phone className="h-4 w-4 text-emerald-600" />
												</div>
												<div>
													<p className="text-sm font-medium text-gray-700 truncate max-w-[200px]">
														{owner.phone || "No phone available"}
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
														{owner.email || "No email available"}
													</p>
													<p className="text-xs text-gray-500">Email</p>
												</div>
											</div>
										</div>
										<Button
											variant="outline"
											className="w-full border-gray-300 hover:bg-gray-50 text-sm"
										>
											Send Message
										</Button>
									</div>
								) : (
									<div className="flex flex-col justify-center items-center p-3 bg-gray-50 rounded-lg">
										<Mail className="h-6 w-6 text-gray-400 mb-1" />
										<p className="text-xs text-gray-500">
											No owner contact information available
										</p>
									</div>
								)}
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
