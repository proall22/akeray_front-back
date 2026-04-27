"use client";

import { useEffect, useState } from "react";
import {
	Building,
	Users,
	DollarSign,
	Wrench,
	AlertCircle,
	CheckCircle,
	Clock,
	MapPin,
	Plus,
	ArrowUpRight,
	ArrowDownRight,
	TrendingUp,
} from "lucide-react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";

interface DashboardStats {
	totalProperties: number;
	totalTenants: number;
	monthlyRevenue: number;
	pendingMaintenance: number;
	propertiesGrowth: number;
	tenantsGrowth: number;
	revenueGrowth: number;
	maintenanceGrowth: number;
}

interface RecentActivity {
	id: number | string;
	type: string;
	message: string;
	date?: string;
	status: ActivityStatus;
	amount?: number;
	cost?: number;
	action?: string;
	tenant?: string;
	tenantId?: number;
	tenantName?: string;
	property?: string;
	priority?: string;
}
type ActivityStatus = "paid" | "pending" | "overdue" | "partial" | string;

interface OccupancyData {
	property: string;
	propertyId: number;
	occupied: number;
	total: number;
	rate: number;
	trend: string;
	vacant: number;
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

interface Property {
	id: number;
	totalUnits: number;
	units?: Unit[];
	name: string;
	myPropertiesCount?: number;
}

interface Lease {
	tenantId?: number;
	tenant?: {
		id: number;
	};
}

interface Unit {
	id: string;
	monthlyRent: number;
	status: "occupied" | "vacant" | string;
}

interface Payment {
	tenant: { id: number };
	tenantId?: number;
	amount: number;
	lease: Lease;
	status: "paid" | "pending" | "overdue" | "partial" | string;
}

export default function AdminDashboard() {
	const [loading, setLoading] = useState(true);
	const [properties, setProperties] = useState<Property[]>([]);
	const [payments, setPayments] = useState<Payment[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [propertyPerformance, setPropertyPerformance] = useState<
		PropertyPerformance[]
	>([]);
	const [stats, setStats] = useState<DashboardStats>({
		totalProperties: 0,
		totalTenants: 0,
		monthlyRevenue: 0,
		pendingMaintenance: 0,
		propertiesGrowth: 0,
		tenantsGrowth: 0,
		revenueGrowth: 0,
		maintenanceGrowth: 0,
	});
	const [recentActivities, setRecentActivities] = useState<RecentActivity[]>(
		[]
	);
	const [occupancyData, setOccupancyData] = useState<OccupancyData[]>([]);

	const MAX_VISIBLE = 4;

	const totalMonthlyRent = propertyPerformance.reduce((sum, p) => {
		const propertyRent =
			p.units?.reduce((unitSum, unit) => unitSum + unit.monthlyRent, 0) ?? 0;
		return sum + propertyRent;
	}, 0);

	const totalPricePerUnit = propertyPerformance.reduce(
		(sum, p) => sum + p.totalUnits * p.pricePerUnit,
		0
	);

	useEffect(() => {
		const fetchDashboardData = async () => {
			setLoading(true);
			setError(null);
			try {
				const [
					ownersRes,
					tenantsRes,
					maintenanceRes,
					recentActivitiesRes,
					occupancyRes,
					paymentsResp,
					propertyPerfRes,
					propertiesRes,
				] = await Promise.all([
					api.get("/admin/owners"),
					api.get("/admin/tenant"),
					api.get("/admin/maintenance"),
					api.get("/admin/admin/activities"),
					api.get("/admin/dashboard/occupancy-overview"),
					api.get<Payment[]>("/admin/payments"),
					api.get<PropertyPerformance[]>("/admin/property-performance"),
					api.get<Property[]>("/admin/properties"),
				]);

				const owners = Array.isArray(ownersRes.data) ? ownersRes.data : [];
				const tenants = Array.isArray(tenantsRes.data) ? tenantsRes.data : [];

				const totalProperties = owners.length;
				const totalTenants = tenants.length;
				const pendingMaintenance = Array.isArray(maintenanceRes.data)
					? maintenanceRes.data.length
					: 0;

				setStats({
					totalProperties,
					totalTenants,
					monthlyRevenue: totalMonthlyRent,
					pendingMaintenance,
					propertiesGrowth: 12,
					tenantsGrowth: 8,
					revenueGrowth: 15,
					maintenanceGrowth: -5,
				});

				const acts = Array.isArray(recentActivitiesRes.data)
					? recentActivitiesRes.data
					: [];
				setRecentActivities(acts);

				const paymentsData = Array.isArray(paymentsResp.data)
					? paymentsResp.data
					: [];
				setPayments(paymentsData);

				const occupancy = Array.isArray(occupancyRes.data)
					? occupancyRes.data
					: [];
				setOccupancyData(occupancy);

				const perf = Array.isArray(propertyPerfRes.data)
					? propertyPerfRes.data
					: [];
				setPropertyPerformance(perf);

				const props = Array.isArray(propertiesRes.data)
					? propertiesRes.data
					: [];
				setProperties(props);
			} catch (err: any) {
				setError(
					err?.response?.data?.message || "Failed to load dashboard data"
				);
			} finally {
				setLoading(false);
			}
		};

		fetchDashboardData();
	}, []);

	const formatCurrency = (amount: number) => {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: "ETB",
			minimumFractionDigits: 0,
		}).format(amount);
	};

	function formatDate(dateStr?: string): string {
		if (!dateStr || typeof dateStr !== "string") return "Unknown time";
		const date = new Date(dateStr);
		if (isNaN(date.getTime())) return "Unknown time";
		return new Intl.DateTimeFormat("en-US", {
			year: "numeric",
			month: "short",
			day: "numeric",
			hour: "2-digit",
			minute: "2-digit",
		}).format(date);
	}

	if (loading) {
		return (
			<DashboardLayout>
				<div className="space-y-6">
					<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
						<div>
							<Skeleton className="h-8 w-48 mb-2" />
							<Skeleton className="h-4 w-64" />
						</div>
						<Skeleton className="h-10 w-32" />
					</div>
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
						{[...Array(4)].map((_, i) => (
							<Skeleton key={i} className="h-24 rounded-lg" />
						))}
					</div>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="text-center py-8">
					<AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-4" />
					<h1 className="text-xl font-bold text-red-600 mb-2">
						Error Loading Dashboard
					</h1>
					<p className="text-sm text-gray-600 mb-4">{error}</p>
					<Button
						onClick={() => window.location.reload()}
						className="bg-red-600 hover:bg-red-700 text-white"
					>
						Retry
					</Button>
				</div>
			</DashboardLayout>
		);
	}

	const visibleActivities = recentActivities.slice(0, MAX_VISIBLE);
	const visiblePerformance = propertyPerformance.slice(0, MAX_VISIBLE);

	return (
		<DashboardLayout>
			<div className="space-y-6 px-2 sm:px-4">
				<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
					<div>
						<h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
							Admin Dashboard
						</h1>
						<p className="text-sm text-gray-600">
							Welcome back! Here's what's happening with your properties.
						</p>
						<p className="text-xs text-gray-500">
							Manage your property portfolio efficiently with real-time
							insights.
						</p>
					</div>
					<div className="flex flex-col sm:flex-row gap-3">
						<Button
							asChild
							className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 hover:scale-105 transition-transform duration-200"
						>
							<Link href="/dashboard/admin/properties/new">
								<Plus className="h-4 w-4 mr-2" />
								Add Property
							</Link>
						</Button>
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50 hover:scale-105 transition-transform duration-200"
						>
							<Link href="/dashboard/admin/users/new">
								<Plus className="h-4 w-4 mr-2" />
								Add User
							</Link>
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
					{[
						{
							title: "Total Properties",
							value: stats.totalProperties.toString(),
							change: `${stats.propertiesGrowth > 0 ? "+" : ""}${
								stats.propertiesGrowth
							}% this month`,
							icon: Building,
							color: "text-emerald-600",
							bgColor: "bg-emerald-50",
							href: "/dashboard/admin/properties",
						},
						{
							title: "Active Tenants",
							value: stats.totalTenants.toString(),
							change: `${stats.tenantsGrowth > 0 ? "+" : ""}${
								stats.tenantsGrowth
							}% this month`,
							icon: Users,
							color: "text-blue-600",
							bgColor: "bg-blue-50",
							href: "/dashboard/admin/users",
						},
						{
							title: "Monthly Revenue",
							value: formatCurrency(stats.monthlyRevenue),
							change: `${stats.revenueGrowth > 0 ? "+" : ""}${
								stats.revenueGrowth
							}% from last month`,
							icon: DollarSign,
							color: "text-purple-600",
							bgColor: "bg-purple-50",
							href: "/dashboard/admin/payments",
						},
						{
							title: "Pending Maintenance",
							value: stats.pendingMaintenance.toString(),
							change: `${Math.abs(stats.maintenanceGrowth)} urgent`,
							icon: Wrench,
							color: "text-orange-600",
							bgColor: "bg-orange-50",
							href: "/dashboard/admin/maintenance",
						},
					].map((stat, index) => (
						<Link href={stat.href} key={index}>
							<Card className="hover:shadow-md transition-shadow duration-200">
								<CardContent className="p-4">
									<div className="flex items-center justify-between">
										<div>
											<p className="text-sm font-semibold text-gray-600">
												{stat.title}
											</p>
											<p className="text-lg font-bold text-gray-900">
												{stat.value}
											</p>
											<p className="text-xs text-gray-500">{stat.change}</p>
										</div>
										<div
											className={`p-2 rounded-lg ${stat.bgColor} hover:scale-110 transition-transform duration-200`}
										>
											<stat.icon className={`h-6 w-6 ${stat.color}`} />
										</div>
									</div>
								</CardContent>
							</Card>
						</Link>
					))}
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Recent Activities */}
					<div>
						<Card className="shadow-md border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader className="pb-3">
								<div className="flex items-center justify-between">
									<div>
										<CardTitle className="flex items-center space-x-2 text-lg">
											<Clock className="h-5 w-5 text-emerald-600" />
											<span>Recent Activities</span>
										</CardTitle>
										<CardDescription className="mt-1 text-xs">
											Latest updates from your properties
										</CardDescription>
									</div>
									{recentActivities.length > MAX_VISIBLE && (
										<Button
											variant="outline"
											size="sm"
											asChild
											className="hover:bg-emerald-50 hover:scale-105 transition-transform duration-200"
										>
											<Link href={`/dashboard/admin/notifications`}>
												View All
											</Link>
										</Button>
									)}
								</div>
							</CardHeader>
							<CardContent>
								<div className="space-y-3">
									{visibleActivities.length > 0 ? (
										visibleActivities.map((activity, index) => (
											<div
												key={activity.id}
												className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors duration-200 border border-gray-100"
											>
												<div className="flex-shrink-0 mt-1">
													{activity.status === "paid" && (
														<CheckCircle className="h-5 w-5 text-emerald-500" />
													)}
													{activity.status === "pending" && (
														<Clock className="h-5 w-5 text-orange-500" />
													)}
													{activity.status === "overdue" && (
														<AlertCircle className="h-5 w-5 text-red-500" />
													)}
												</div>
												<div className="flex-1 min-w-0">
													<p className="text-sm font-medium text-gray-900 mb-1 line-clamp-2">
														{activity.message}
													</p>
													<div className="flex items-center justify-between text-xs">
														<p className="text-gray-500">
															{formatDate(activity.date)}
														</p>
														{activity.status && (
															<Badge className="bg-emerald-100 text-emerald-800 text-xs">
																{activity.status}
															</Badge>
														)}
														{activity.cost && (
															<Badge className="bg-orange-100 text-orange-800 text-xs">
																{formatCurrency(activity.cost)}
															</Badge>
														)}
													</div>
												</div>
											</div>
										))
									) : (
										<p className="text-sm text-gray-500 text-center">
											No recent activities available.
										</p>
									)}
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Property Performance */}
					<div>
						<Card className="shadow-md border-0 bg-white/90 backdrop-blur-sm">
							<CardHeader className="pb-3">
								<div className="flex items-center justify-between">
									<div>
										<CardTitle className="flex items-center space-x-2 text-lg">
											<TrendingUp className="h-5 w-5 text-blue-600" />
											<span>Property Performance</span>
										</CardTitle>
										<CardDescription className="mt-1 text-xs">
											Revenue and occupancy by property
										</CardDescription>
									</div>
									{propertyPerformance.length > MAX_VISIBLE && (
										<Button
											variant="outline"
											size="sm"
											asChild
											className="hover:bg-blue-50 hover:scale-105 transition-transform duration-200"
										>
											<Link href={`/dashboard/admin/properties`}>
												View Properties
											</Link>
										</Button>
									)}
								</div>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									{visiblePerformance.length > 0 ? (
										visiblePerformance.map((property, index) => {
											const matchedProperty = properties.find(
												(p) => p.name === property.property
											);

											if (!matchedProperty) return null;

											if (!Array.isArray(matchedProperty.units)) return null;

											const occupiedUnits = matchedProperty.units.filter(
												(u) => u.status?.toLowerCase() === "occupied"
											).length;
											const occupancyPercent = Math.round(
												(occupiedUnits / matchedProperty.totalUnits) * 100
											);

											return (
												<div key={index} className="space-y-2">
													<div className="flex items-center justify-between">
														<div className="flex items-center space-x-2">
															<MapPin className="h-4 w-4 text-gray-400" />
															<span className="text-sm font-semibold text-gray-900 truncate">
																{property.property}
															</span>
															<span className="text-xs text-gray-500">
																{occupiedUnits} /{" "}
																{matchedProperty.totalUnits || 0} Units
															</span>
															{property.trend === "up" && (
																<ArrowUpRight className="h-4 w-4 text-emerald-500" />
															)}
															{property.trend === "down" && (
																<ArrowDownRight className="h-4 w-4 text-red-500" />
															)}
														</div>
														<div className="flex items-center space-x-2">
															<span className="text-sm text-gray-600 font-medium truncate">
																{formatCurrency(property.revenue ?? 0)}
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
														className="h-2 bg-gray-200"
													/>
												</div>
											);
										})
									) : (
										<p className="text-sm text-gray-500 text-center">
											No property performance data available.
										</p>
									)}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				<div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
					{[
						{
							href: "/dashboard/admin/users/new",
							icon: Users,
							label: "Add Tenant",
							color: "text-blue-600",
							bgColor: "bg-blue-50",
						},
						{
							href: "/dashboard/admin/properties/new",
							icon: Building,
							label: "Add Property",
							color: "text-emerald-600",
							bgColor: "bg-emerald-50",
						},
						{
							href: "/dashboard/admin/payments/new",
							icon: DollarSign,
							label: "Record Payment",
							color: "text-purple-600",
							bgColor: "bg-purple-50",
						},
						{
							href: "/dashboard/admin/maintenance",
							icon: Wrench,
							label: "Maintenance",
							color: "text-orange-600",
							bgColor: "bg-orange-50",
						},
					].map((action, index) => (
						<Button
							key={index}
							variant="outline"
							asChild
							className="h-20 flex-col space-y-2 bg-transparent hover:scale-105 transition-transform duration-200"
						>
							<Link href={action.href}>
								<div
									className={`p-2 rounded-lg ${action.bgColor} hover:scale-110 transition-transform duration-200`}
								>
									<action.icon className={`h-5 w-5 ${action.color}`} />
								</div>
								<span className="text-xs font-semibold text-center">
									{action.label}
								</span>
							</Link>
						</Button>
					))}
				</div>
			</div>
		</DashboardLayout>
	);
}
