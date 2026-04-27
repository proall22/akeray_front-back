"use client";

import { useEffect, useState } from "react";
import {
	Building,
	Phone,
	Mail,
	Calendar,
	Wrench,
	FileText,
	User,
	DollarSign,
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
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";

interface Property {
	id: string;
	name: string;
	address: string;
	totalUnits: number;
	monthlyRent: number;
	description: string;
	amenities?: string[];
	images?: string[];
	propertyType: string;
	owner?: Owner;
	unit: Unit;
}

interface Owner {
	firstname: string;
	lastname: string;
	phone?: string;
	email?: string;
	avatar?: string;
}

interface Unit {
	id: number;
	unitNumber: string;
	floor?: number;
	bedrooms?: number;
	bathrooms?: number;
	size?: number;
	rentPrice?: number;
	status?: string;
}

interface Lease {
	id: string;
	startDate: string;
	endDate: string;
	status: string;
	tenant: {
		id: number;
		firstname: string;
		lastname: string;
		email: string;
		phone: string;
	};
	property: {
		id: number;
		name: string;
		address: string;
		totalUnits: number;
		monthlyRent: number;
	};
	unit: {
		id: number;
		unitNumber: string;
		monthlyRent: number;
		size: number;
		floor?: number;
		bedrooms: number;
		bathrooms: number;
	};
}

interface Payment {
	id: string;
	month: string;
	amount: number;
	leaseId: string;
	paidDate: string | null;
	status: "paid" | "due" | "overdue" | "unpaid" | "rejected" | "pending";
	paymentMethod: string | null;
}

interface MaintenanceRequest {
	id: string;
	title: string;
	description: string;
	status: "completed" | "in progress" | string;
	priority: "High" | "Medium" | "Low" | string;
	createdAt: string;
	propertyId?: string | null;
	unitId?: string | null;
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

export default function PropertyDetailsPage() {
	const { id } = useParams();
	const [property, setProperty] = useState<Property | null>(null);
	const [units, setUnits] = useState<Unit[]>([]);
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [ownerData, setOwnerData] = useState<Owner | null>(null);
	const [payments, setPayments] = useState<Payment[]>([]);
	const [maintenanceRequests, setMaintenanceRequests] = useState<
		MaintenanceRequest[]
	>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const backendUrl = "http://localhost:5000";
	const MAX_VISIBLE_ITEMS = 3;
	const visibleMaintenanceRequests = maintenanceRequests
		.filter((req) => req.propertyId === property?.id)
		.slice(0, MAX_VISIBLE_ITEMS);

	useEffect(() => {
		async function fetchData() {
			if (!id) return;
			setIsLoading(true);
			setError("");

			try {
				// Fetch property and units
				const [propertyRes, unitsRes, leaseRes] = await Promise.all([
					api.get<Property>(`/tenant/properties/${id}`),
					api.get<Unit[]>(`/properties/${id}/units`),
					api.get<Lease[]>("/tenant/leases"),
				]);

				setProperty(propertyRes.data);
				setUnits(unitsRes.data);

				// Fetch lease and owner
				const matchingLease = leaseRes.data.find(
					(lease) => lease.property.id === Number(id)
				);
				if (!matchingLease) {
					setError("No lease found for this property.");
					setLeaseData(null);
					setOwnerData(null);
				} else {
					setLeaseData(matchingLease);
					const ownerId = matchingLease.property.ownerId;
					if (ownerId) {
						const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);
						setOwnerData(ownerRes.data);
					}
				}

				// Fetch payments
				if (matchingLease?.id) {
					const paymentsRes = await api.get<Payment[]>(
						`/tenant/payments/lease/${matchingLease.id}`
					);
					setPayments(paymentsRes.data);
				}

				// Fetch maintenance requests
				const params = new URLSearchParams();
				params.append("propertyId", id as string);
				if (matchingLease?.unit?.id) {
					params.append("unitId", matchingLease.unit.id.toString());
				}
				const maintenanceRes = await api.get<MaintenanceRequest[]>(
					`/tenant/maintenance?${params.toString()}`
				);
				setMaintenanceRequests(maintenanceRes.data);
			} catch (err: any) {
				setError(
					err?.response?.data?.message || "Failed to load property data."
				);
			} finally {
				setIsLoading(false);
			}
		}

		fetchData();
	}, [id]);

	const daysUntilExpiry = leaseData?.endDate
		? Math.ceil(
				(new Date(leaseData.endDate).getTime() - Date.now()) /
					(1000 * 60 * 60 * 24)
		  )
		: null;

	const getLeaseProgress = (startDate: string, endDate: string) => {
		const start = new Date(startDate).getTime();
		const end = new Date(endDate).getTime();
		const now = new Date().getTime();
		const progress = ((now - start) / (end - start)) * 100;
		return Math.min(Math.max(progress, 0), 100);
	};

	if (isLoading) {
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

	if (error || !property) {
		return (
			<DashboardLayout>
				<div className="p-3">
					<Alert variant="destructive" className="mb-3">
						<AlertDescription className="text-xs">
							{error || "Property not found."}
						</AlertDescription>
					</Alert>
					<Button
						asChild
						className="mb-3 border-gray-300 hover:bg-emerald-50 text-xs"
					>
						<Link href="/dashboard/tenant/my-properties">
							<Building className="h-4 w-4 mr-1" />
							Back to My Properties
						</Link>
					</Button>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-3 p-3">
				{/* Header */}
				<div>
					<Button
						asChild
						className="mb-3 border-gray-300 hover:bg-emerald-50 text-xs"
					>
						<Link href="/dashboard/tenant/my-properties">
							<Building className="h-4 w-4 mr-1" />
							Back to My Properties
						</Link>
					</Button>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								{property.name}
							</h1>
							<p className="text-sm text-gray-600 flex items-center">
								<Building className="h-4 w-4 mr-1" />
								Unit {leaseData?.unit?.unitNumber ?? "N/A"}
							</p>
							{leaseData?.startDate && leaseData?.endDate ? (
								<p className="text-xs text-gray-500 flex items-center">
									<Calendar className="h-4 w-4 mr-1" />
									Lease: {new Date(
										leaseData.startDate
									).toLocaleDateString()} -{" "}
									{new Date(leaseData.endDate).toLocaleDateString()}
								</p>
							) : (
								<p className="text-xs text-gray-500 flex items-center">
									<Calendar className="h-4 w-4 mr-1" />
									Lease: Not available
								</p>
							)}
						</div>
						<div className="flex space-x-2">
							<Button
								asChild
								className="border-gray-300 hover:bg-purple-50 text-xs"
							>
								<Link href={`/dashboard/tenant/maintenance`}>
									<Wrench className="h-4 w-4 mr-1" />
									Request Maintenance
								</Link>
							</Button>
							<Button
								asChild
								className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
							>
								<Link href={`/dashboard/tenant/payments`}>
									<DollarSign className="h-4 w-4 mr-1" />
									Make Payment
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-3">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				{/* Property Overview */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
					<CardHeader className="p-2">
						<CardTitle className="flex items-center space-x-2 text-sm font-medium text-gray-900">
							<Building className="h-4 w-4 text-emerald-600" />
							<span>Property Overview</span>
						</CardTitle>
					</CardHeader>
					<CardContent className="p-2">
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">
									Monthly Rent
								</p>
								<p className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
									{formatCurrency(leaseData?.unit?.monthlyRent)}
								</p>
								<p className="text-xs text-gray-600">
									{daysUntilExpiry !== null
										? `${daysUntilExpiry} days remaining`
										: "N/A"}
								</p>
							</div>
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">
									Unit Details
								</p>
								<p className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
									{leaseData?.unit?.size ?? "N/A"} m²
								</p>
								<p className="text-xs text-gray-600">
									{leaseData?.unit?.unitNumber
										? `${leaseData.unit?.bedrooms} bed • ${leaseData.unit.bathrooms} bath`
										: "No unit info available"}
								</p>
							</div>
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">
									Lease Status
								</p>
								<Badge className={`${getStatusColor(property.status)} text-xs`}>
									{property.status}
								</Badge>
								<p className="text-xs text-gray-600">
									{daysUntilExpiry !== null
										? `${daysUntilExpiry} days remaining`
										: "N/A"}
								</p>
							</div>
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">
									Payment Status
								</p>
								{payments.length > 0 ? (
									<Badge
										className={`${getPaymentStatusColor(
											payments[0].status
										)} text-xs`}
									>
										{payments[0].status}
									</Badge>
								) : (
									<p className="text-xs text-gray-600">N/A</p>
								)}
							</div>
						</div>
					</CardContent>
				</Card>

				{/* Lease Information & Landlord/Quick Actions */}
				<div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
					{/* Lease Information */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardHeader className="p-2">
							<CardTitle className="text-sm font-medium text-gray-900">
								Lease Information
							</CardTitle>
							<CardDescription className="text-xs text-gray-600">
								Your current lease details and progress
							</CardDescription>
						</CardHeader>
						<CardContent className="p-2 space-y-2">
							{/* Lease Progress */}
							{leaseData?.startDate && leaseData?.endDate ? (
								<div className="space-y-1">
									<div className="flex justify-between items-center">
										<span className="text-xs font-medium text-gray-600">
											Lease Progress
										</span>
										<span className="text-xs text-gray-600">
											{daysUntilExpiry !== null
												? `${daysUntilExpiry} days remaining`
												: "N/A"}
										</span>
									</div>
									<Progress
										value={getLeaseProgress(
											leaseData.startDate,
											leaseData.endDate
										)}
										className="h-1.5"
									/>
									<div className="flex justify-between text-xs text-gray-500">
										<span className="truncate max-w-[100px]">
											{new Date(leaseData.startDate).toLocaleDateString()}
										</span>
										<span className="truncate max-w-[100px]">
											{new Date(leaseData.endDate).toLocaleDateString()}
										</span>
									</div>
								</div>
							) : (
								<div className="flex flex-col justify-center items-center p-2 bg-gray-50 rounded-lg">
									<Calendar className="h-5 w-5 text-gray-400 mb-1" />
									<p className="text-xs text-gray-600">
										No lease information available
									</p>
								</div>
							)}

							<Separator />

							{/* Unit Details */}
							<div className="space-y-1">
								<h4 className="text-xs font-medium text-gray-900">
									Unit Details
								</h4>
								<div className="grid grid-cols-2 gap-2">
									<div className="p-2 rounded-lg bg-blue-50 border border-blue-100 text-center">
										<p className="text-xs font-medium text-gray-900">
											{leaseData?.unit?.bedrooms ?? "N/A"}
										</p>
										<p className="text-xs text-gray-600">Bedrooms</p>
									</div>
									<div className="p-2 rounded-lg bg-purple-50 border border-purple-100 text-center">
										<p className="text-xs font-medium text-gray-900">
											{leaseData?.unit?.bathrooms ?? "N/A"}
										</p>
										<p className="text-xs text-gray-600">Bathrooms</p>
									</div>
									<div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-center">
										<p className="text-xs font-medium text-gray-900">
											{leaseData?.unit?.size ?? "N/A"}
										</p>
										<p className="text-xs text-gray-600">Total Area</p>
									</div>
									<div className="p-2 rounded-lg bg-orange-50 border border-orange-100 text-center">
										<p className="text-xs font-medium text-gray-900">
											{property.unit?.floor ?? "0"}
										</p>
										<p className="text-xs text-gray-600">Floor</p>
									</div>
								</div>
							</div>

							<Separator />

							{/* Unit Features */}
							<div className="space-y-1">
								<h4 className="text-xs font-medium text-gray-900">
									Unit Features
								</h4>
								{property?.amenities?.length ? (
									<div className="grid grid-cols-1 gap-1">
										{property.amenities.map((amenity, index) => (
											<div
												key={index}
												className="flex items-center space-x-2 p-1 rounded-lg bg-emerald-50 border border-emerald-100"
											>
												<div className="w-2 h-2 bg-emerald-500 rounded-full" />
												<span className="text-xs text-gray-600 truncate max-w-[200px]">
													{amenity}
												</span>
											</div>
										))}
									</div>
								) : (
									<p className="text-xs text-gray-600 italic">
										No amenities listed
									</p>
								)}
							</div>
						</CardContent>
					</Card>

					{/* Landlord & Quick Actions */}
					<div className="space-y-3">
						{/* Landlord Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader className="p-2">
								<CardTitle className="text-sm font-medium text-gray-900">
									Property Owner
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Contact information for your landlord
								</CardDescription>
							</CardHeader>
							<CardContent className="p-2 space-y-2">
								{property.owner ? (
									<div className="space-y-2">
										<div className="flex items-center space-x-2 p-2 rounded-lg bg-gray-50 border border-gray-100">
											<Avatar className="h-8 w-8 flex-shrink-0 ring-2 ring-gray-200">
												<AvatarImage
													src={property.owner.avatar}
													alt={`${property.owner.firstname} ${property.owner.lastname}`}
												/>
												<AvatarFallback className="bg-gray-200 text-gray-600 text-xs">
													{property.owner.firstname
														? property.owner.firstname.charAt(0) +
														  (property.owner.lastname
																? property.owner.lastname.charAt(0)
																: "")
														: "PO"}
												</AvatarFallback>
											</Avatar>
											<div className="flex-1">
												<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
													{`${property.owner.firstname} ${property.owner.lastname}`.trim() ||
														"Unknown Owner"}
												</p>
												<p className="text-xs text-gray-600">Property Owner</p>
											</div>
										</div>
										<div className="space-y-1">
											<div className="flex items-center space-x-2 p-1 rounded-lg hover:bg-gray-50">
												<div className="p-1 rounded-full bg-emerald-50">
													<Phone className="h-4 w-4 text-emerald-600" />
												</div>
												<p className="text-xs text-gray-600 truncate max-w-[140px]">
													{property.owner.phone || "No phone available"}
												</p>
											</div>
											<div className="flex items-center space-x-2 p-1 rounded-lg hover:bg-gray-50">
												<div className="p-1 rounded-full bg-blue-50">
													<Mail className="h-4 w-4 text-blue-600" />
												</div>
												<p className="text-xs text-gray-600 truncate max-w-[140px]">
													{property.owner.email || "No email available"}
												</p>
											</div>
										</div>
										<Button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
											Contact Landlord
										</Button>
									</div>
								) : (
									<div className="flex flex-col justify-center items-center p-2 bg-gray-50 rounded-lg">
										<Building className="h-5 w-5 text-gray-400 mb-1" />
										<p className="text-xs text-gray-600">
											No landlord information available
										</p>
									</div>
								)}
							</CardContent>
						</Card>

						{/* Quick Actions */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader className="p-2">
								<CardTitle className="text-sm font-medium text-gray-900">
									Quick Actions
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Manage your rental property
								</CardDescription>
							</CardHeader>
							<CardContent className="p-2">
								<div className="grid grid-cols-2 gap-2">
									<Button
										variant="outline"
										className="h-16 flex-col space-y-1 border-gray-300 hover:bg-emerald-50 text-xs"
										asChild
									>
										<Link href={`/dashboard/tenant/payments`}>
											<DollarSign className="h-4 w-4 text-emerald-600" />
											View Payments
										</Link>
									</Button>
									<Button
										variant="outline"
										className="h-16 flex-col space-y-1 border-gray-300 hover:bg-orange-50 text-xs"
										asChild
									>
										<Link href={`/dashboard/tenant/maintenance`}>
											<Wrench className="h-4 w-4 text-orange-600" />
											Maintenance
										</Link>
									</Button>
									<Button
										variant="outline"
										className="h-16 flex-col space-y-1 border-gray-300 hover:bg-blue-50 text-xs"
										asChild
									>
										<Link href={`/dashboard/tenant/lease`}>
											<FileText className="h-4 w-4 text-blue-600" />
											Lease Details
										</Link>
									</Button>
									<Button
										variant="outline"
										className="h-16 flex-col space-y-1 border-gray-300 hover:bg-purple-50 text-xs"
									>
										<User className="h-4 w-4 text-purple-600" />
										Lease Renewal
									</Button>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Recent Activity */}
				<div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
					{/* Recent Payments */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardHeader className="p-2">
							<CardTitle className="text-sm font-medium text-gray-900">
								Recent Payments
							</CardTitle>
							<CardDescription className="text-xs text-gray-600">
								Your latest rent payments
							</CardDescription>
						</CardHeader>
						<CardContent className="p-2">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="text-xs">Month</TableHead>
										<TableHead className="text-xs">Amount</TableHead>
										<TableHead className="text-xs">Status</TableHead>
										<TableHead className="text-xs">Date</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{leaseData ? (
										payments
											.filter(
												(p) => p.status === "paid" && p.leaseId === leaseData.id
											)
											.sort(
												(a, b) =>
													new Date(b.paidDate ?? "").getTime() -
													new Date(a.paidDate ?? "").getTime()
											)
											.slice(0, 3)
											.map((payment) => {
												const paidDate = payment.paidDate
													? new Date(payment.paidDate)
													: null;
												const monthName = paidDate
													? paidDate.toLocaleString("default", {
															month: "long",
													  })
													: "Unknown";
												return (
													<TableRow key={payment.id}>
														<TableCell className="text-xs truncate max-w-[100px]">
															{monthName}
														</TableCell>
														<TableCell className="text-xs truncate max-w-[100px]">
															{formatCurrency(payment.amount)}
														</TableCell>
														<TableCell>
															<Badge
																className={`${getPaymentStatusColor(
																	payment.status
																)} text-xs`}
															>
																{payment.status}
															</Badge>
														</TableCell>
														<TableCell className="text-xs truncate max-w-[100px]">
															{paidDate?.toLocaleDateString() || "N/A"}
														</TableCell>
													</TableRow>
												);
											})
									) : (
										<TableRow>
											<TableCell
												colSpan={4}
												className="text-center text-xs text-gray-600 py-4"
											>
												No payments available
											</TableCell>
										</TableRow>
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>

					{/* Maintenance Requests */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardHeader className="p-2">
							<CardTitle className="text-sm font-medium text-gray-900">
								Maintenance Requests
							</CardTitle>
							<CardDescription className="text-xs text-gray-600">
								Recent maintenance for this property
							</CardDescription>
						</CardHeader>
						<CardContent className="p-2 space-y-2">
							{visibleMaintenanceRequests.length === 0 ? (
								<div className="flex flex-col items-center justify-center h-[100px] space-y-2">
									<Wrench className="h-5 w-5 text-gray-400" />
									<p className="text-xs text-gray-600">
										No maintenance requests available
									</p>
								</div>
							) : (
								visibleMaintenanceRequests.map((request) => (
									<div
										key={request.id}
										className="p-2 rounded-lg border border-gray-100 hover:bg-gray-50"
									>
										<div className="flex items-start space-x-2">
											<div className="p-1 rounded-full bg-orange-50">
												{request.status === "completed" ? (
													<Wrench className="h-4 w-4 text-emerald-600" />
												) : (
													<Wrench className="h-4 w-4 text-orange-600" />
												)}
											</div>
											<div className="flex-1">
												<p className="text-xs font-medium text-gray-900 truncate max-w-[200px]">
													{request.title}
												</p>
												<p className="text-xs text-gray-600 truncate max-w-[200px]">
													{request.description}
												</p>
												<div className="flex items-center justify-between mt-1">
													<p className="text-xs text-gray-600">
														{new Date(request.createdAt).toLocaleDateString(
															"en-US",
															{
																year: "numeric",
																month: "short",
																day: "numeric",
															}
														)}
													</p>
													<div className="flex items-center space-x-1">
														<Badge
															className={
																request.priority === "High"
																	? "bg-red-100 text-red-800"
																	: request.priority === "Medium"
																	? "bg-yellow-100 text-yellow-800"
																	: "bg-green-100 text-green-800"
															}
														>
															{request.priority}
														</Badge>
														<Badge
															className={
																request.status === "completed"
																	? "bg-emerald-100 text-emerald-800"
																	: "bg-orange-100 text-orange-800"
															}
														>
															{request.status === "completed"
																? "Completed"
																: "In Progress"}
														</Badge>
													</div>
												</div>
											</div>
										</div>
									</div>
								))
							)}
						</CardContent>
					</Card>
				</div>
			</div>
		</DashboardLayout>
	);

	function getStatusColor(status: string) {
		switch (status) {
			case "active":
				return "bg-emerald-100 text-emerald-800";
			case "inactive":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	}

	function getPaymentStatusColor(status: string) {
		switch (status) {
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "due":
				return "bg-yellow-100 text-yellow-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	}
}
