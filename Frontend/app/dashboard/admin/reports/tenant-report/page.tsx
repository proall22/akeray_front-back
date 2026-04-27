"use client";

import { useState, useEffect } from "react";
import {
	Users,
	Download,
	Calendar,
	TrendingUp,
	User,
	ArrowLeft,
	MapPin,
	Phone,
	Building,
	Mail,
	DollarSign,
	ArrowUpRight,
	ArrowDownRight,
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import DashboardLayout from "@/components/dashboard-layout";
import { useParams } from "next/navigation";
import Link from "next/link";
import api from "../../../../../lib/api";

interface Payment {
	id: string;
	tenant: { id: number; name?: string } | string;
	tenantId: number;
	amount: number;
	endDate: string;
	lease?: Lease;
	paidDate: string | null;
	status: "paid" | "pending" | "overdue" | "partial" | string;
	paymentMethod: string | null;
	avatar?: string;
}

interface Lease {
	id: number;
	tenant: {
		id: string;
		avatar?: string;
		firstname?: string;
		lastname?: string;
	};
	property: { id: number; name: string };
	unit: { id: number; name: string };
	propertyId: number;
	unitId: number;
	startDate: string;
	endDate: string;
	rentAmount: number;
	monthlyRent?: number;
}

interface Stats {
	propertiesCount: number;
	myproPertiesCount: number;
	totalRevenue: number;
	occupancyRate: number;
	activeTenants: number;
}

type ActivityStatus = "success" | "warning" | "info" | "pending";

interface Activity {
	id: number;
	type: string;
	message: string;
	time: string;
	status: ActivityStatus;
	amount?: string;
	cost?: string;
	action?: string;
	tenant?: string;
}

interface Property {
	id: string;
	name: string;
	units: Unit[];
	totalUnits: number;
	myproPertiesCount: number;
}

interface PropertyPerformance {
	property: string;
	revenue: number;
	totalUnits: number;
	occupancy: number;
	units?: Unit[];
	pricePerUnit: number;
	trend: "up" | "down" | "stable";
}

interface DashboardStats {
	totalProperties: number;
	totalRevenue: number;
	occupancyRate: number;
	activeTenants: number;
}

interface Tenant {
	id: string;
	name: string;
	firstname: string;
	lastname: string;
	avatar: string;
	property: string;
	unit: string;
	phone?: string;
	email?: string;
	paymentHistory: string;
	daysAsTenant: number;
	monthlyRent: number;
	status: string;
	count: number;
	lease?: { startDate: string; endDate: string };
}

interface Unit {
	id: string;
	monthlyRent: number;
	status: "occupied" | "vacant";
}

export default function TenantReport() {
	const [dateRange, setDateRange] = useState<any>(null);
	const [payments, setPayments] = useState<Payment[]>([]);
	const [tenants, setTenants] = useState<Tenant[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [paidTenantCount, setPaidTenantCount] = useState(0);
	const [properties, setProperties] = useState<Property[]>([]);
	const [tenantCount, setTenantCount] = useState(0);
	const [paidTenantIds, setPaidTenantIds] = useState<Set<number>>(new Set());
	const [stats, setStats] = useState<Stats>({
		propertiesCount: 0,
		myproPertiesCount: 0,
		totalRevenue: 0,
		occupancyRate: 0,
		activeTenants: 0,
	});

	const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
	const [propertyFilter, setPropertyFilter] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");
	const [propertyPerformance, setPropertyPerformance] = useState<
		PropertyPerformance[]
	>([]);
	const params = useParams();
	const ownerId = params.ownerId;
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		async function fetchData() {
			setLoading(true);
			setError(null);

			try {
				const [
					statsResp,
					propertiesResp,
					activitiesResp,
					performanceResp,
					tenantCountResp,
					paymentsResp,
				] = await Promise.all([
					api.get<DashboardStats>("/admin/properties"),
					api.get<Property[]>("/admin/properties"),
					api.get<Activity[]>("/admin/activities"),
					api.get<PropertyPerformance[]>("/admin/property-performance"),
					api.get<Tenant>("/admin/tenant"),
					api.get<Payment[]>("/admin/payments"),
				]);

				console.log("Stats:", statsResp.data);
				console.log("Properties:", propertiesResp.data);
				console.log("Tenant Count:", tenantCountResp.data);
				console.log("Payments:", paymentsResp.data);

				setStats({
					propertiesCount: statsResp.data.totalProperties || 0,
					myproPertiesCount: statsResp.data.totalProperties || 0,
					totalRevenue: statsResp.data.totalRevenue || 0,
					occupancyRate: statsResp.data.occupancyRate || 0,
					activeTenants: statsResp.data.activeTenants || 0,
				});

				setProperties(propertiesResp.data);
				setRecentActivities(activitiesResp.data);
				setPropertyPerformance(performanceResp.data);
				setTenantCount(tenantCountResp.data.count || 0);

				const paymentsData: Payment[] = paymentsResp.data || [];
				setPayments(paymentsData);

				const paidTenantIds = new Set(
					paymentsData
						.filter((p) => p.status?.toLowerCase() === "paid")
						.map(
							(p) =>
								p.tenantId ??
								(typeof p.tenant === "object" ? p.tenant.id : undefined) ??
								p.lease?.tenant?.id
						)
						.filter((id): id is number => !!id)
				);

				console.log("Unique paid tenant IDs:", Array.from(paidTenantIds));
				setPaidTenantCount(paidTenantIds.size);
			} catch (err: any) {
				console.error("Failed to fetch dashboard data:", err);
				setError(err.response?.data?.message || err.message || "Unknown error");
			} finally {
				setLoading(false);
			}
		}

		fetchData();
	}, []);

	const prepareTenantData = (tenant: any): Tenant => ({
		id: tenant.id,
		email: tenant.email,
		firstname: tenant.firstname,
		lastname: tenant.lastname,
		phone: tenant.phone,
		status: tenant.status,
		property: tenant.propertyId ? `Property #${tenant.propertyId}` : "-",
		unit: tenant.unit || "-",
		count: tenant.count,
		lease: { startDate: tenant.leaseStart, endDate: tenant.leaseEnd },
		monthlyRent: tenant.monthlyRent || 0,
		paymentHistory: "Good", // example static value
		avatar: "", // empty or generate initials
		daysAsTenant: tenant.leaseStart
			? Math.floor(
					(Date.now() - new Date(tenant.leaseStart).getTime()) /
						(1000 * 60 * 60 * 24)
			  )
			: 0,
		name: `${tenant.firstname} ${tenant.lastname}`,
	});

	const totalMonthlyRent = propertyPerformance.reduce((sum, p) => {
		const propertyRent =
			p.units?.reduce((unitSum, unit) => unitSum + unit.monthlyRent, 0) || 0;
		return sum + propertyRent;
	}, 0);

	const totalUnits = propertyPerformance.reduce(
		(sum, p) => sum + p.totalUnits,
		0
	);

	const totalPricePerUnit = propertyPerformance.reduce(
		(sum, p) => sum + p.totalUnits * p.pricePerUnit,
		0
	);

	const totalRevenue = totalMonthlyRent - totalPricePerUnit;
	const revenuePercentage = (totalRevenue / 100000).toFixed(2);

	const averageOccupancy = propertyPerformance.length
		? Math.round(
				propertyPerformance.reduce((sum, p) => sum + p.occupancy, 0) /
					propertyPerformance.length
		  )
		: 0;

	const safeOccupancy =
		averageOccupancy > 100
			? (averageOccupancy / 100000000).toFixed(3)
			: averageOccupancy.toFixed(1);

	const calculateLeaseDurationInMonths = (
		startDate: string,
		endDate: string
	): number => {
		const start = new Date(startDate);
		const end = new Date(endDate);

		const yearsDiff = end.getFullYear() - start.getFullYear();
		const monthsDiff = end.getMonth() - start.getMonth();

		return yearsDiff * 12 + monthsDiff;
	};

	const calculatePaymentHistory = (
		startDate: string,
		endDate: string
	): string => {
		const start = new Date(startDate);
		const end = new Date(endDate);

		const yearsDiff = end.getFullYear() - start.getFullYear();
		const monthsDiff = end.getMonth() - start.getMonth();
		const totalMonths = yearsDiff * 12 + monthsDiff;

		if (totalMonths > 12) return "Excellent";
		if (totalMonths >= 6) return "Good";
		if (totalMonths > 0) return "Fair";
		return "Unknown";
	};

	const calculateDaysAsTenant = (startDate: string) => {
		const start = new Date(startDate);
		const now = new Date();
		const diffTime = Math.abs(now.getTime() - start.getTime());
		return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
	};

	const statsCards = [
		{
			title: "Total Tenants",
			value: tenantCount,
			change: `+${tenantCount} this month`,
			changeType: "positive",
			icon: Users,
			color: "text-blue-600",
			bgColor: "bg-blue-50",
			borderColor: "border-blue-200",
			href: `/dashboard/owner/tenants`,
		},
		{
			title: "Active Tenants",
			value: paidTenantCount,
			change: `+${paidTenantCount} this month`,
			changeType: "positive",
			icon: User,
			color: "text-emerald-600",
			bgColor: "bg-emerald-50",
			borderColor: "border-emerald-200",
			href: `/dashboard/owner/payments`,
		},
		{
			title: "Avg Stay",
			value: `${averageOccupancy} mo`,
			change: `${safeOccupancy}% this month`,
			icon: Calendar,
			color: "text-purple-600",
			bgColor: "bg-purple-50",
			borderColor: "border-purple-200",
			href: `/dashboard/owner/reports`,
		},
		{
			title: "Monthly Revenue",
			value: `${totalRevenue.toLocaleString(undefined, {
				minimumFractionDigits: 1,
				maximumFractionDigits: 1,
			})} ETB`,
			change: `${revenuePercentage}% this month`,
			icon: DollarSign,
			color: "text-orange-600",
			bgColor: "bg-orange-50",
			borderColor: "border-orange-200",
			href: `/dashboard/owner/reports`,
		},
	];

	const getStatusColor = (status: string) => {
		switch (status) {
			case "active":
				return "bg-emerald-100 text-emerald-800";
			case "expiring":
				return "bg-yellow-100 text-yellow-800";
			case "expired":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getPaymentHistoryColor = (history: string) => {
		switch (history) {
			case "Excellent":
				return "bg-emerald-100 text-emerald-800";
			case "Good":
				return "bg-blue-100 text-blue-800";
			case "Fair":
				return "bg-yellow-100 text-yellow-800";
			case "Poor":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const filteredTenants = tenants.filter(() => true);

	return (
		<DashboardLayout>
			<div className="space-y-6 p-4 sm:p-6 bg-gray-50 min-h-screen">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
					<div>
						<h1 className="text-xl font-semibold text-gray-900">
							Tenant Report
						</h1>
						<p className="text-sm text-gray-600">
							Comprehensive analysis of your tenant portfolio
						</p>
					</div>
					<div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
						<Button
							variant="outline"
							className="w-full sm:w-auto border-gray-300 hover:bg-gray-50 text-gray-700"
						>
							<Download className="h-4 w-4 mr-2" /> Export PDF
						</Button>
						<Button
							variant="outline"
							className="w-full sm:w-auto border-gray-300 hover:bg-gray-50 text-gray-700 mt-2 sm:mt-0"
						>
							<Download className="h-4 w-4 mr-2" /> Export Excel
						</Button>
					</div>
				</div>

				{/* Navigation */}
				<div className="flex items-center space-x-4">
					<Button
						variant="outline"
						asChild
						className="border-gray-300 hover:bg-gray-50 text-gray-700"
					>
						<Link href="/dashboard/admin/reports">
							<ArrowLeft className="h-4 w-4 mr-2" /> Back to Reports
						</Link>
					</Button>
				</div>

				{/* Filters */}
				<div className="flex flex-col sm:flex-row gap-4">
					<Select
						value={propertyFilter}
						onValueChange={setPropertyFilter}
						className="w-full sm:w-48"
					>
						<SelectTrigger className="border-gray-300 text-sm text-gray-700">
							<SelectValue placeholder="Select Property" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All Properties</SelectItem>
							{properties.map((property) => (
								<SelectItem key={property.id} value={property.name}>
									{property.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select
						value={filterStatus}
						onValueChange={setFilterStatus}
						className="w-full sm:w-48"
					>
						<SelectTrigger className="border-gray-300 text-sm text-gray-700">
							<SelectValue placeholder="Tenant Status" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All Status</SelectItem>
							<SelectItem value="active">Active</SelectItem>
							<SelectItem value="expiring">Expiring Soon</SelectItem>
							<SelectItem value="expired">Expired</SelectItem>
						</SelectContent>
					</Select>
					<DatePickerWithRange
						date={dateRange}
						setDate={setDateRange}
						placeholder="Select date range"
						className="w-full sm:w-64"
					/>
				</div>

				{/* Summary Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
					{statsCards.map((card, index) => (
						<Card
							key={index}
							className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-32"
						>
							<CardContent className="p-4 flex flex-col justify-between h-full">
								<div>
									<p className="text-xs font-medium text-gray-600">
										{card.title}
									</p>
									<p
										className="text-sm font-semibold text-gray-900"
										style={{ wordWrap: "break-word" }}
									>
										{card.value}
									</p>
								</div>
								<div className="flex items-center justify-between">
									<p className="text-xs text-gray-500">{card.change}</p>
									<div className="p-2 bg-gray-50 rounded-full">
										<card.icon className={`h-5 w-5 ${card.color}`} />
									</div>
								</div>
							</CardContent>
						</Card>
					))}
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
					{/* Occupancy by Property */}
					<Card className="border border-gray-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-900">
								<TrendingUp className="h-4 w-4 text-emerald-600" />
								Occupancy by Property
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								Current occupancy rates across properties
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							<div className="space-y-4">
								{propertyPerformance.length > 0 ? (
									propertyPerformance.map((property, index) => {
										const matchedProperty = properties.find(
											(p) => p.name === property.property
										);
										if (!matchedProperty) {
											console.warn(
												`No matched property for ${property.property}`
											);
											return null;
										}
										const totalUnits = matchedProperty.totalUnits ?? 0;
										const units = property.units ?? [];
										const occupiedUnits = units.filter(
											(u) => u.monthlyRent > 0
										).length;
										const occupancyPercent =
											property.occupancy ??
											(totalUnits
												? Math.round((occupiedUnits / totalUnits) * 100)
												: 0);

										return (
											<div key={index} className="space-y-2">
												<div className="flex items-center justify-between">
													<div className="flex items-center space-x-2">
														<MapPin className="h-3 w-3 text-gray-400" />
														<span
															className="text-sm font-medium text-gray-700"
															style={{ wordWrap: "break-word" }}
														>
															{property.property} ({occupiedUnits}/{totalUnits}{" "}
															units)
														</span>
														{property.trend === "up" && (
															<ArrowUpRight className="h-3 w-3 text-emerald-500" />
														)}
														{property.trend === "down" && (
															<ArrowDownRight className="h-3 w-3 text-red-500" />
														)}
													</div>
													<div className="flex items-center space-x-2">
														<span
															className="text-sm text-gray-600"
															style={{ wordWrap: "break-word" }}
														>
															{(property.revenue ?? 0).toLocaleString()} ETB
														</span>
														<Badge
															className={
																occupancyPercent >= 80
																	? "bg-emerald-100 text-emerald-800"
																	: occupancyPercent >= 70
																	? "bg-yellow-100 text-yellow-800"
																	: "bg-red-100 text-red-800"
															}
														>
															{occupancyPercent}%
														</Badge>
													</div>
												</div>
												<Progress
													value={occupancyPercent}
													className="h-1.5 bg-gray-200"
												/>
											</div>
										);
									})
								) : (
									<p className="text-sm text-gray-500">
										No property performance data available.
									</p>
								)}
							</div>
						</CardContent>
					</Card>

					{/* Tenant Performance */}
					<Card className="border border-gray-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-900">
								<Users className="h-4 w-4 text-blue-600" />
								Tenant Performance
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								Payment history and tenant ratings
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							<div className="space-y-3">
								{filteredTenants.slice(0, 4).map((tenant) => (
									<div
										key={tenant.id}
										className="flex items-center space-x-3 p-3 rounded-md hover:bg-gray-50 transition-colors duration-200 border border-gray-100"
									>
										<Avatar className="h-9 w-9">
											<AvatarFallback>
												{tenant.name
													.split(" ")
													.map((n) => n[0])
													.join("")}
											</AvatarFallback>
										</Avatar>
										<div className="flex-1">
											<p className="text-sm font-medium text-gray-900">
												{tenant.name}
											</p>
											<p
												className="text-xs text-gray-500"
												style={{ wordWrap: "break-word" }}
											>
												{tenant.property} → Unit ID: {tenant.unit}
											</p>
											<div className="flex items-center space-x-2 mt-1">
												<Badge
													className={getPaymentHistoryColor(
														tenant.paymentHistory
													)}
												>
													{tenant.paymentHistory}
												</Badge>
												<span className="text-xs text-gray-500">
													{tenant.lease?.startDate && tenant.lease?.endDate
														? `${calculateLeaseDurationInMonths(
																tenant.lease.startDate,
																tenant.lease.endDate
														  )} months`
														: "N/A"}
												</span>
											</div>
										</div>
										<div className="text-right">
											<p
												className="text-sm font-medium text-emerald-600"
												style={{ wordWrap: "break-word" }}
											>
												{tenant.monthlyRent.toLocaleString()} ETB
											</p>
											<p className="text-xs text-gray-500">monthly</p>
										</div>
									</div>
								))}
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Detailed Tenant Table */}
				<Card className="border border-gray-200">
					<CardHeader>
						<CardTitle className="text-sm text-gray-900">
							Detailed Tenant Information
						</CardTitle>
						<CardDescription className="text-xs text-gray-500">
							Complete tenant records and contact information
						</CardDescription>
					</CardHeader>
					<CardContent>
						{filteredTenants.length === 0 ? (
							<p className="text-sm text-gray-500 py-4">
								No tenant records found.
							</p>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="text-xs">Tenant</TableHead>
										<TableHead className="text-xs">Property & Unit</TableHead>
										<TableHead className="text-xs">Contact</TableHead>
										<TableHead className="text-xs">Lease Period</TableHead>
										<TableHead className="text-xs">Monthly Rent</TableHead>
										<TableHead className="text-xs">Payment History</TableHead>
										<TableHead className="text-xs">Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredTenants.map((tenant) => (
										<TableRow
											key={tenant.id}
											className="hover:bg-gray-50 transition-colors duration-200"
										>
											<TableCell>
												<div className="flex items-center space-x-2">
													<Avatar className="h-8 w-8">
														<AvatarFallback>
															{tenant.name
																.split(" ")
																.map((n) => n[0])
																.join("")}
														</AvatarFallback>
													</Avatar>
													<div>
														<p className="text-sm font-medium text-gray-900">
															{tenant.name}
														</p>
														<p className="text-xs text-gray-500">
															{tenant.daysAsTenant
																? Math.round(tenant.daysAsTenant / 30)
																: 0}{" "}
															months as tenant
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-1">
													<MapPin className="h-3 w-3 text-gray-400" />
													<div>
														<p className="text-sm font-medium">
															{tenant.property}
														</p>
														<p className="text-xs text-gray-500">
															Unit ID: {tenant.unit}
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="space-y-1">
													<div className="flex items-center space-x-1">
														<Phone className="h-3 w-3 text-gray-400" />
														<span className="text-xs">{tenant.phone}</span>
													</div>
													<div className="flex items-center space-x-1">
														<Mail className="h-3 w-3 text-gray-400" />
														<span className="text-xs">{tenant.email}</span>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="text-sm">
													<p className="font-medium">
														{tenant.lease?.startDate || "-"}
													</p>
													<p className="text-gray-500">
														to {tenant.lease?.endDate || "-"}
													</p>
												</div>
											</TableCell>
											<TableCell>
												<span
													className="text-sm font-medium text-emerald-600"
													style={{ wordWrap: "break-word" }}
												>
													{tenant.monthlyRent?.toLocaleString() || 0} ETB
												</span>
											</TableCell>
											<TableCell>
												<Badge
													className={getPaymentHistoryColor(
														tenant.paymentHistory
													)}
												>
													{tenant.paymentHistory || "N/A"}
												</Badge>
											</TableCell>
											<TableCell>
												<Badge className={getStatusColor(tenant.status)}>
													{tenant.status}
												</Badge>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
