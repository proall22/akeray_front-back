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
	id: number;
	type: string;
	message: string;
	time: string;
	status: string;
	amount?: string;
	priority?: string;
	userName?: string;
	propertyName?: string;
	createdAt: string;
}

interface OccupancyData {
	property: string;
	propertyId: number;
	occupied: number;
	total: number;
	rate: number;
	trend: string;
	vacant: number;
}

export default function AdminDashboard() {
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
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

	useEffect(() => {
		const fetchDashboardData = async () => {
			setLoading(true);
			setError("");
			try {
				const [
					ownersRes,
					tenantsRes,
					maintenanceRes,
					recentActivitiesRes,
					occupancyRes,
				] = await Promise.all([
					api.get("/admin/owners"),
					api.get("/admin/tenant"),
					api.get("/admin/maintenance"),
					api.get("/admin/dashboard/recent-activities"),
					api.get("/admin/dashboard/occupancy-overview"),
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
					monthlyRevenue: 0,
					pendingMaintenance,
					propertiesGrowth: 12,
					tenantsGrowth: 8,
					revenueGrowth: 15,
					maintenanceGrowth: -5,
				});

				const activities = Array.isArray(recentActivitiesRes.data)
					? recentActivitiesRes.data
					: [];
				setRecentActivities(activities);

				const occupancy = Array.isArray(occupancyRes.data)
					? occupancyRes.data
					: [];
				setOccupancyData(occupancy);
			} catch (error: any) {
				setError(
					error?.response?.data?.message || "Failed to load dashboard data"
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

	if (loading) {
		return (
			<DashboardLayout>
				<div className="space-y-8">
					<div className="flex items-center justify-between">
						<div>
							<Skeleton className="h-10 w-64 mb-2" />
							<Skeleton className="h-4 w-96" />
						</div>
						<Skeleton className="h-10 w-32" />
					</div>
					<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
						{[...Array(4)].map((_, i) => (
							<Skeleton key={i} className="h-32 rounded-lg" />
						))}
					</div>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="text-center py-12">
					<AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
					<h1 className="text-2xl font-bold text-red-600 mb-2">
						Error Loading Dashboard
					</h1>
					<p className="text-gray-600 mb-4">{error}</p>
					<Button onClick={() => window.location.reload()}>Retry</Button>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-8">
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-4xl font-bold text-gray-900 mb-2">
							Admin Dashboard
						</h1>
						<p className="text-lg text-gray-600 mb-2">
							Welcome back! Here's what's happening with your properties.
						</p>
					</div>
					<div className="flex items-center space-x-4">
						<Button asChild className="bg-blue-600 hover:bg-blue-700">
							<Link href="/dashboard/admin/properties/new">
								<Plus className="h-4 w-4 mr-2" />
								Add Property
							</Link>
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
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
							<Card className="hover:shadow-xl transition-all duration-500">
								<CardContent className="p-6">
									<div className="flex items-center justify-between">
										<div>
											<p className="text-sm font-semibold text-gray-600">
												{stat.title}
											</p>
											<p className="text-2xl font-bold text-gray-900">
												{stat.value}
											</p>
											<p className="text-sm text-gray-500">{stat.change}</p>
										</div>
										<div
											className={`p-3 rounded-2xl ${stat.bgColor} group-hover:scale-125 transition-transform duration-500 shadow-lg`}
										>
											<stat.icon className={`h-8 w-8 ${stat.color}`} />
										</div>
									</div>
								</CardContent>
							</Card>
						</Link>
					))}
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="text-xl">Recent Activities</CardTitle>
							<CardDescription>
								Latest updates from your property management system
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								{recentActivities.length > 0 ? (
									recentActivities.map((activity) => (
										<div
											key={activity.id}
											className="flex items-start space-x-4 p-4 rounded-lg border border-gray-200"
										>
											<div className="flex-shrink-0">
												{activity.status === "success" ? (
													<CheckCircle className="h-6 w-6 text-emerald-500" />
												) : activity.status === "pending" ? (
													<Clock className="h-6 w-6 text-orange-500" />
												) : (
													<AlertCircle className="h-6 w-6 text-red-500" />
												)}
											</div>
											<div className="flex-1">
												<p className="text-sm font-medium text-gray-900">
													{activity.message}
												</p>
												<p className="text-xs text-gray-500">{activity.time}</p>
											</div>
										</div>
									))
								) : (
									<div className="text-center py-8 text-gray-500">
										No recent activities found
									</div>
								)}
							</div>
						</CardContent>
					</Card>

					<Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
						<CardHeader>
							<CardTitle className="text-xl">Occupancy Overview</CardTitle>
							<CardDescription>
								Occupancy rates across all properties
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-6">
								{occupancyData.length > 0 ? (
									occupancyData.map((property) => (
										<div key={property.property} className="space-y-3">
											<div className="flex items-center justify-between">
												<div className="flex items-center space-x-3">
													<MapPin className="h-4 w-4 text-gray-400" />
													<span className="text-sm font-semibold text-gray-900">
														{property.property}
													</span>
												</div>
												<div className="flex items-center space-x-3">
													<span className="text-sm text-gray-600">
														{property.occupied}/{property.total}
													</span>
													<Badge
														className={
															property.rate >= 90
																? "bg-emerald-100 text-emerald-800"
																: property.rate >= 80
																? "bg-yellow-100 text-yellow-800"
																: "bg-red-100 text-red-800"
														}
													>
														{property.rate}%
													</Badge>
												</div>
											</div>
											<Progress
												value={property.rate}
												className="h-3 bg-gray-200"
											/>
										</div>
									))
								) : (
									<div className="text-center py-8 text-gray-500">
										No occupancy data available
									</div>
								)}
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
							className="h-28 flex-col space-y-3 bg-transparent hover:scale-105"
						>
							<Link href={action.href}>
								<div
									className={`p-3 rounded-2xl ${action.bgColor} group-hover:scale-125 transition-transform duration-500 shadow-md`}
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
			</div>
		</DashboardLayout>
	);
}
