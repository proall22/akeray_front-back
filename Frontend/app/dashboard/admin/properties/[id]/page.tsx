"use client";

import { useEffect, useMemo, useState } from "react";
import {
	ArrowLeft,
	Edit,
	Trash2,
	Building,
	MapPin,
	Users,
	DollarSign,
	Eye,
	Calendar,
	Mail,
	Phone,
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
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
	name: string;
	address: string;
	city: string;
	type: string;
	totalUnits?: number;
	occupiedUnits?: number;
	pricePerUnit?: number;
	status?: string;
	description?: string;
	amenities?: string[];
	images?: string[];
	units?: any[];
	tenants?: any[];
	ownerId?: string;
}

export default function PropertyDetailsPage() {
	const params = useParams();
	const router = useRouter();
	const { toast } = useToast();
	const propertyId = String(params.id || "");

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [property, setProperty] = useState<any | null>(null);
	const [owner, setOwner] = useState<any | null>(null);

	const statusColor = (status: string) => {
		switch ((status || "").toLowerCase()) {
			case "active":
				return "bg-green-100 text-green-800";
			case "maintenance":
				return "bg-orange-100 text-orange-800";
			case "inactive":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const unitStatusColor = (status: string) => {
		switch ((status || "").toLowerCase()) {
			case "occupied":
				return "bg-green-100 text-green-800";
			case "vacant":
				return "bg-yellow-100 text-yellow-800";
			case "maintenance":
				return "bg-orange-100 text-orange-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	useEffect(() => {
		const load = async () => {
			setLoading(true);
			setError("");

			try {
				const res = await api.get<Property>(`/admin/properties/${propertyId}`);
				const p = res.data;

				const totalUnits =
					p.totalUnits ?? (Array.isArray(p.units) ? p.units.length : 0);
				const occupiedUnits =
					p.occupiedUnits ?? (Array.isArray(p.tenants) ? p.tenants.length : 0);
				const monthlyRevenue = Number(p.pricePerUnit || 0) * occupiedUnits;

				setProperty({
					id: p.id,
					name: p.name,
					address: p.address,
					city: p.city,
					propertyType: p.type,
					totalUnits,
					occupiedUnits,
					monthlyRevenue,
					status: p.status || "active",
					description: p.description || "",
					amenities: Array.isArray(p.amenities) ? p.amenities : [],
					images: Array.isArray(p.images) ? p.images : [],
					units: Array.isArray(p.units) ? p.units : [],
					tenants: Array.isArray(p.tenants) ? p.tenants : [],
					ownerId: p.ownerId,
					pricePerUnit: Number(p.pricePerUnit || 0),
				});

				if (p.ownerId) {
					try {
						const ownerRes = await api.get(`/admin/${p.ownerId}`);
						setOwner(ownerRes.data);
					} catch {
						setOwner(null);
					}
				}
			} catch (e: any) {
				setError(e?.response?.data?.message || "Failed to load property");
			} finally {
				setLoading(false);
			}
		};

		if (propertyId) load();
	}, [propertyId]);

	const occupancyRate = useMemo(() => {
		if (!property) return 0;
		if (!property.totalUnits) return 0;
		return Math.round((property.occupiedUnits / property.totalUnits) * 100);
	}, [property]);

	const resolvedImages = useMemo(() => {
		if (!property) return [] as string[];
		return (property.images || []).map((img: string) =>
			img.startsWith("http")
				? img
				: `http://localhost:5000/uploads/properties/${img}`
		);
	}, [property]);

	const handleDelete = async () => {
		try {
			await api.delete(`/admin/properties/${propertyId}`);
			toast({
				title: "ንብረት ተሰርዟል / Property Deleted",
				description: `${property?.name || "Property"} has been removed`,
			});
			router.push("/dashboard/admin/properties");
		} catch (e: any) {
			toast({
				title: "Delete failed",
				description: e?.response?.data?.message || "Unexpected error",
				variant: "destructive",
			});
		}
	};

	if (error || !property) {
		return (
			<DashboardLayout>
				<div className="p-4 text-center text-red-600 text-sm">
					{error || ""}
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div className="flex items-center space-x-4">
						<Button
							variant="outline"
							size="sm"
							className="hover:bg-gray-100 transition-colors duration-200"
						>
							<Link
								href="/dashboard/admin/properties"
								className="flex items-center"
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								ተመለስ / Back
							</Link>
						</Button>
						<div>
							<h1 className="text-xl font-semibold text-gray-900">
								የንብረት ዝርዝር / Property Details
							</h1>
							<p className="text-gray-600 text-xs mt-1">
								ሙሉ የንብረት መረጃ እና ስታቲስቲክስ / Complete property information and
								statistics
							</p>
						</div>
					</div>
					<div className="flex space-x-2">
						<Button
							variant="outline"
							className="hover:bg-gray-100 transition-colors duration-200"
						>
							<Link
								href={`/dashboard/admin/properties/${propertyId}/edit`}
								className="flex items-center"
							>
								<Edit className="h-4 w-4 mr-2" />
								አርም / Edit
							</Link>
						</Button>
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button
									variant="outline"
									className="text-red-600 hover:text-red-700 hover:bg-gray-100 transition-colors duration-200"
								>
									<Trash2 className="h-4 w-4 mr-2" />
									ሰርዝ / Delete
								</Button>
							</AlertDialogTrigger>
							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle>
										ንብረት ሰርዝ / Delete Property
									</AlertDialogTitle>
									<AlertDialogDescription>
										Are you sure you want to delete {property.name}? This action
										cannot be undone.
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel>ተወው / Cancel</AlertDialogCancel>
									<AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white">
										ሰርዝ / Delete
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					</div>
				</div>

				{/* Property Overview */}
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
					<Card className="lg:col-span-2 border border-gray-200 rounded-lg p-4">
						<CardHeader className="p-4">
							<div className="flex justify-between items-start">
								<div>
									<CardTitle className="text-lg font-semibold text-gray-900">
										{property.name}
									</CardTitle>
									<CardDescription className="flex items-center text-xs text-gray-600 mt-1">
										<MapPin className="h-3 w-3 mr-1" />
										{[property.address, property.city]
											.filter(Boolean)
											.join(", ")}
									</CardDescription>
								</div>
								<Badge className={`text-xs ${statusColor(property.status)}`}>
									{property.status}
								</Badge>
							</div>
						</CardHeader>
						<CardContent className="p-4">
							<div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
								<div className="text-center p-3 bg-gray-50 rounded-lg">
									<Building className="h-6 w-6 text-gray-600 mx-auto mb-1" />
									<p className="text-sm font-medium text-gray-900">
										{property.totalUnits}
									</p>
									<p className="text-xs text-gray-500">
										ጠቅላለ ክፍሎች / Total Units
									</p>
								</div>
								<div className="text-center p-3 bg-gray-50 rounded-lg">
									<Users className="h-6 w-6 text-gray-600 mx-auto mb-1" />
									<p className="text-sm font-medium text-gray-900">
										{occupancyRate}%
									</p>
									<p className="text-xs text-gray-500">መኖሪያ / Occupancy</p>
								</div>
								<div className="text-center p-3 bg-gray-50 rounded-lg">
									<DollarSign className="h-6 w-6 text-gray-600 mx-auto mb-1" />
									<p className="text-sm font-medium text-gray-900">
										{(property.monthlyRevenue / 1000).toFixed(0)}K ETB
									</p>
									<p className="text-xs text-gray-500">
										ወርሃዊ ገቢ / Monthly Revenue
									</p>
								</div>
								<div className="text-center p-3 bg-gray-50 rounded-lg">
									<Building className="h-6 w-6 text-gray-600 mx-auto mb-1" />
									<p className="text-sm font-medium text-gray-900">
										{property.occupiedUnits}
									</p>
									<p className="text-xs text-gray-500">የተያዙ / Occupied</p>
								</div>
							</div>

							<div className="space-y-3">
								<div>
									<h4 className="text-sm font-medium text-gray-900 mb-1">
										መግለጫ / Description
									</h4>
									<p className="text-xs text-gray-600">
										{property.description || "No description provided."}
									</p>
								</div>

								<Separator className="bg-gray-200" />

								<div>
									<h4 className="text-sm font-medium text-gray-900 mb-2">
										ተጨማሪ አገልግሎቶች / Amenities
									</h4>
									{property.amenities && property.amenities.length > 0 ? (
										<div className="grid grid-cols-2 gap-1">
											{property.amenities.map(
												(amenity: string, index: number) => (
													<span key={index} className="text-xs text-gray-600">
														{amenity}
													</span>
												)
											)}
										</div>
									) : (
										<p className="text-xs text-gray-500">
											No amenities listed.
										</p>
									)}
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Owner Information */}
					<Card className="border border-gray-200 rounded-lg p-4">
						<CardHeader className="p-4">
							<CardTitle className="text-lg font-semibold text-gray-900 flex items-center">
								<Users className="h-4 w-4 text-gray-600 mr-2" />
								የባለቤት መረጃ / Owner Information
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4">
							<div className="space-y-3">
								<div className="flex items-center space-x-3">
									<Avatar className="h-10 w-10">
										<AvatarImage src="/placeholder-user.jpg" />
										<AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
											{owner
												? `${(owner.firstname || "")[0] || ""}${
														(owner.lastname || "")[0] || ""
												  }`
												: "--"}
										</AvatarFallback>
									</Avatar>
									<div>
										<p className="text-sm font-medium text-gray-900">
											{owner
												? `${owner.firstname ?? ""} ${
														owner.lastname ?? ""
												  }`.trim() || owner.email
												: "-"}
										</p>
										<p className="text-xs text-gray-500">Property Owner</p>
									</div>
								</div>
								<Separator className="bg-gray-200" />
								<div className="space-y-2">
									<div className="flex items-center space-x-2">
										<Mail className="h-3 w-3 text-gray-400" />
										<span className="text-xs text-gray-600">
											{owner?.email || "-"}
										</span>
									</div>
									<div className="flex items-center space-x-2">
										<Phone className="h-3 w-3 text-gray-400" />
										<span className="text-xs text-gray-600">
											{owner?.phone || "-"}
										</span>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Property Images */}
				<Card className="border border-gray-200 rounded-lg p-4">
					<CardHeader className="p-4">
						<CardTitle className="text-lg font-semibold text-gray-900">
							የንብረት ምስሎች / Property Images
						</CardTitle>
					</CardHeader>
					<CardContent className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
						{resolvedImages.map((image: string, index: number) => (
							<img
								key={index}
								src={image}
								alt={`${property.name} - Image ${index + 1}`}
								className="w-full h-24 object-cover rounded-lg border border-gray-200"
							/>
						))}
					</CardContent>
				</Card>

				{/* Units Overview */}
				<Card className="border border-gray-200 rounded-lg p-4">
					<CardHeader className="p-4">
						<CardTitle className="text-lg font-semibold text-gray-900">
							የክፍሎች ዝርዝር / Units Overview
						</CardTitle>
						<CardDescription className="text-xs text-gray-500">
							ሁሉም ክፍሎች እና ሁኔታቸው / All units and their status
						</CardDescription>
					</CardHeader>
					<CardContent className="p-4">
						{Array.isArray(property.units) && property.units.length > 0 ? (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="text-xs">ክፍል / Unit</TableHead>
										<TableHead className="text-xs">ተከራይ / Tenant</TableHead>
										<TableHead className="text-xs">
											ወርሃዊ ክራይ / Monthly Rent
										</TableHead>
										<TableHead className="text-xs">ሁኔታ / Status</TableHead>
										<TableHead className="text-xs">
											የውል ማብቂያ / Lease End
										</TableHead>
										<TableHead className="text-xs text-right">
											እርምጃዎች / Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{property.units.map((u: any, idx: number) => {
										const tenantFirstName = u.lease?.tenant?.firstName || null;
										const tenantLastName = u.lease?.tenant?.lastName || null;
										const tenantName =
											tenantFirstName && tenantLastName
												? `${tenantFirstName} ${tenantLastName}`
												: "N/A";

										const status =
											u.status ||
											(tenantName !== "N/A" ? "occupied" : "vacant");

										const rent = u.rent ?? property.pricePerUnit ?? 0;

										const leaseEnd =
											u.lease?.leaseEnd || u.leaseEnd || u.lease_end || null;

										return (
											<TableRow key={u.id || idx}>
												<TableCell className="text-xs font-medium">
													Unit {u.id || idx + 1}
												</TableCell>
												<TableCell className="text-xs">{tenantName}</TableCell>
												<TableCell className="text-xs">
													{Number(rent).toLocaleString()} ETB
												</TableCell>
												<TableCell className="text-xs">
													<Badge
														className={`text-xs ${unitStatusColor(status)}`}
													>
														{status}
													</Badge>
												</TableCell>
												<TableCell className="text-xs">
													{leaseEnd
														? new Date(leaseEnd).toLocaleDateString()
														: "N/A"}
												</TableCell>
												<TableCell className="text-xs text-right">
													<Button
														variant="ghost"
														size="sm"
														className="hover:bg-gray-100 transition-colors duration-200"
													>
														<Eye className="h-3 w-3" />
													</Button>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						) : (
							<p className="text-xs text-gray-500">No units data available.</p>
						)}
					</CardContent>
				</Card>

				{/* Maintenance History */}
				<Card className="border border-gray-200 rounded-lg p-4">
					<CardHeader className="p-4">
						<CardTitle className="text-lg font-semibold text-gray-900">
							የጥገና ታሪክ / Maintenance History
						</CardTitle>
					</CardHeader>
					<CardContent className="p-4">
						<p className="text-xs text-gray-500">
							No maintenance data available.
						</p>
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
