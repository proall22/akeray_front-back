"use client";

import React, { useState, useEffect } from "react";
import {
	Home,
	DollarSign,
	Calendar,
	Wrench,
	Phone,
	Mail,
	Clock,
	CheckCircle,
	Plus,
	FileText,
	CreditCard,
} from "lucide-react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import { cn } from "@/lib/utils";

interface PaymentType {
	id: string;
	amount: number;
	date: string;
	status: string;
	month: string;
}

interface MaintenanceRequestType {
	id: string;
	title: string;
	description: string;
	status: "completed" | "in progress" | string;
	priority: "High" | "Medium" | "Low" | string;
	createdAt: string;
}

interface TenantInfoType {
	id: number;
	property: { name: string; amenities: string };
	unit: string;
	leaseStart: string;
	leaseEnd: string;
	monthlyRent: number;
	digitalSignature: string;
	status: string;
}

interface LandlordInfoType {
	id: string;
	name: string;
	company: string;
	phone: string;
	email: string;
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
	propertyType: string;
	availableUnits?: number;
	yearBuilt?: string;
}

interface Owner {
	firstname: string;
	lastname: string;
	avatar?: string;
	phone?: string;
	email?: string;
	company?: string;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function TenantDashboard() {
	const [loading, setLoading] = useState<boolean>(true);
	const [error, setError] = useState<string | null>(null);
	const [tenantInfo, setTenantInfo] = useState<TenantInfoType | null>(null);
	const [properties, setProperties] = useState<Property[]>([]);
	const [paymentHistory, setPaymentHistory] = useState<PaymentType[]>([]);
	const [maintenanceRequests, setMaintenanceRequests] = useState<
		MaintenanceRequestType[]
	>([]);
	const params = useParams();
	const tenantId = params?.tenantId;
	const MAX_VISIBLE_ITEMS = 3;

	const visiblePayments = paymentHistory.slice(0, MAX_VISIBLE_ITEMS);
	const visibleMaintenanceRequests = maintenanceRequests.slice(
		0,
		MAX_VISIBLE_ITEMS,
	);

	const getEmoji = (amenity: string) => {
		const lower = amenity.toLowerCase();
		if (lower.includes("pool")) return "🏊";
		if (lower.includes("wifi")) return "📶";
		if (lower.includes("parking")) return "🚗";
		if (lower.includes("gym")) return "🏋️";
		if (lower.includes("air conditioning") || lower.includes("ac")) return "❄️";
		if (lower.includes("pet")) return "🐶";
		return "✔️";
	};

	useEffect(() => {
		async function fetchData() {
			setLoading(true);
			setError(null);

			try {
				const profileRes = await api.get<TenantInfoType>("/tenant/me");
				setTenantInfo(profileRes.data);

				try {
					const rentalRes = await api.get("/tenant/rental-info");
					const rentals = rentalRes.data;

					if (!rentals || (Array.isArray(rentals) && rentals.length === 0)) {
						setTenantInfo(null);
					} else {
						let latestRental;
						if (Array.isArray(rentals)) {
							latestRental = rentals.sort(
								(a, b) =>
									new Date(b.startDate).getTime() -
									new Date(a.startDate).getTime(),
							)[0];
						} else {
							latestRental = rentals;
						}
						setTenantInfo(latestRental as TenantInfoType);
					}
				} catch (error: any) {
					if (error.response?.status === 404) {
						setTenantInfo(null);
					} else {
						console.error("Error fetching rental info:", error);
						setTenantInfo(null);
					}
				}

				const [paymentsRes, maintenanceRes, propertiesRes] = await Promise.all([
					api.get<PaymentType[]>("/tenant/payments"),
					api.get<MaintenanceRequestType[]>("/tenant/maintenance"),
					api.get<Property[]>("/tenant/my-properties"),
				]);

				setPaymentHistory(paymentsRes.data);
				setMaintenanceRequests(maintenanceRes.data);
				setProperties(
					Array.isArray(propertiesRes.data) ? propertiesRes.data : [],
				);
			} catch (err: any) {
				setError(err.response?.data?.message || err.message || "Unknown error");
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, [tenantId]);

	const amenities = tenantInfo?.property?.amenities
		? Array.isArray(tenantInfo.property.amenities)
			? tenantInfo.property.amenities
			: tenantInfo.property.amenities.split(",")
		: [];

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh] bg-background">
					<div className="w-12 h-12 border-4 border-primaryBlue-100 border-t-primaryBlue-600 rounded-full animate-spin"></div>
					<p className="mt-4 text-sm text-foreground/60 font-medium">
						Loading tenant dashboard...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-xl font-bold text-foreground">
								Tenant Dashboard
							</h1>
							<p className="text-sm text-muted-foreground font-medium">
								Welcome back, here's your rental insight.
							</p>
							<p className="text-[10px] text-muted-foreground/60 uppercase tracking-widest font-bold">
								Lease • Payments • Maintenance
							</p>
						</div>
						<div className="flex flex-col sm:flex-row gap-3">
							<Button
								variant="outline"
								asChild
								className="border-primaryBlue-200 hover:bg-primaryBlue-50 text-sm rounded-xl transition-all"
							>
								<Link href="/dashboard/tenant/payments">
									<Plus className="h-4 w-4 mr-2" />
									Make Payment
								</Link>
							</Button>
							<Button
								variant="outline"
								asChild
								className="border-orange-200 hover:bg-orange-50 text-sm rounded-xl transition-all"
							>
								<Link href="/dashboard/tenant/maintenance/new">
									<Wrench className="h-4 w-4 mr-2" />
									Request Maintenance
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{/* Rental Info Card */}
				<Card className="border-border bg-card shadow-xl rounded-2xl overflow-hidden">
					<CardHeader className="border-b border-border bg-muted/30">
						<CardTitle className="flex items-center space-x-2 text-base font-bold text-foreground">
							<Home className="h-5 w-5 text-primaryBlue-600" />
							<span>Active Tenancy</span>
						</CardTitle>
						<CardDescription className="text-muted-foreground text-xs">
							Essential lease details at a glance
						</CardDescription>
					</CardHeader>
					<CardContent className="p-6">
						{tenantInfo ? (
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
								<div className="space-y-1">
									<p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-2">
										Property
									</p>
									<p className="text-sm font-bold text-foreground truncate">
										{tenantInfo?.property?.name || "No property name available"}
									</p>
									<p className="text-xs text-muted-foreground">
										{tenantInfo.unit}
									</p>
								</div>
								<div className="space-y-1">
									<p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-2">
										Lease Period
									</p>
									<p className="text-sm font-bold text-foreground">
										{new Date(tenantInfo.leaseStart).toLocaleDateString(
											"en-US",
											{
												month: "short",
												day: "numeric",
												year: "numeric",
											},
										)}
									</p>
									<p className="text-xs text-muted-foreground">
										to{" "}
										{new Date(tenantInfo.leaseEnd).toLocaleDateString("en-US", {
											month: "short",
											day: "numeric",
											year: "numeric",
										})}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">
										Monthly Rent
									</p>
									<p className="text-sm font-semibold text-gray-900 truncate max-w-[150px]">
										{formatCurrency(tenantInfo.monthlyRent)}
									</p>
									<p className="text-xs text-gray-500 truncate max-w-[150px]">
										Digital Signature: {tenantInfo.digitalSignature || "-"}
									</p>
								</div>
								<div className="space-y-2">
									<p className="text-sm font-medium text-gray-500">Status</p>
									<Badge className="bg-emerald-100 text-emerald-800 text-sm">
										{tenantInfo.status}
									</Badge>
									<p className="text-xs text-gray-500">Lease Active</p>
								</div>
							</div>
						) : (
							<div className="flex flex-col items-center justify-center p-12 text-center">
								<div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
									<FileText className="h-8 w-8 text-muted-foreground opacity-40" />
								</div>
								<p className="text-sm font-bold text-foreground">
									No active lease found
								</p>
								<p className="text-xs text-muted-foreground mt-1">
									Your rental details will appear here once confirmed.
								</p>
							</div>
						)}
					</CardContent>
				</Card>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">
					{/* Payment History */}
					<Card className="border-border bg-card shadow-lg rounded-2xl overflow-hidden transition-all duration-300">
						<CardHeader className="pb-4 border-b border-border bg-muted/10">
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center space-x-2 text-base font-bold text-foreground">
									<CreditCard className="h-5 w-5 text-primaryBlue-600" />
									<span>Recent Payments</span>
								</CardTitle>
								<Button
									variant="ghost"
									size="sm"
									asChild
									className="text-primaryBlue-600 hover:bg-primaryBlue-50 text-xs font-bold ring-0"
								>
									<Link href="/dashboard/tenant/payments">View Reports</Link>
								</Button>
							</div>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-2">
								{visiblePayments.length === 0 ? (
									<div className="flex flex-col items-center justify-center h-[150px]">
										<CreditCard className="h-8 w-8 text-gray-400" />
										<p className="mt-2 text-sm text-gray-500">
											No payment history available
										</p>
									</div>
								) : (
									visiblePayments.map((payment) => (
										<div
											key={payment.id}
											className="flex items-center justify-between p-4 rounded-2xl bg-muted/30 border border-border/50 hover:border-primaryBlue-200 transition-all hover:bg-muted/50 group"
										>
											<div className="flex items-center space-x-4">
												<div className="flex-shrink-0 w-10 h-10 rounded-xl bg-background flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
													{payment.status === "paid" ? (
														<CheckCircle className="h-5 w-5 text-primaryBlue-600" />
													) : (
														<Clock className="h-5 w-5 text-orange-500" />
													)}
												</div>
												<div>
													<p className="text-sm font-bold text-foreground">
														{new Date(payment.date).toLocaleDateString(
															"en-US",
															{
																year: "numeric",
																month: "long",
															},
														)}
													</p>
													<p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest opacity-60">
														{new Date(payment.date).toLocaleDateString(
															"en-US",
															{
																year: "numeric",
																month: "short",
																day: "numeric",
															},
														)}
													</p>
												</div>
											</div>
											<div className="text-right">
												<p className="text-sm font-black text-foreground">
													{formatCurrency(payment.amount)}
												</p>
												<Badge
													className={cn(
														"mt-1 text-[10px] font-bold uppercase ring-0",
														payment.status === "paid"
															? "bg-emerald-50 text-emerald-700 border-none"
															: "bg-orange-50 text-orange-700 border-none",
													)}
												>
													{payment.status === "paid"
														? "Verified"
														: "Processing"}
												</Badge>
											</div>
										</div>
									))
								)}
							</div>
						</CardContent>
					</Card>

					{/* Maintenance Requests */}
					<Card className="border-border bg-card shadow-lg rounded-2xl overflow-hidden transition-all duration-300">
						<CardHeader className="pb-4 border-b border-border bg-muted/10">
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center space-x-2 text-base font-bold text-foreground">
									<Wrench className="h-5 w-5 text-orange-600" />
									<span>Maintenance</span>
								</CardTitle>
								<Button
									variant="ghost"
									size="sm"
									asChild
									className="text-orange-600 hover:bg-orange-50 text-xs font-bold ring-0"
								>
									<Link href="/dashboard/tenant/maintenance">View Tickets</Link>
								</Button>
							</div>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-2">
								{visibleMaintenanceRequests.length === 0 ? (
									<div className="flex flex-col items-center justify-center h-[150px]">
										<Wrench className="h-8 w-8 text-gray-400" />
										<p className="mt-2 text-sm text-gray-500">
											No maintenance requests available
										</p>
									</div>
								) : (
									visibleMaintenanceRequests.map((request) => (
										<div
											key={request.id}
											className="flex items-start space-x-4 p-4 rounded-2xl bg-muted/30 border border-border/50 transition-all hover:bg-muted/50"
										>
											<div className="flex-shrink-0 mt-1 w-10 h-10 rounded-xl bg-background flex items-center justify-center shadow-sm">
												{request.status === "completed" ? (
													<CheckCircle className="h-5 w-5 text-primaryBlue-600" />
												) : (
													<Clock className="h-5 w-5 text-orange-500" />
												)}
											</div>
											<div className="flex-1 min-w-0">
												<p className="text-sm font-bold text-foreground truncate">
													{request.title}
												</p>
												<p className="text-xs text-muted-foreground truncate mb-2">
													{request.description}
												</p>
												<div className="flex items-center justify-between pt-1">
													<p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest leading-none">
														{new Date(request.createdAt).toLocaleDateString(
															"en-US",
															{
																month: "short",
																day: "numeric",
																year: "numeric",
															},
														)}
													</p>
													<div className="flex items-center space-x-2">
														<Badge
															variant="outline"
															className={cn(
																"text-[9px] font-bold uppercase py-0 px-2 h-5 flex items-center justify-center ring-0",
																request.priority === "High"
																	? "bg-red-50 text-red-700 border-red-100"
																	: "bg-muted text-muted-foreground border-transparent",
															)}
														>
															{request.priority}
														</Badge>
													</div>
												</div>
											</div>
										</div>
									))
								)}
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
					{/* Property Amenities */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Home className="h-5 w-5 text-blue-600" />
								<span>Property Amenities</span>
							</CardTitle>
							<CardDescription>
								Available amenities in your building
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="grid grid-cols-2 gap-2">
								{amenities.length === 0 ? (
									<div className="flex flex-col items-center justify-center h-[150px] col-span-2">
										<Home className="h-8 w-8 text-gray-400" />
										<p className="mt-2 text-sm text-gray-500">
											No amenities listed.
										</p>
									</div>
								) : (
									amenities.map((amenity: string, idx: number) => (
										<div
											key={idx}
											className="flex items-center space-x-2 p-2 rounded-lg bg-blue-50 border border-blue-100"
										>
											<span className="flex-shrink-0">
												{getEmoji(amenity.trim())}
											</span>
											<span className="text-sm font-medium text-gray-700 truncate max-w-[120px]">
												{amenity.trim()}
											</span>
										</div>
									))
								)}
							</div>
						</CardContent>
					</Card>

					{/* Landlord Contact */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Phone className="h-5 w-5 text-emerald-600" />
								<span>Landlord Contact</span>
							</CardTitle>
							<CardDescription>
								Get in touch with your property manager
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							{properties.length > 0 && properties[0].owner ? (
								<div className="space-y-4">
									<div className="flex items-center space-x-3 p-2 rounded-lg bg-purple-50 border border-purple-100">
										<Avatar className="h-10 w-10 ring-2 ring-purple-200">
											{properties[0].owner.avatar ? (
												<AvatarImage src={properties[0].owner.avatar} />
											) : (
												<AvatarFallback className="bg-purple-100 text-purple-600">
													{(properties[0].owner.firstname?.[0] || "") +
														(properties[0].owner.lastname?.[0] || "")}
												</AvatarFallback>
											)}
										</Avatar>
										<div>
											<p className="text-sm font-semibold text-gray-900">
												{(properties[0].owner.firstname || "") +
													" " +
													(properties[0].owner.lastname || "") ||
													"Unknown Owner"}
											</p>
											<p className="text-xs text-gray-500">
												{properties[0].owner.company || "No company info"}
											</p>
										</div>
									</div>
									<div className="space-y-2">
										<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
											<div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
												<Phone className="h-4 w-4 text-emerald-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
													{properties[0].owner?.phone || "No phone available"}
												</p>
												<p className="text-xs text-gray-500">Phone</p>
											</div>
										</div>
										<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
											<div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
												<Mail className="h-4 w-4 text-blue-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
													{properties[0].owner?.email || "No email available"}
												</p>
												<p className="text-xs text-gray-500">Email</p>
											</div>
										</div>
									</div>
									<Button
										variant="outline"
										className="w-full border-emerald-300 hover:bg-emerald-50 text-sm"
									>
										Contact Owner
									</Button>
								</div>
							) : (
								<div className="flex flex-col items-center justify-center h-[150px]">
									<Phone className="h-8 w-8 text-gray-400" />
									<p className="mt-2 text-sm text-gray-500">
										No owner information available
									</p>
								</div>
							)}
						</CardContent>
					</Card>
				</div>

				{/* Quick Actions */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base">Quick Actions</CardTitle>
						<CardDescription>Manage your tenancy efficiently</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<div className="grid grid-cols-2 md:grid-cols-4 gap-2">
							{[
								{
									href: "/dashboard/tenant/payments/new",
									icon: DollarSign,
									label: "Make Payment",
									color: "text-emerald-600",
									bg: "bg-emerald-50",
									border: "border-emerald-200",
								},
								{
									href: "/dashboard/tenant/maintenance/new",
									icon: Wrench,
									label: "Request Maintenance",
									color: "text-orange-600",
									bg: "bg-orange-50",
									border: "border-orange-200",
								},
								{
									href: "/dashboard/tenant/lease",
									icon: FileText,
									label: "View Lease",
									color: "text-blue-600",
									bg: "bg-blue-50",
									border: "border-blue-200",
								},
								{
									href: "/dashboard/tenant/notifications",
									icon: Calendar,
									label: "Notifications",
									color: "text-purple-600",
									bg: "bg-purple-50",
									border: "border-purple-200",
								},
							].map((action, index) => (
								<Button
									key={index}
									variant="outline"
									asChild
									className={`h-24 flex-col space-y-2 ${action.border} hover:bg-gray-50 text-sm`}
								>
									<Link href={action.href}>
										<div className={`p-2 rounded-lg ${action.bg}`}>
											<action.icon className={`h-5 w-5 ${action.color}`} />
										</div>
										<span className="text-sm font-medium text-gray-700">
											{action.label}
										</span>
									</Link>
								</Button>
							))}
						</div>
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
