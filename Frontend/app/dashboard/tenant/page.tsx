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
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@radix-ui/react-tooltip";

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

interface AmenityType {
	id: string;
	name: string;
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

function formatCurrency(value: number): { short: string; full: string } {
	const full = value.toLocaleString("en-US");
	if (value === 0) return { short: "0 ETB", full: "0 ETB" };
	if (value >= 1e9)
		return { short: `${(value / 1e9).toFixed(1)}B ETB`, full: `${full} ETB` };
	if (value >= 1e6)
		return { short: `${(value / 1e6).toFixed(1)}M ETB`, full: `${full} ETB` };
	if (value >= 1e3)
		return { short: `${(value / 1e3).toFixed(0)}K ETB`, full: `${full} ETB` };
	return { short: `${full} ETB`, full: `${full} ETB` };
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
	const [propertyAmenities, setPropertyAmenities] = useState<AmenityType[]>([]);
	const [landlordInfo, setLandlordInfo] = useState<LandlordInfoType | null>(
		null
	);
	const params = useParams();
	const tenantId = params?.tenantId;
	const MAX_VISIBLE_ITEMS = 3;

	const visiblePayments = paymentHistory.slice(0, MAX_VISIBLE_ITEMS);
	const visibleMaintenanceRequests = maintenanceRequests.slice(
		0,
		MAX_VISIBLE_ITEMS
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
									new Date(a.startDate).getTime()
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

				const [paymentsRes, maintenanceRes,] =
					await Promise.all([
						api.get<PaymentType[]>("/tenant/payments"),
						api.get<MaintenanceRequestType[]>("/tenant/maintenance"),
						
					]);

				setPaymentHistory(paymentsRes.data);
				setMaintenanceRequests(maintenanceRes.data);
				

				setError(null);
			} catch (err: any) {
				setError(err.response?.data?.message || err.message || "Unknown error");
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, [tenantId]);
	useEffect(() => {
		const fetchProperties = async () => {
			setLoading(true);
			setError(null);

			try {
				const response = await api.get<Property[]>("/tenant/my-properties");
				const data = Array.isArray(response.data) ? response.data : [];
				setProperties(data);
			} catch (e: unknown) {
				const message =
					typeof e === "object" &&
					e !== null &&
					"response" in e &&
					typeof (e as any).response === "object"
						? (e as any).response?.data?.message ?? "Failed to load properties"
						: "Failed to load properties";
				setError(message);
			} finally {
				setLoading(false);
			}
		};

		fetchProperties();
	}, []);
	const amenities = tenantInfo?.property?.amenities
		? Array.isArray(tenantInfo.property.amenities)
			? tenantInfo.property.amenities
			: tenantInfo.property.amenities.split(",")
		: [];

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<div className="w-8 h-8 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
						<div className="w-full h-full bg-white rounded-full m-1"></div>
					</div>
					<p className="text-lg text-gray-600 font-medium animate-pulse">
						Loading tenant dashboard...
					</p>
				</div>
			</DashboardLayout>
		);
	} else if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col justify-center items-center h-[50vh] space-y-4">
					<FileText className="h-12 w-12 text-gray-400" />
					<h3 className="text-lg font-medium text-gray-900">Error</h3>
					<p className="text-gray-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Tenant Dashboard
							</h1>
							<p className="text-lg text-gray-600">
								Welcome back, here's your rental information.
							</p>
							<p className="text-sm text-gray-500">
								Manage your lease, payments, and maintenance requests.
							</p>
						</div>
						<div className="flex flex-col sm:flex-row gap-3">
							<Button
								asChild
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
							>
								<Link href="/dashboard/tenant/payments">
									<Plus className="h-4 w-4 mr-2" />
									Make Payment
								</Link>
							</Button>
							<Button
								variant="outline"
								asChild
								className="!border-emerald-300 hover:bg-emerald-50 bg-transparent"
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
				<div
					className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-3 text-xl">
								<Home className="h-6 w-6 text-emerald-600" />
								<span>Your Rental Information</span>
							</CardTitle>
						</CardHeader>
						<CardContent>
							{tenantInfo ? (
								<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
									<div className="space-y-2">
										<p className="text-sm font-medium text-gray-500">
											Property
										</p>
										<p className="text-lg font-semibold text-gray-900">
  {tenantInfo?.property?.name || "No property name available"}
</p>

										<p className="text-sm text-gray-600">{tenantInfo.unit}</p>
									</div>
								<div className="space-y-2">
  <p className="text-sm font-medium text-gray-500">Lease Period</p>

  <p className="text-sm font-semibold text-gray-900">
    {new Date(tenantInfo.leaseStart).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })}
  </p>

  <p className="text-sm text-gray-600">
    to{" "}
    {new Date(tenantInfo.leaseEnd).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    })}
  </p>
</div>

									<div className="space-y-2">
										<p className="text-sm font-medium text-gray-500">
											Monthly Rent
										</p>
										<p className="text-lg font-bold text-emerald-600">
											{tenantInfo.monthlyRent} ETB
										</p>
										<p className="text-sm text-gray-600">
											Digital Signature: {tenantInfo.digitalSignature || "-"}
										</p>
									</div>
									<div className="space-y-2">
										<p className="text-sm font-medium text-gray-500">Status</p>
										<Badge className="bg-emerald-100 text-emerald-800 font-semibold">
											{tenantInfo.status}
										</Badge>
										<p className="text-sm text-gray-600">Lease Active</p>
									</div>
								</div>
							) : (
								<div className="flex flex-col items-center justify-center h-[200px] space-y-4">
									<FileText className="h-12 w-12 text-gray-400" />
									<p className="text-gray-500 text-center">
										No rental information available
									</p>
								</div>
							)}
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Payment History */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader className="pb-4">
								<div className="flex items-center justify-between">
									<div>
										<CardTitle className="flex items-center space-x-3 text-xl">
											<CreditCard className="h-6 w-6 text-purple-600" />
											<span>Payment History</span>
										</CardTitle>
										<CardDescription className="mt-2">
											Your recent rent payments
										</CardDescription>
									</div>
									<Button
										variant="outline"
										size="sm"
										asChild
										className="hover:bg-purple-50 bg-transparent"
									>
										<Link href="/dashboard/tenant/payments">View All</Link>
									</Button>
								</div>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{visiblePayments.length === 0 ? (
										<div className="flex flex-col items-center justify-center h-[200px] space-y-4">
											<CreditCard className="h-12 w-12 text-gray-400" />
											<p className="text-gray-500 text-center">
												No payment history available
											</p>
										</div>
									) : (
										visiblePayments.map((payment) => (
											<div
												key={payment.id}
												className="flex items-center justify-between p-4 rounded-2xl hover:bg-gradient-to-r hover:from-purple-50 hover:to-blue-50 transition-all duration-300 border border-gray-100"
											>
												<div className="flex items-center space-x-4">
													<div className="flex-shrink-0">
														{payment.status === "paid" ? (
															<CheckCircle className="h-6 w-6 text-emerald-500" />
														) : (
															<Clock className="h-6 w-6 text-orange-500" />
														)}
													</div>
												<div>
  <p className="text-sm font-semibold text-gray-900">
    {new Date(payment.date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
    })}
  </p>
  <p className="text-xs text-gray-500">
    {new Date(payment.date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })}
  </p>
</div>
												</div>
												<div className="text-right">
													<TooltipProvider>
														<Tooltip>
															<TooltipTrigger asChild>
																<p className="text-sm font-bold text-gray-900 truncate max-w-[150px]">
																	{formatCurrency(payment.amount).short}
																</p>
															</TooltipTrigger>
															<TooltipContent>
																<p>{formatCurrency(payment.amount).full}</p>
															</TooltipContent>
														</Tooltip>
													</TooltipProvider>
													<Badge
														className={
															payment.status === "paid"
																? "bg-emerald-100 text-emerald-800"
																: "bg-orange-100 text-orange-800"
														}
													>
														{payment.status === "paid" ? "Paid" : "Due"}
													</Badge>
												</div>
											</div>
										))
									)}
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Maintenance Requests */}
					<div
						className="animate-in fade-in slide-in-from-right-4 duration-700 delay-800"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader className="pb-4">
								<div className="flex items-center justify-between">
									<div>
										<CardTitle className="flex items-center space-x-3 text-xl">
											<Wrench className="h-6 w-6 text-orange-600" />
											<span>Maintenance Requests</span>
										</CardTitle>
										<CardDescription className="mt-2">
											Your recent maintenance requests
										</CardDescription>
									</div>
									<Button
										variant="outline"
										size="sm"
										asChild
										className="hover:bg-orange-50 bg-transparent"
									>
										<Link href="/dashboard/tenant/maintenance">View All</Link>
									</Button>
								</div>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{visibleMaintenanceRequests.length === 0 ? (
										<div className="flex flex-col items-center justify-center h-[200px] space-y-4">
											<Wrench className="h-12 w-12 text-gray-400" />
											<p className="text-gray-500 text-center">
												No maintenance requests available
											</p>
										</div>
									) : (
										visibleMaintenanceRequests.map((request) => (
											<div
												key={request.id}
												className="flex items-start space-x-4 p-4 rounded-2xl hover:bg-gradient-to-r hover:from-orange-50 hover:to-blue-50 transition-all duration-300 border border-gray-100"
											>
												<div className="flex-shrink-0 mt-1">
													{request.status === "completed" ? (
														<CheckCircle className="h-6 w-6 text-emerald-500" />
													) : (
														<Clock className="h-6 w-6 text-orange-500" />
													)}
												</div>
												<div className="flex-1 min-w-0">
													<p className="text-sm font-semibold text-gray-900 mb-1">
														{request.title}
													</p>
													<p className="text-xs text-gray-600 mb-2">
														{request.description}
													</p>
													<div className="flex items-center justify-between">
														<p className="text-xs text-gray-500">
  {new Date(request.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })}
</p>

														<div className="flex items-center space-x-2">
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
										))
									)}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Amenities & Landlord Info */}
				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					{/* Property Amenities */}
					<div
						className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1000"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<Home className="h-6 w-6 text-blue-600" />
									<span>Property Amenities</span>
								</CardTitle>
								<CardDescription>
									Available amenities in your building
								</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-2 gap-3">
									{amenities.length === 0 ? (
										<div className="flex flex-col items-center justify-center h-[200px] space-y-4 col-span-2">
											<Home className="h-12 w-12 text-gray-400" />
											<p className="text-gray-500 text-center">
												No amenities listed.
											</p>
										</div>
									) : (
										amenities.map((amenity: string, idx: number) => (
											<div
												key={idx}
												className="flex items-center space-x-2 p-3 rounded-xl bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100"
											>
												<span className="flex-shrink-0">
													{getEmoji(amenity.trim())}
												</span>
												<span className="text-sm font-medium text-gray-700">
													{amenity.trim()}
												</span>
											</div>
										))
									)}
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Landlord Contact */}
					<div
						className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1200"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader>
								<CardTitle className="flex items-center space-x-3 text-xl">
									<Phone className="h-6 w-6 text-emerald-600" />
									<span>Landlord Contact</span>
								</CardTitle>
								<CardDescription>
									Get in touch with your property manager
								</CardDescription>
							</CardHeader>
<CardContent>
  {properties.length > 0 && properties[0].owner ? (
    <div className="space-y-4">
      {/* Owner Info */}
      <div className="flex items-center space-x-4 p-4 rounded-xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
        <Avatar className="h-16 w-16 ring-4 ring-purple-200">
          {properties[0].owner.avatar ? (
            <AvatarImage src={properties[0].owner.avatar} />
          ) : (
            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-bold text-lg">
              {properties[0].owner.firstname
                ?.split(" ")
                .map((n: string) => n[0])
                .join("") || "PO"}
            </AvatarFallback>
          )}
        </Avatar>
        <div className="flex-1">
          <p className="font-semibold text-lg text-gray-900">
            {`${properties[0].owner.firstname || ""} ${properties[0].owner.lastname || ""}`.trim() ||
              "Unknown Owner"}
          </p>
          <p className="text-sm text-gray-600">Property Owner</p>
          <p className="text-sm text-purple-600 font-medium">
            {properties[0].owner.company || "No company info"}
          </p>
        </div>
      </div>

      {/* Contact Info */}
      <div className="space-y-3">
        <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
            <Phone className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              {properties[0].owner?.phone || "No phone available"}
            </p>
            <p className="text-xs text-gray-500">Phone</p>
          </div>
        </div>

        <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <Mail className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              {properties[0].owner?.email || "No email available"}
            </p>
            <p className="text-xs text-gray-500">Email</p>
          </div>
        </div>
      </div>

     <Button
  variant="outline"
  className="w-full border-2 !border-emerald-500 text-gray-600 hover:!border-gray-400"
>
  Contact Owner
</Button>

    </div>
  ) : (
    <p>No owner information available</p>
  )}
</CardContent>

						</Card>
					</div>
				</div>

				{/* Quick Actions */}
				<div
					className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1400"
					style={{ animationFillMode: "forwards" }}
				>
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="text-xl">Quick Actions</CardTitle>
							<CardDescription>Manage your tenancy efficiently</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
										className={`h-28 flex-col space-y-3 ${action.border} hover:shadow-lg transition-all duration-500 group bg-transparent hover:scale-105`}
									>
										<Link href={action.href}>
											<div
												className={`p-3 rounded-2xl ${action.bg} group-hover:scale-125 transition-transform duration-500 shadow-md`}
											>
												<action.icon className={`h-6 w-6 ${action.color}`} />
											</div>
											<span className="text-sm font-semibold text-center leading-tight">
												{action.label}
											</span>
										</Link>
									</Button>
								))}
							</div>
						</CardContent>
					</Card>
				</div>
			</div>
		</DashboardLayout>
	);
}
