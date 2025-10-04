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
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";

interface Property {
	id: number;
	name: string;
	address: string;
	amenities?: string[];
	rating?: number;
	owner:Owner;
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
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedImage, setSelectedImage] = useState(0);
	const [isFullScreenImageOpen, setIsFullScreenImageOpen] = useState(false);
	const [zoomLevel, setZoomLevel] = useState(1);
	const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
	const [isDragging, setIsDragging] = useState(false);
	const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
	const imageRef = useRef<HTMLImageElement>(null);
	 const [leaseData, setLeaseData] = useState<Lease | null>(null); 
    const [ownerData, setOwnerData] = useState<Owner | null>(null);  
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
				const propertyReq = axios
					.get<Property>(`${backendUrl}/tenant/properties/${propertyId}`, {
						headers: { Authorization: `Bearer ${token}` },
					})
					.then((res) => {
						setProperty(res.data);
						console.log("Property loaded:", res.data);
					})
					.catch((err) => {
						if (err.response?.status === 404) {
							setError("Property not found.");
						} else {
							console.error("Property fetch failed:", err);
							setError((prev) => prev || "Failed to load property data.");
						}
					});

				const unitReq = axios
					.get<Unit>(`${backendUrl}/properties/${propertyId}/units/${unitId}`, {
						headers: { Authorization: `Bearer ${token}` },
					})
					.then((res) => {
						setUnit(res.data);
						console.log("Unit loaded:", res.data);
					})
					.catch((err) => {
						if (err.response?.status === 404) {
							setError("Unit not found.");
						} else {
							console.error("Unit fetch failed:", err);
							setError((prev) => prev || "Failed to load unit data.");
						}
					});

				const ownerReq = axios
					.get<Owner>(
						`${backendUrl}/owner/properties/${propertyId}/units/${unitId}/owner`,
						{
							headers: { Authorization: `Bearer ${token}` },
						}
					)
					.then((res) => {
						setOwner(res.data);
						console.log("Owner loaded:", res.data);
					})
					.catch((err) => {
						console.error("Owner fetch failed:", err);
						setError((prev) => prev || "Failed to load owner data.");
					});

				await Promise.all([propertyReq, unitReq, ownerReq]);
			} catch (err: any) {
				console.error("Unexpected fetch error:", err);
				setError(err.message || "Unexpected error while loading data.");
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
useEffect(() => {
    async function fetchLeaseAndOwner() {
      setLoading(true);
      setError(null);

      try {
        const leaseRes = await api.get<Lease[]>("/tenant/leases");

        if (!leaseRes.data || leaseRes.data.length === 0) {
          setError("No lease found for this tenant.");
          setLeaseData(null);
          setOwnerData(null);
          setLoading(false);
          return;
        }

        const lease = leaseRes.data[0];
        setLeaseData(lease);
        const ownerId = lease.property.ownerId;

        if (!ownerId) {
          setError("Owner ID not found in lease data.");
          setOwnerData(null);
          setLoading(false);
          return;
        }

        const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);

        setOwnerData(ownerRes.data);
        setError(null);
      } catch (err: unknown) {
        let message = "Failed to fetch data.";
        if (err instanceof Error) message = err.message;
        setError(message);
        setLeaseData(null);
        setOwnerData(null);
      } finally {
        setLoading(false);
      }
    }

    fetchLeaseAndOwner();
  }, []);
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

	function calculateLeaseTerm(start: string, end: string): number {
  const startDate = new Date(start);
  const endDate = new Date(end);

  const yearsDiff = endDate.getFullYear() - startDate.getFullYear();
  const monthsDiff = endDate.getMonth() - startDate.getMonth();

  return yearsDiff * 12 + monthsDiff;
}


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

	if (error && (!property || !unit)) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-64 space-y-4">
					<Building className="h-12 w-12 text-gray-400" />
					<p className="text-red-600 text-lg font-medium">
						{!property && !unit
							? "Invalid property and unit ID."
							: !property
							? "Invalid property ID."
							: "Invalid unit ID."}
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex items-center space-x-4 mb-6">
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50"
						>
							<Link href={`/dashboard/tenant/properties/${propertyId}/units`}>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Units
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Unit {unit?.unitNumber}
							</h1>
							<p className="text-lg text-gray-600 flex items-center">
								<Building className="h-5 w-5 mr-2" />
								{property?.name}
							</p>
							<p className="text-sm text-gray-500 flex items-center mt-1">
								<MapPin className="h-4 w-4 mr-1" />
								{property?.address}
							</p>
						</div>
						<div className="flex space-x-3">
							<Button
								variant="outline"
								className="border-blue-300 hover:bg-blue-50"
							>
								Schedule Tour
							</Button>
							{["rent", "both"].includes(unit?.listingType ?? "") && (
								<Button
									asChild
									className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
								>
									<Link
										href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/rent`}
									>
										Request to Rent
									</Link>
								</Button>
							)}
							{["sell", "both"].includes(unit?.listingType ?? "") && (
								<Button
									asChild
									className="border-emerald-300 hover:bg-emerald-50"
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
				<div
					className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<Home className="h-6 w-6 text-emerald-600" />
								<span>Unit Overview</span>
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
								<div className="space-y-2">
									{["rent", "both"].includes(unit?.listingType ?? "") ||
									["sell", "both"].includes(unit?.listingType ?? "") ? (
										<>
											{["rent", "both"].includes(unit?.listingType ?? "") && (
												<>
													<p className="text-sm font-medium text-gray-500">
														Monthly Rent
													</p>
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<p className="text-3xl font-bold text-emerald-600">
																	{formatCurrency(unit?.monthlyRent ?? 0).short}
																</p>
															</TooltipTrigger>
															<TooltipContent>
																<p>
																	{formatCurrency(unit?.monthlyRent ?? 0).full}
																</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
													<p className="text-sm text-gray-600">
														Deposit: {formatCurrency(unit?.deposit ?? 0).short}
													</p>
												</>
											)}
											{["sell", "both"].includes(unit?.listingType ?? "") && (
												<>
													<p className="text-sm font-medium text-gray-500">
														Sale Price
													</p>
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<p className="text-3xl font-bold text-emerald-600">
																	{formatCurrency(unit?.salePrice ?? 0).short}
																</p>
															</TooltipTrigger>
															<TooltipContent>
																<p>
																	{formatCurrency(unit?.salePrice ?? 0).full}
																</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
												</>
											)}
										</>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Home className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No pricing information available
											</p>
										</div>
									)}
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Unit Details
									</p>
									{unit?.area || unit?.size ? (
										<>
											<p className="text-lg font-semibold text-gray-900">
  {unit?.area ??
    (unit?.size ? `${unit.size} m²` : "N/A")}
</p>

											<p className="text-sm text-gray-600">
												{unit?.bedrooms ?? 0} bed • {unit?.bathrooms ?? 0} bath
											</p>
										</>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Home className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No unit details available
											</p>
										</div>
									)}
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Available From
									</p>
									{unit?.availableFrom ? (
										<>
											<p className="text-lg font-semibold text-gray-900">
												{new Date(unit.availableFrom).toLocaleDateString()}
											</p>
											<p className="text-sm text-gray-600">
  Lease Term: {leaseData?.startDate && leaseData.endDate 
    ? `${calculateLeaseTerm(leaseData.startDate, leaseData.endDate)} months`
    : "N/A"}
</p>

										</>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Home className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No availability information available
											</p>
										</div>
									)}
								</div>
								{/* <div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Property Rating
									</p>
									{property?.rating ? (
										<div className="flex items-center space-x-1">
											<Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
											<span className="text-lg font-semibold">
												{property.rating}
											</span>
										</div>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Star className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No rating available
											</p>
										</div>
									)}
									<p className="text-sm text-gray-600">
										{property?.reviews ?? 0} reviews
									</p>
								</div> */}
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
					{/* Images and Details */}
					<div className="xl:col-span-2 space-y-8">
						{/* Image Gallery */}
						<div
							className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Unit Images
									</CardTitle>
									<CardDescription>
										Visual tour of Unit {unit?.unitNumber}
									</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										{unit?.images && unit.images.length > 0 ? (
											<>
												<div className="relative">
													<img
														src={`${backendUrl.replace(/\/$/, "")}${
															unit.images[selectedImage]
														}`}
														alt={`Unit ${unit.unitNumber} - Image ${
															selectedImage + 1
														}`}
														className="w-full h-96 object-cover rounded-2xl shadow-lg cursor-pointer"
														loading="lazy"
														onError={(e) => {
															(e.currentTarget as HTMLImageElement).src =
																"/default-unit-image.jpg";
														}}
														onClick={handleImageClick}
													/>
													<button
														onClick={handleImageClick}
														className="absolute top-4 right-4 p-2 bg-white/90 rounded-full shadow-md hover:bg-white transition-colors"
														aria-label="View image in full screen"
													>
														<Eye className="h-5 w-5 text-gray-600" />
													</button>
													<div className="absolute top-4 left-4">
														<Badge className="bg-white/90 text-gray-800 font-semibold">
															{selectedImage + 1} / {unit.images.length}
														</Badge>
													</div>
												</div>
												<div className="grid grid-cols-4 gap-3">
													{unit.images.map((imgPath, index) => (
														<button
															key={index}
															onClick={() => setSelectedImage(index)}
															className={`relative rounded-lg overflow-hidden transition-all duration-300 ${
																selectedImage === index
																	? "ring-4 ring-emerald-500 scale-105"
																	: "hover:scale-105 hover:shadow-lg"
															}`}
														>
															<img
																src={`${backendUrl.replace(
																	/\/$/,
																	""
																)}${imgPath}`}
																alt={`Thumbnail ${index + 1}`}
																className="w-full h-20 object-cover"
																onError={(e) => {
																	(e.currentTarget as HTMLImageElement).src =
																		"/default-unit-image.jpg";
																}}
															/>
														</button>
													))}
												</div>
											</>
										) : (
											<div className="flex flex-col justify-center items-center h-96 bg-gray-100 rounded-2xl">
												<Home className="h-12 w-12 text-gray-400 mb-2" />
												<p className="text-gray-600 text-sm">
													No images available
												</p>
											</div>
										)}
									</div>
								</CardContent>
							</Card>
						</div>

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
											unit?.images?.[selectedImage]
										}`}
										alt={`Unit ${unit?.unitNumber} - Image ${
											selectedImage + 1
										}`}
										className="max-w-[90vw] max-h-[90vh] object-contain transition-transform duration-200 cursor-move"
										style={{
											transform: `scale(${zoomLevel}) translate(${dragPosition.x}px, ${dragPosition.y}px)`,
										}}
										onError={(e) => {
											(e.currentTarget as HTMLImageElement).src =
												"/default-unit-image.jpg";
										}}
										onClick={(e) => e.stopPropagation()}
										onWheel={handleWheel}
										onMouseDown={handleMouseDown}
										onMouseMove={handleMouseMove}
										onMouseUp={handleMouseUp}
										onMouseLeave={handleMouseUp}
									/>
									<button
										onClick={handleCloseFullScreenImage}
										className="absolute top-4 right-4 p-2 bg-white/90 rounded-full shadow-md hover:bg-white transition-colors"
										aria-label="Close full-screen image"
									>
										<X className="h-5 w-5 text-gray-600" />
									</button>
									{unit?.images && unit.images.length > 1 && (
										<>
											<button
												onClick={handlePrevImage}
												className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/90 rounded-full shadow-md hover:bg-white transition-colors"
												aria-label="Previous image"
											>
												<ChevronLeft className="h-5 w-5 text-gray-600" />
											</button>
											<button
												onClick={handleNextImage}
												className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 bg-white/90 rounded-full shadow-md hover:bg-white transition-colors"
												aria-label="Next image"
											>
												<ChevronRight className="h-5 w-5 text-gray-600" />
											</button>
										</>
									)}
									<div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
										<button
											onClick={handleZoomIn}
											className="p-2 bg-white/90 rounded-full shadow-md hover:bg-white transition-colors"
											aria-label="Zoom in"
										>
											<ZoomIn className="h-5 w-5 text-gray-600" />
										</button>
										<button
											onClick={handleZoomOut}
											className="p-2 bg-white/90 rounded-full shadow-md hover:bg-white transition-colors"
											aria-label="Zoom out"
										>
											<ZoomOut className="h-5 w-5 text-gray-600" />
										</button>
										{unit?.images && unit.images.length > 0 && (
											<Badge className="bg-white/90 text-gray-800 font-semibold">
												{selectedImage + 1} / {unit.images.length}
											</Badge>
										)}
									</div>
								</div>
							</div>
						)}

						{/* Unit Description */}
						<div
							className="animate-in fade-in slide-in-from-left-4 duration-700 delay-900"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										About This Unit
									</CardTitle>
								</CardHeader>
								<CardContent>
									{unit?.description ? (
										<p className="text-gray-700 leading-relaxed text-lg mb-6">
											{unit.description}
										</p>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl mb-6">
											<Home className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No description available
											</p>
										</div>
									)}
									<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
										<div className="text-center p-4 rounded-xl bg-blue-50 border border-blue-200">
											<Bed className="h-8 w-8 text-blue-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-blue-600">
												{unit?.bedrooms ?? 0}
											</p>
											<p className="text-sm text-blue-700">Bedrooms</p>
										</div>
										<div className="text-center p-4 rounded-xl bg-purple-50 border border-purple-200">
											<Bath className="h-8 w-8 text-purple-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-purple-600">
												{unit?.bathrooms ?? 0}
											</p>
											<p className="text-sm text-purple-700">Bathrooms</p>
										</div>
										<div className="text-center p-4 rounded-xl bg-emerald-50 border border-emerald-200">
											<Home className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-emerald-600">
  {unit?.area ?? (unit?.size ? `${unit.size} m²` : "N/A")}
</p>

											<p className="text-sm text-emerald-700">Total Area</p>
										</div>
										<div className="text-center p-4 rounded-xl bg-orange-50 border border-orange-200">
											<Building className="h-8 w-8 text-orange-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-orange-600">
												{unit?.floor ?? 0}
											</p>
											<p className="text-sm text-orange-700">Floor</p>
										</div>
									</div>
									<Separator className="my-6" />
									<div>
										<h4 className="font-semibold mb-3 text-gray-900">
											Unit Features
										</h4>
										
								{/* Amenities */}
{Array.isArray(property?.amenities) && property.amenities.length > 0 ? (
  <div className="space-y-2">
    <div className="text-sm text-emerald-700 font-medium">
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
									</div>
								</CardContent>
							</Card>
						</div>
					</div>

					{/* Sidebar */}
					<div className="xl:col-span-1 space-y-8">
						{/* Rental Information */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-600"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm sticky top-8">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Rental Information
									</CardTitle>
									<CardDescription>Financial details and terms</CardDescription>
								</CardHeader>
								<CardContent className="space-y-4">
									{["rent", "both"].includes(unit?.listingType ?? "") ||
									["sell", "both"].includes(unit?.listingType ?? "") ||
									unit?.deposit ||
									unit?.availableFrom ||
									unit?.leaseTerm ? (
										<div className="space-y-4">
											{["rent", "both"].includes(unit?.listingType ?? "") && (
												<div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50 border border-emerald-200">
													<span className="text-sm font-medium text-emerald-700">
														Monthly Rent:
													</span>
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<span className="text-lg font-bold text-emerald-600">
																	{formatCurrency(unit?.monthlyRent ?? 0).short}
																</span>
															</TooltipTrigger>
															<TooltipContent>
																<p>
																	{formatCurrency(unit?.monthlyRent ?? 0).full}
																</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
												</div>
											)}
											{["sell", "both"].includes(unit?.listingType ?? "") && (
												<div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50 border border-emerald-200">
													<span className="text-sm font-medium text-emerald-700">
														Sale Price:
													</span>
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<span className="text-lg font-bold text-emerald-600">
																	{formatCurrency(unit?.salePrice ?? 0).short}
																</span>
															</TooltipTrigger>
															<TooltipContent>
																<p>
																	{formatCurrency(unit?.salePrice ?? 0).full}
																</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
												</div>
											)}
											<div className="flex justify-between items-center p-3 rounded-xl bg-blue-50 border border-blue-200">
												<span className="text-sm font-medium text-blue-700">
													Security Deposit:
												</span>
												<TooltipProvider>
													<Tooltip>
														<TooltipTrigger asChild>
															<span className="text-lg font-bold text-blue-600">
																{formatCurrency(unit?.deposit ?? 0).short}
															</span>
														</TooltipTrigger>
														<TooltipContent>
															<p>{formatCurrency(unit?.deposit ?? 0).full}</p>
														</TooltipContent>
													</Tooltip>
												</TooltipProvider>
											</div>
											<div className="flex justify-between items-center p-3 rounded-xl bg-purple-50 border border-purple-200">
												<span className="text-sm font-medium text-purple-700">
													Available From:
												</span>
												<span className="text-sm font-bold text-purple-600">
													{unit?.availableFrom
														? new Date(unit.availableFrom).toLocaleDateString()
														: "N/A"}
												</span>
											</div>
											<div className="flex justify-between items-center p-3 rounded-xl bg-orange-50 border border-orange-200">
												<span className="text-sm font-medium text-orange-700">
													Lease Term:
												</span>
												<span className="text-sm font-bold text-orange-600">
													 {leaseData?.startDate && leaseData.endDate 
    ? `${calculateLeaseTerm(leaseData.startDate, leaseData.endDate)} months`
    : "N/A"}
												</span>
											</div>
										</div>
									) : (
										<div className="flex flex-col justify-center items-center p-4 bg-gray-100 rounded-xl">
											<Home className="h-8 w-8 text-gray-400 mb-2" />
											<p className="text-gray-500 text-sm">
												No rental information available
											</p>
										</div>
									)}
									<Separator />
									<div className="space-y-3">
										<h4 className="font-semibold text-gray-900">
											Unit Policies
										</h4>
										<div className="space-y-2 text-sm">
											<div className="flex justify-between">
												<span className="text-gray-600">Furnished:</span>
												<Badge
													className={
														unit?.furnished
															? "bg-emerald-100 text-emerald-800"
															: "bg-gray-100 text-gray-800"
													}
												>
													{unit?.furnished ? "Yes" : "No"}
												</Badge>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-600">Pets Allowed:</span>
												<Badge
													className={
														unit?.petsAllowed
															? "bg-emerald-100 text-emerald-800"
															: "bg-gray-100 text-gray-800"
													}
												>
													{unit?.petsAllowed ? "Yes" : "No"}
												</Badge>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-600">Smoking:</span>
												<Badge
													className={
														unit?.smokingAllowed
															? "bg-emerald-100 text-emerald-800"
															: "bg-gray-100 text-gray-800"
													}
												>
													{unit?.smokingAllowed ? "Allowed" : "Not Allowed"}
												</Badge>
											</div>
										</div>
									</div>
									{["rent", "both"].includes(unit?.listingType ?? "") && (
										<Button
											asChild
											className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
										>
											<Link
												href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/rent`}
											>
												Request to Rent This Unit
											</Link>
										</Button>
									)}
									{["sell", "both"].includes(unit?.listingType ?? "") && (
										<Button
											asChild
											className="w-full border-emerald-300 hover:bg-emerald-50"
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
						</div>

						{/* Owner Contact */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-900"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Property Owner
									</CardTitle>
									<CardDescription>Contact for inquiries</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
{property?.owner ? (
  <div className="space-y-5">
    {/* Owner Avatar */}
    <div className="flex items-center space-x-4">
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
      <div>
        <p className="font-semibold text-lg text-gray-900">
          {`${property.owner.firstname ?? ""} ${property.owner.lastname ?? ""}`.trim() || "Unknown Owner"}
        </p>
        <p className="text-sm text-gray-500">Property Owner</p>
        {property.owner.company && (
          <p className="text-sm text-purple-600 font-medium">{property.owner.company}</p>
        )}
      </div>
    </div>

    {/* Contact Info */}
    <div className="space-y-3">
      {/* Phone */}
      <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
        <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
          <Phone className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900">
            {property.owner.phone || "No phone available"}
          </p>
          <p className="text-xs text-gray-500">Phone</p>
        </div>
      </div>

      {/* Email */}
      <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
          <Mail className="h-5 w-5 text-blue-600" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900">
            {property.owner.email || "No email available"}
          </p>
          <p className="text-xs text-gray-500">Email</p>
        </div>
      </div>
    </div>
<Button
  variant="outline"
  className="w-full border-2 border-emerald-500 text-gray-600 hover:bg-emerald-50 hover:text-emerald-700"
>
  Send Message
</Button>

  </div>
) : (
  // Fallback if no owner info
  <div className="flex flex-col justify-center items-center p-6 bg-gray-100 rounded-xl text-center space-y-2">
    <Mail className="h-6 w-6 text-gray-400" />
    <p className="text-gray-600 text-sm">No owner contact information available</p>
  </div>
)}

									</div>
								</CardContent>
							</Card>
						</div>
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
