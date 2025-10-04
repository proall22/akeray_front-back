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
		setZoomLevel(1); // Reset zoom when opening
	};

	const handleCloseFullScreenImage = () => {
		setIsFullScreenImageOpen(false);
		setZoomLevel(1); // Reset zoom when closing
	};

	const handleZoomIn = (e: React.MouseEvent) => {
		e.stopPropagation();
		setZoomLevel((prev) => Math.min(prev + 0.2, 3)); // Max zoom: 3x
	};

	const handleZoomOut = (e: React.MouseEvent) => {
		e.stopPropagation();
		setZoomLevel((prev) => Math.max(prev - 0.2, 1)); // Min zoom: 1x
	};

	const handlePrevImage = (e: React.MouseEvent) => {
		e.stopPropagation();
		setSelectedImage((prev) =>
			prev === 0 ? (property?.images?.length || 1) - 1 : prev - 1
		);
		setZoomLevel(1); // Reset zoom when changing image
	};

	const handleNextImage = (e: React.MouseEvent) => {
		e.stopPropagation();
		setSelectedImage((prev) =>
			prev === (property?.images?.length || 1) - 1 ? 0 : prev + 1
		);
		setZoomLevel(1); // Reset zoom when changing image
	};

	const handleWheel = (e: React.WheelEvent) => {
		e.stopPropagation();
		if (e.deltaY < 0) {
			// Scroll up: zoom in
			setZoomLevel((prev) => Math.min(prev + 0.1, 3));
		} else {
			// Scroll down: zoom out
			setZoomLevel((prev) => Math.max(prev - 0.1, 1));
		}
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
						<div className="w-full h-full bg-white rounded-full m-1"></div>
					</div>
					<p className="text-lg text-gray-600 font-medium animate-pulse">
						Loading property details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !property) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<Building className="h-12 w-12 text-gray-400" />
					<h3 className="text-lg font-medium text-gray-900">
						{error ? "Error" : "Property Not Found"}
					</h3>
					<p className="text-gray-600">
						{error || "The requested property could not be found."}
					</p>
					<Button
						variant="outline"
						className="!border-emerald-300 hover:bg-emerald-50 bg-transparent"
						asChild
					>
						<Link href="/dashboard/owner/properties">
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Properties
						</Link>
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
					<div className="flex items-center space-x-4 mb-6">
						<Button
							variant="outline"
							asChild
							className="!border-emerald-300 hover:bg-emerald-50"
						>
							<Link href="/dashboard/owner/properties">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Properties
							</Link>
						</Button>
					</div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2 truncate max-w-[300px]">
								{property.name}
							</h1>
							<p className="text-lg text-gray-600 flex items-center truncate max-w-[300px]">
								<MapPin className="h-5 w-5 mr-2 flex-shrink-0" />
								{property.address}
							</p>
							<div className="flex items-center space-x-4 mt-2">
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
						<div className="flex space-x-3">
							<Button
								variant="outline"
								asChild
								className="!border-emerald-300 hover:bg-emerald-50"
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
				</div>

				{/* Property Overview */}
				<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
					{/* Images and Details */}
					<div className="xl:col-span-2 space-y-8">
						{/* Image Gallery */}
						<div
							className="animate-in fade-in slide-in-from-left-4 duration-700 delay-300"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Property Images
									</CardTitle>
									<CardDescription>
										Visual showcase of your property
									</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<div className="relative">
											<img
												src={
													property.images && property.images.length > 0
														? `${backendUrl.replace(/\/$/, "")}${
																property.images[selectedImage]
														  }`
														: "/default.jpg"
												}
												alt={`${property.name} - Image ${selectedImage + 1}`}
												className="w-full h-96 object-cover rounded-2xl shadow-lg cursor-pointer"
												onError={(e) => {
													(e.currentTarget as HTMLImageElement).src =
														"/default.jpg";
												}}
												onClick={handleImageClick}
											/>
											{property.images && property.images.length > 0 && (
												<>
													<div className="absolute top-4 left-4">
														<Badge className="bg-white/90 text-gray-800 font-semibold">
															{selectedImage + 1} / {property.images.length}
														</Badge>
													</div>
													<button
														onClick={handleImageClick}
														className="absolute top-4 right-4 p-2 bg-white/90 rounded-full shadow-md hover:bg-white transition-colors"
														aria-label="View image in full screen"
													>
														<Eye className="h-5 w-5 text-gray-600" />
													</button>
												</>
											)}
										</div>
										{property.images && property.images.length > 0 && (
											<div className="grid grid-cols-4 gap-3">
												{property.images.map((image, index) => (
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
															src={`${backendUrl.replace(/\/$/, "")}${image}`}
															alt={`Thumbnail ${index + 1}`}
															className="w-full h-20 object-cover"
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
						</div>

						{/* Property Description */}
						<div
							className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Property Description
									</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-gray-700 leading-relaxed text-lg">
										{property.description || "No description available."}
									</p>
									<div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
										<div className="text-center p-4 rounded-xl bg-emerald-50 border border-emerald-200">
											<Building className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-emerald-600">
												{formatNumber(property.totalUnits)}
											</p>
											<p className="text-sm text-emerald-700">Total Units</p>
										</div>
											<div className="text-center p-4 rounded-xl bg-blue-50 border border-blue-200">
											<Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-blue-600">
												{occupiedUnitsCount}%
											</p>
											<p className="text-sm text-blue-700">Occupied</p>
										</div>
											<div className="text-center p-4 rounded-xl bg-purple-50 border border-purple-200">
											<DollarSign className="h-8 w-8 text-purple-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-purple-600">
											{formatCurrency(monthlyRevenue)}
											</p>
											<p className="text-sm text-purple-700">Monthly Revenue</p>
										</div>
				
										<div className="text-center p-4 rounded-xl bg-yellow-50 border border-yellow-200">
											<Star className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
											<p className="text-2xl font-bold text-yellow-600">
												{property.rating}
											</p>
											<p className="text-sm text-yellow-700">
												{property.reviews} Reviews
											</p>
										</div>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Current Tenants */}
						<div
							className="animate-in fade-in slide-in-from-left-4 duration-700 delay-900"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Current Tenants
									</CardTitle>
									<CardDescription>
										Active tenants in this property
									</CardDescription>
								</CardHeader>
								<CardContent>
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
																<div className="flex items-center space-x-3">
																	<Avatar className="h-10 w-10">
																		<AvatarImage
																			src={
																				tenant.profileImage
																					? tenant.profileImage.startsWith(
																							"http"
																					  )
																						? tenant.profileImage
																						: `${backendUrl.replace(
																								/\/$/,
																								""
																						  )}${tenant.profileImage}`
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
																		<p className="font-medium text-gray-900 truncate max-w-[150px]">
																			{`${tenant.firstname} ${tenant.lastname}`.trim()}
																		</p>
																		<p className="text-sm text-gray-500">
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
																	<p className="font-medium">
																		{lease?.startDate
																			? new Date(
																					lease.startDate
																			  ).toLocaleDateString()
																			: "N/A"}
																	</p>
																	<p className="text-gray-500">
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
																<span className="font-semibold">
																	{lease?.rentAmount
																		? formatCurrency(lease.rentAmount)
																		: "N/A"}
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
													<TableCell colSpan={6} className="text-center py-4">
														<p className="text-gray-600">No tenants found.</p>
													</TableCell>
												</TableRow>
											)}
										</TableBody>
									</Table>
								</CardContent>
							</Card>
						</div>

						{/* Tenant Modal */}
						{isModalOpen && selectedTenant && (
							<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
								<div className="bg-white w-full max-w-md rounded-lg shadow-xl">
									<div className="bg-gradient-to-r from-emerald-600 to-blue-600 text-white px-6 py-4 rounded-t-lg flex justify-between items-center">
										<h3 className="text-lg font-semibold">
											Tenant Information
										</h3>
										<button
											onClick={handleCloseModal}
											className="text-white hover:text-gray-200 text-xl"
											aria-label="Close modal"
										>
											×
										</button>
									</div>
									<div className="flex justify-center -mt-8">
										<Avatar className="h-20 w-20 ring-4 ring-white shadow-md">
											<AvatarImage
												src={
													selectedTenant.profileImage
														? selectedTenant.profileImage.startsWith("http")
															? selectedTenant.profileImage
															: `${backendUrl.replace(/\/$/, "")}${
																	selectedTenant.profileImage
															  }`
														: "/placeholder-user.jpg"
												}
												alt={`${selectedTenant.firstname} ${selectedTenant.lastname}`}
											/>
											<AvatarFallback className="bg-gradient-to-br from-emerald-500 to-blue-500 text-white font-bold text-lg">
												{`${selectedTenant.firstname?.[0] ?? "U"}${
													selectedTenant.lastname?.[0] ?? ""
												}`.toUpperCase()}
											</AvatarFallback>
										</Avatar>
									</div>
									<div className="p-6 space-y-3 text-center">
										<div className="flex justify-between border-b pb-1">
											<span className="text-sm text-gray-500">Full Name</span>
											<span className="text-sm font-medium text-gray-800">
												{`${selectedTenant.firstname} ${selectedTenant.lastname}`.trim()}
											</span>
										</div>
										<div className="flex justify-between border-b pb-1">
											<span className="text-sm text-gray-500">Role</span>
											<span className="text-sm font-medium text-gray-800">
												{selectedTenant.role}
											</span>
										</div>
										{selectedTenant.occupation && (
											<div className="flex justify-between border-b pb-1">
												<span className="text-sm text-gray-500">
													Occupation
												</span>
												<span className="text-sm font-medium text-gray-800">
													{selectedTenant.occupation}
												</span>
											</div>
										)}
										<div className="flex justify-between border-b pb-1">
											<span className="text-sm text-gray-500">Phone</span>
											<span className="text-sm font-medium text-gray-800">
												{selectedTenant.phone}
											</span>
										</div>
										<div className="flex justify-between border-b pb-1">
											<span className="text-sm text-gray-500">Email</span>
											<span className="text-sm font-medium text-gray-800">
												{selectedTenant.email}
											</span>
										</div>
										<div className="flex justify-between border-b pb-1">
											<span className="text-sm text-gray-500">Status</span>
											<span className="text-sm font-medium text-gray-800">
												{selectedTenant.status}
											</span>
										</div>
										<div className="flex justify-between border-b pb-1">
											<span className="text-sm text-gray-500">Tenant ID</span>
											<span className="text-sm font-medium text-gray-800">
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
												? `${backendUrl.replace(/\/$/, "")}${
														property.images[selectedImage]
												  }`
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
					<div className="xl:col-span-1 space-y-8">
						{/* Property Stats */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-600"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm sticky top-8">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Property Statistics
									</CardTitle>
									<CardDescription>
										Performance metrics and details
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-6">
									<div className="space-y-3">
										<div className="flex justify-between items-center">
											<span className="text-sm font-medium text-gray-700">
												Occupancy Rate
											</span>
											<span className="text-lg font-bold text-emerald-600">
												{occupiedUnitsCount}%
											</span>
										</div>
										<Progress value={occupiedUnitsCount} className="h-3" />
										<p className="text-xs text-gray-500">
											{occupiedUnitsCount} of {property.totalUnits} units
											occupied
										</p>
									</div>
									<Separator />
									<div className="space-y-4">
										<h4 className="font-semibold text-gray-900">
											Financial Overview
										</h4>
										<div className="space-y-3">
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Monthly Revenue:
												</span>
												<span className="font-semibold text-emerald-600 truncate max-w-[150px]">
													{formatCurrency(monthlyRevenue)}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Price per Unit:
												</span>
												<span className="font-medium truncate max-w-[150px]">
													{formatCurrency(property.pricePerUnit ?? 0)}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Annual Revenue:
												</span>
												<span className="font-semibold text-emerald-600 truncate max-w-[150px]">
													{formatCurrency(annualRevenue)}
												</span>
											</div>
										</div>
									</div>
									<Separator />
									<div className="space-y-4">
										<h4 className="font-semibold text-gray-900">
											Property Details
										</h4>
										<div className="space-y-3">
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">Bedrooms:</span>
												<span className="font-medium">{property.bedrooms}</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">
													Bathrooms:
												</span>
												<span className="font-medium">
													{property.bathrooms}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">Area:</span>
												<span className="font-medium">
													{property.squareMeters} sqm
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-sm text-gray-600">Rating:</span>
												<div className="flex items-center space-x-1">
													<Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
													<span className="font-medium">{property.rating}</span>
												</div>
											</div>
										</div>
									</div>
									<Separator />
									<div className="space-y-4">
										<h4 className="font-semibold text-gray-900">Amenities</h4>
										<div className="grid grid-cols-1 gap-2">
											{Array.isArray(property.amenities) &&
											property.amenities.length > 0 ? (
												property.amenities.map((amenity, index) => (
													<div
														key={index}
														className="flex items-center space-x-2 p-2 rounded-lg bg-emerald-50 border border-emerald-100"
													>
														<div className="w-2 h-2 bg-emerald-500 rounded-full" />
														<span className="text-sm text-emerald-700">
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
						</div>

						{/* Recent Activities */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-900"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="text-xl font-bold text-gray-900">
										Recent Activities
									</CardTitle>
									<CardDescription>
										Latest updates for this property
									</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="space-y-4">
										<p className="text-sm text-gray-600">
											No recent activities available.
										</p>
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
