"use client";

import { useState, useEffect } from "react";
import {
	Building,
	MapPin,
	DollarSign,
	Users,
	Edit,
	Trash2,
	Eye,
	Star,
	ArrowLeft,
	ChevronLeft,
	ChevronRight,
	ZoomIn,
	ZoomOut,
	AlertTriangle,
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
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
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
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

interface Property {
	id: string;
	type: string;
	status: string;
	featured: boolean;
	images: string[];
	description: string;
	rating: number;
	reviews: number;
	pricePerUnit: number;
	monthlyRent: number;
	bedrooms: number;
	bathrooms: number;
	squareMeters: number;
	amenities: string[];
	units?: Unit[];
	name: string;
	address: string;
	totalUnits: number;
	occupiedUnits: number;
	monthlyRevenue: number;
}

interface Unit {
	id: number;
	status: "occupied" | "vacant" | "maintenance" | string;
	propertyId: number;
	monthlyRent: number;
}

interface Tenant {
	id: number;
	firstname: string;
	lastname: string;
	phone: string;
	email: string;
	monthlyRent: number;
	status: string;
	profileImage: string;
	role: string;
	occupation?: string;
}

interface Lease {
	id: number;
	tenant: {
		id: string;
		profileImage?: string;
		firstname?: string;
		lastname?: string;
	};
	property: { id: number; name: string };
	unit: { unitNumber: string; id?: number; monthlyRent?: number };
	startDate: string;
	endDate: string;
	rentAmount: number;
	monthlyRent?: number;
}

export default function PropertyDetailsPage() {
	const { id } = useParams();
	const router = useRouter();
	const { toast } = useToast();
	const [property, setProperty] = useState<Property | null>(null);
	const [tenants, setTenants] = useState<Tenant[]>([]);
	const [leases, setLeases] = useState<Lease[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [selectedImage, setSelectedImage] = useState(0);
	const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [isFullScreenImageOpen, setIsFullScreenImageOpen] = useState(false);
	const [zoomLevel, setZoomLevel] = useState(1);

	const backendUrl = "http://localhost:5000";

	const occupiedUnitsCount =
		property?.units?.filter((unit: Unit) => unit.status === "occupied")
			.length || 0;

	useEffect(() => {
		async function fetchData() {
			if (!id) return;
			try {
				setLoading(true);
				setError(null);

				const [propertyRes, tenantsRes, unitsResp] = await Promise.all([
					api.get<Property>(`/owner/properties/${id}`),
					api.get<Tenant[]>(`/owner/properties/${id}/tenants`),
					api.get<Unit[]>(`/owner/properties/${id}/units`),
				]);

				setProperty({ ...propertyRes.data, units: unitsResp.data });
				setTenants(tenantsRes.data);
			} catch (err: any) {
				setError(
					err.response?.data?.message || "Failed to load property data."
				);
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, [id]);

	useEffect(() => {
		const fetchLeases = async () => {
			try {
				setLoading(true);
				const response = await api.get<Lease[]>("/owner/leases");
				setLeases(response.data);
			} catch (err: any) {
				setError(err.response?.data?.message || "Failed to fetch leases");
				setLeases([]);
			} finally {
				setLoading(false);
			}
		};

		fetchLeases();
	}, []);

	const totalMonthlyRent =
		property?.units && property.units.length > 0
			? property.units
					.filter((unit) => unit.status === "occupied")
					.reduce((sum, unit) => sum + (unit.monthlyRent || 0), 0)
			: property?.monthlyRent || 0;

	const monthlyRevenue = totalMonthlyRent - (property?.pricePerUnit ?? 0);
	const annualRevenue = totalMonthlyRent * 12;

	const handleViewTenant = (tenantId: number) => {
		const tenant = tenants.find((t) => t.id === tenantId);
		if (tenant) {
			setSelectedTenant(tenant);
			setIsModalOpen(true);
		}
	};

	const handleCloseModal = () => {
		setIsModalOpen(false);
		setSelectedTenant(null);
	};

	const handleDelete = async (id: number) => {
		try {
			setLoading(true);
			setError(null);
			await api.delete(`/owner/properties/${id}`);
			toast({
				title: "Success",
				description: "Property deleted successfully",
				variant: "default",
			});
			router.push("/dashboard/owner/properties");
		} catch (err: any) {
			setError(err.response?.data?.message || "Failed to delete property");
		} finally {
			setLoading(false);
		}
	};

	const handleImageClick = () => {
		setIsFullScreenImageOpen(true);
		setZoomLevel(1);
	};

	const handleCloseFullScreenImage = () => {
		setIsFullScreenImageOpen(false);
		setZoomLevel(1);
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
	};

	const handleNextImage = (e: React.MouseEvent) => {
		e.stopPropagation();
		setSelectedImage((prev) =>
			prev === (property?.images?.length || 1) - 1 ? 0 : prev + 1
		);
		setZoomLevel(1);
	};

	const handleWheel = (e: React.WheelEvent) => {
		e.stopPropagation();
		if (e.deltaY < 0) {
			setZoomLevel((prev) => Math.min(prev + 0.1, 3));
		} else {
			setZoomLevel((prev) => Math.max(prev - 0.1, 1));
		}
	};

	return (
		<DashboardLayout>
			{loading ? (
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading property details...
					</p>
				</div>
			) : error || !property ? (
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<AlertTriangle className="h-12 w-12 text-red-600" />
					<p className="mt-4 text-sm text-red-600">
						{error || "Property Not Found"}
					</p>
					<Button
						variant="outline"
						className="border-gray-300 hover:bg-gray-50 mt-4"
						asChild
					>
						<Link href="/dashboard/owner/properties">
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Properties
						</Link>
					</Button>
				</div>
			) : (
				<div className="space-y-4 p-4">
					{/* Header */}
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-gray-50"
								asChild
							>
								<Link href="/dashboard/owner/properties">
									<ArrowLeft className="h-4 w-4 mr-2" />
									Back to Properties
								</Link>
							</Button>
						</div>
						<div>
							<h1 className="text-lg font-semibold text-gray-900 truncate max-w-[200px] sm:max-w-[300px]">
								{property.name}
							</h1>
							<p className="text-sm text-gray-600 flex items-center truncate max-w-[150px] sm:max-w-[250px]">
								<MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
								{property.address}
							</p>
							<div className="flex items-center space-x-2 mt-2">
								<Badge className="bg-emerald-100 text-emerald-800">
									{property.type}
								</Badge>
								<Badge className="bg-blue-100 text-blue-800">
									{property.status}
								</Badge>
								{property.featured && (
									<Badge className="bg-yellow-100 text-yellow-800">
										⭐ Featured
									</Badge>
								)}
							</div>
						</div>
						<div className="flex space-x-2">
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-gray-50"
								asChild
							>
								<Link href={`/dashboard/owner/properties/${id}/edit`}>
									<Edit className="h-4 w-4 mr-2" />
									Edit Property
								</Link>
							</Button>
							<AlertDialog>
								<AlertDialogTrigger asChild>
									<Button
										variant="outline"
										className="border-red-300 hover:bg-red-50 text-red-600"
									>
										<Trash2 className="h-4 w-4 mr-2" />
										Delete
									</Button>
								</AlertDialogTrigger>
								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle>Delete Property</AlertDialogTitle>
										<AlertDialogDescription>
											Are you sure you want to delete "{property.name}"? This
											action cannot be undone and will affect all associated
											leases and tenants.
										</AlertDialogDescription>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel>Cancel</AlertDialogCancel>
										<AlertDialogAction
											className="bg-red-600 hover:bg-red-700"
											onClick={() => handleDelete(Number(property.id))}
										>
											Delete Property
										</AlertDialogAction>
									</AlertDialogFooter>
								</AlertDialogContent>
							</AlertDialog>
						</div>
					</div>

					{/* Property Overview */}
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
						{/* Images and Details */}
						<div className="xl:col-span-2 space-y-4">
							{/* Image Gallery */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-semibold">
										Property Images
									</CardTitle>
									<CardDescription>
										Visual showcase of your property
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<div className="space-y-2">
										<div className="relative">
											<img
												src={
													property.images && property.images.length > 0
														? `${backendUrl}${property.images[selectedImage]}`
														: "/default.jpg"
												}
												alt={`${property.name} - Image ${selectedImage + 1}`}
												className="w-full h-48 object-cover rounded-lg"
												onError={(e) => {
													(e.currentTarget as HTMLImageElement).src =
														"/default.jpg";
												}}
												onClick={handleImageClick}
											/>
											{property.images && property.images.length > 0 && (
												<Badge className="absolute top-2 right-2 bg-white/90 text-gray-800 font-semibold">
													{selectedImage + 1} / {property.images.length}
												</Badge>
											)}
										</div>
										{property.images && property.images.length > 0 && (
											<div className="grid grid-cols-4 gap-2">
												{property.images.map((image, index) => (
													<button
														key={index}
														onClick={() => setSelectedImage(index)}
														className={`relative rounded-lg overflow-hidden transition-transform duration-200 ${
															selectedImage === index
																? "ring-2 ring-emerald-500"
																: "hover:ring-1 hover:ring-gray-300"
														}`}
													>
														<img
															src={`${backendUrl}${image}`}
															alt={`Thumbnail ${index + 1}`}
															className="w-full h-16 object-cover"
															onError={(e) => {
																(e.currentTarget as HTMLImageElement).src =
																	"/default.jpg";
															}}
														/>
													</button>
												))}
											</div>
										)}
									</div>
								</CardContent>
							</Card>

							{/* Property Description */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-semibold">
										Property Description
									</CardTitle>
								</CardHeader>
								<CardContent className="p-3">
									<p className="text-gray-700 text-sm leading-relaxed">
										{property.description || "No description available."}
									</p>
									<div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2">
										<Card className="border border-emerald-200 hover:shadow-md transition-shadow duration-200">
											<CardContent className="p-2 text-center">
												<div className="flex items-center justify-center mb-1">
													<Building className="h-4 w-4 text-emerald-600" />
												</div>
												<p className="text-sm font-medium truncate max-w-[50px] sm:max-w-[80px]">
													{property.totalUnits}
												</p>
												<p className="text-xs text-emerald-700">Total Units</p>
											</CardContent>
										</Card>
										<Card className="border border-blue-200 hover:shadow-md transition-shadow duration-200">
											<CardContent className="p-2 text-center">
												<div className="flex items-center justify-center mb-1">
													<Users className="h-4 w-4 text-blue-600" />
												</div>
												<p className="text-sm font-medium truncate max-w-[50px] sm:max-w-[80px]">
													{occupiedUnitsCount}%
												</p>
												<p className="text-xs text-blue-700">Occupied</p>
											</CardContent>
										</Card>
										<Card className="border border-purple-200 hover:shadow-md transition-shadow duration-200">
											<CardContent className="p-2 text-center">
												<div className="flex items-center justify-center mb-1">
													<DollarSign className="h-4 w-4 text-purple-600" />
												</div>
												<p className="text-sm font-medium truncate max-w-[50px] sm:max-w-[80px]">
													{monthlyRevenue.toLocaleString()} ETB
												</p>
												<p className="text-xs text-purple-700">
													Monthly Revenue
												</p>
											</CardContent>
										</Card>
										<Card className="border border-yellow-200 hover:shadow-md transition-shadow duration-200">
											<CardContent className="p-2 text-center">
												<div className="flex items-center justify-center mb-1">
													<Star className="h-4 w-4 text-yellow-600" />
												</div>
												<p className="text-sm font-medium truncate max-w-[50px] sm:max-w-[80px]">
													{property.rating}
												</p>
												<p className="text-xs text-yellow-700">
													{property.reviews} Reviews
												</p>
											</CardContent>
										</Card>
									</div>
								</CardContent>
							</Card>

							{/* Current Tenants */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-semibold">
										Current Tenants
									</CardTitle>
									<CardDescription>
										Active tenants in this property
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Tenant</TableHead>
												<TableHead>Unit</TableHead>
												<TableHead>Lease Period</TableHead>
												<TableHead>Monthly Rent</TableHead>
												<TableHead>Status</TableHead>
												<TableHead className="text-right">Actions</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{Array.isArray(tenants) && tenants.length > 0 ? (
												tenants.map((tenant) => {
													const lease = leases.find(
														(l) => String(l.tenant.id) === String(tenant.id)
													);
													return (
														<TableRow
															key={tenant.id}
															className="hover:bg-gray-50"
														>
															<TableCell>
																<div className="flex items-center space-x-2">
																	<Avatar className="h-8 w-8">
																		<AvatarImage
																			src={
																				tenant.profileImage
																					? tenant.profileImage.startsWith(
																							"http"
																					  )
																						? tenant.profileImage
																						: `${backendUrl}${tenant.profileImage}`
																					: "/placeholder-user.jpg"
																			}
																			alt={`${tenant.firstname} ${tenant.lastname}`.trim()}
																		/>
																		<AvatarFallback>
																			{`${tenant.firstname?.[0] ?? "U"}${
																				tenant.lastname?.[0] ?? ""
																			}`.toUpperCase()}
																		</AvatarFallback>
																	</Avatar>
																	<div>
																		<p className="font-medium text-sm truncate max-w-[80px] sm:max-w-[120px]">
																			{`${tenant.firstname} ${tenant.lastname}`.trim()}
																		</p>
																		<p className="text-xs text-gray-500 truncate max-w-[60px] sm:max-w[100px]">
																			{tenant.phone}
																		</p>
																	</div>
																</div>
															</TableCell>
															<TableCell>
																<Badge className="bg-blue-100 text-blue-800">
																	Unit {lease?.unit?.unitNumber ?? "N/A"}
																</Badge>
															</TableCell>
															<TableCell>
																<div className="text-sm">
																	<p className="font-medium truncate max-w-[80px] sm:max-w-[120px]">
																		{lease?.startDate
																			? new Date(
																					lease.startDate
																			  ).toLocaleDateString()
																			: "N/A"}
																	</p>
																	<p className="text-gray-500 truncate max-w-[80px] sm:max-w-[120px]">
																		to{" "}
																		{lease?.endDate
																			? new Date(
																					lease.endDate
																			  ).toLocaleDateString()
																			: "N/A"}
																	</p>
																</div>
															</TableCell>
															<TableCell>
																<span className="font-semibold truncate max-w-[80px] sm:max-w-[120px]">
																	{lease?.rentAmount.toLocaleString()} ETB
																</span>
															</TableCell>
															<TableCell>
																<Badge className="bg-emerald-100 text-emerald-800">
																	{tenant.status || "Approved"}
																</Badge>
															</TableCell>
															<TableCell className="text-right">
																<Button
																	variant="ghost"
																	size="sm"
																	onClick={() => handleViewTenant(tenant.id)}
																>
																	<Eye className="h-4 w-4" />
																</Button>
															</TableCell>
														</TableRow>
													);
												})
											) : (
												<TableRow>
													<TableCell colSpan={6} className="text-center py-2">
														<p className="text-gray-600 text-sm">
															No tenants found.
														</p>
													</TableCell>
												</TableRow>
											)}
										</TableBody>
									</Table>
								</CardContent>
							</Card>

							{/* Tenant Modal */}
							{isModalOpen && selectedTenant && (
								<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
									<div className="bg-white w-full max-w-md rounded-lg shadow-lg p-4">
										<div className="flex justify-between items-center mb-4">
											<h3 className="text-lg font-semibold text-gray-900">
												Tenant Information
											</h3>
											<button
												onClick={handleCloseModal}
												className="text-gray-600 hover:text-gray-800 text-xl"
												aria-label="Close modal"
											>
												×
											</button>
										</div>
										<div className="flex justify-center -mt-8 mb-4">
											<Avatar className="h-16 w-16 ring-2 ring-white shadow-md">
												<AvatarImage
													src={
														selectedTenant.profileImage
															? selectedTenant.profileImage.startsWith("http")
																? selectedTenant.profileImage
																: `${backendUrl}${selectedTenant.profileImage}`
															: "/placeholder-user.jpg"
													}
													alt={`${selectedTenant.firstname} ${selectedTenant.lastname}`}
												/>
												<AvatarFallback className="bg-emerald-100 text-emerald-800 font-bold text-lg">
													{`${selectedTenant.firstname?.[0] ?? "U"}${
														selectedTenant.lastname?.[0] ?? ""
													}`.toUpperCase()}
												</AvatarFallback>
											</Avatar>
										</div>
										<div className="space-y-2 text-sm text-gray-700">
											<div className="flex justify-between">
												<span className="text-gray-500">Full Name</span>
												<span className="font-medium">
													{`${selectedTenant.firstname} ${selectedTenant.lastname}`.trim()}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-500">Role</span>
												<span className="font-medium">
													{selectedTenant.role}
												</span>
											</div>
											{selectedTenant.occupation && (
												<div className="flex justify-between">
													<span className="text-gray-500">Occupation</span>
													<span className="font-medium">
														{selectedTenant.occupation}
													</span>
												</div>
											)}
											<div className="flex justify-between">
												<span className="text-gray-500">Phone</span>
												<span className="font-medium">
													{selectedTenant.phone}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-500">Email</span>
												<span className="font-medium">
													{selectedTenant.email}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-500">Status</span>
												<span className="font-medium">
													{selectedTenant.status}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-500">Tenant ID</span>
												<span className="font-medium">
													#{selectedTenant.id}
												</span>
											</div>
										</div>
									</div>
								</div>
							)}

							{/* Full-Screen Image Viewer */}
							{isFullScreenImageOpen && (
								<div
									className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
									onClick={handleCloseFullScreenImage}
								>
									<div className="relative flex items-center justify-center">
										<img
											src={
												property.images && property.images.length > 0
													? `${backendUrl}${property.images[selectedImage]}`
													: "/default.jpg"
											}
											alt={`${property.name} - Full Screen Image ${
												selectedImage + 1
											}`}
											className="max-w-[90vw] max-h-[90vh] object-contain transition-transform duration-200"
											style={{ transform: `scale(${zoomLevel})` }}
											onError={(e) => {
												(e.currentTarget as HTMLImageElement).src =
													"/default.jpg";
											}}
											onClick={(e) => e.stopPropagation()}
											onWheel={handleWheel}
										/>
										{property.images && property.images.length > 1 && (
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
											<Badge className="bg-white/90 text-gray-800 font-semibold">
												{selectedImage + 1} / {property.images?.length || 1}
											</Badge>
										</div>
									</div>
								</div>
							)}
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-4">
							{/* Property Stats */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
								<CardHeader>
									<CardTitle className="text-base font-semibold">
										Property Statistics
									</CardTitle>
									<CardDescription>
										Performance metrics and details
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div>
										<div className="flex items-center justify-between">
											<span className="text-sm font-medium text-gray-600">
												Occupancy Rate
											</span>
											<span className="text-sm font-semibold text-emerald-600">
												{occupiedUnitsCount}%
											</span>
										</div>
										<Progress value={occupiedUnitsCount} className="h-2 mt-1" />
										<p className="text-xs text-gray-500">
											{occupiedUnitsCount} of {property.totalUnits} units
											occupied
										</p>
									</div>
									<Separator />
									<div>
										<h4 className="text-sm font-semibold text-gray-900">
											Financial Overview
										</h4>
										<div className="space-y-2 mt-2">
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Monthly Revenue:
												</span>
												<span className="text-sm font-semibold text-emerald-600 truncate max-w-[100px] sm:max-w-[150px]">
													{monthlyRevenue.toLocaleString()} ETB
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Price per Unit:
												</span>
												<span className="text-sm font-medium truncate max-w-[100px] sm:max-w-[150px]">
													{property.pricePerUnit.toLocaleString()} ETB
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Annual Revenue:
												</span>
												<span className="text-sm font-semibold text-emerald-600 truncate max-w-[100px] sm:max-w-[150px]">
													{annualRevenue.toLocaleString()} ETB
												</span>
											</div>
										</div>
									</div>
									<Separator />
									<div>
										<h4 className="text-sm font-semibold text-gray-900">
											Property Details
										</h4>
										<div className="space-y-2 mt-2">
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">Bedrooms:</span>
												<span className="text-sm font-medium">
													{property.bedrooms}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Bathrooms:
												</span>
												<span className="text-sm font-medium">
													{property.bathrooms}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">Area:</span>
												<span className="text-sm font-medium">
													{property.squareMeters} sqm
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">Rating:</span>
												<div className="flex items-center space-x-1">
													<Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
													<span className="text-sm font-medium">
														{property.rating}
													</span>
												</div>
											</div>
										</div>
									</div>
									<Separator />
									<div>
										<h4 className="text-sm font-semibold text-gray-900">
											Amenities
										</h4>
										<div className="grid grid-cols-1 gap-1 mt-2">
											{Array.isArray(property.amenities) &&
											property.amenities.length > 0 ? (
												property.amenities.map((amenity, index) => (
													<div
														key={index}
														className="flex items-center space-x-2 p-1 bg-emerald-50 border border-emerald-100 rounded"
													>
														<div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
														<span className="text-xs text-emerald-700 truncate max-w-[80px] sm:max-w-[120px]">
															{amenity}
														</span>
													</div>
												))
											) : (
												<p className="text-sm text-gray-600">
													No amenities listed.
												</p>
											)}
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Recent Activities */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-semibold">
										Recent Activities
									</CardTitle>
									<CardDescription>
										Latest updates for this property
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<p className="text-sm text-gray-600">
										No recent activities available.
									</p>
								</CardContent>
							</Card>
						</div>
					</div>
				</div>
			)}
		</DashboardLayout>
	);
}
