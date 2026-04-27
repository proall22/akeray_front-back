"use client";

import React, { useState, useEffect } from "react";
import { Building, DollarSign, TrendingUp, Users } from "lucide-react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";
import {
	AlertCircle,
	CheckCircle,
	Clock,
	ArrowUpRight,
	ArrowDownRight,
	Plus,
	MapPin,
	FileText,
} from "lucide-react";

interface Stats {
	propertiesCount: number;
	myPropertiesCount: number;
	totalRevenue: number;
	occupancyRate: number;
	activeTenants: number;
}

type ActivityStatus = "success" | "warning" | "info" | "pending";

interface Activity {
	id: number | string;
	type: string;
	message: string;
	date?: string;
	status: ActivityStatus;
	amount?: string;
	cost?: string;
	action?: string;
	tenant?: string;
	tenantId?: number;
	tenantName?: string;
	property?: string;
	priority?: string;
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

interface TenantCountResponse {
	count: number;
}

interface Property {
	id: number;
	totalUnits: number;
	units: Unit[];
	name: string;
	myPropertiesCount: number;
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
	status: "occupied" | "vaccunt";
}

interface Payment {
	tenant: { id: number };
	tenantId?: number;
	lease: Lease;
	status: "paid" | "pending" | "overdue" | "partial" | string;
}

interface User {
	firstname: string;
	lastname: string;
	email: string;
	role: string;
}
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

export default function OwnerDashboard() {
	const [user, setUser] = useState<User | null>(null);
	const [payments, setPayments] = useState<Payment[]>([]);
	const [paidTenantCount, setPaidTenantCount] = useState(0);
	const [tenantCount, setTenantCount] = useState(0);
	const [stats, setStats] = useState<Stats>({
		propertiesCount: 0,
		myPropertiesCount: 0,
		totalRevenue: 0,
		occupancyRate: 0,
		activeTenants: 0,
	});
	const [properties, setProperties] = useState<Property[]>([]);
	const [recentActivities, setRecentActivities] = useState<Activity[]>([]);
	const [propertyPerformance, setPropertyPerformance] = useState<
		PropertyPerformance[]
	>([]);
	const params = useParams();
	const ownerId = params.ownerId;
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const MAX_VISIBLE = 4;

	useEffect(() => {
		async function fetchData() {
			setLoading(true);
			setError(null);

			try {
				const [
					userResp,
					statsResp,
					propertiesResp,
					activitiesResp,
					performanceResp,
					tenantCountResp,
					paymentsResp,
				] = await Promise.all([
					api.get<User>("/auth/me"),
					api.get<DashboardStats>("/owner/properties/stats"),
					api.get<Property[]>("/owner/properties"),
					api.get<Activity[]>("/owner/activities"),
					api.get<PropertyPerformance[]>("/owner/property-performance"),
					api.get<TenantCountResponse>("/owner/tenants/count"),
					api.get<Payment[]>("/owner/payments"),
				]);

				setUser(userResp.data);

				setStats({
					propertiesCount: statsResp.data.totalProperties || 0,
					myPropertiesCount: statsResp.data.totalProperties || 0,
					totalRevenue: statsResp.data.totalRevenue || 0,
					occupancyRate: statsResp.data.occupancyRate || 0,
					activeTenants: statsResp.data.activeTenants || 0,
				});

				setProperties(propertiesResp.data);
				const sortedActivities = activitiesResp.data.sort(
					(a, b) =>
						new Date(b.date || "").getTime() - new Date(a.date || "").getTime()
				);
				setRecentActivities(sortedActivities);
				const sortedPerformance = performanceResp.data.sort(
					(a, b) => b.revenue - a.revenue
				);
				setPropertyPerformance(sortedPerformance);

				setTenantCount(tenantCountResp.data.count || 0);

				const paymentsData: Payment[] = paymentsResp.data || [];
				setPayments(paymentsData);

				const paidTenantIds = new Set(
					paymentsData
						.filter((p) => p.status?.toLowerCase() === "paid")
						.map(
							(p) =>
								p.tenantId ??
								p.tenant?.id ??
								p.lease?.tenantId ??
								p.lease?.tenant?.id
						)
						.filter((id): id is number => !!id)
				);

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

	let totalUnits = 0;
	let totalOccupiedUnits = 0;

	properties.forEach((property) => {
		totalUnits += property.totalUnits || 0;
		if (Array.isArray(property.units)) {
			totalOccupiedUnits += property.units.filter(
				(u) => u.status.toLowerCase() === "occupied"
			).length;
		}
	});
	const occupancyPercent =
		totalUnits > 0 ? Math.round((totalOccupiedUnits / totalUnits) * 100) : 0;

	const totalMonthlyRent = propertyPerformance.reduce((sum, p) => {
		const propertyRent =
			p.units?.reduce((unitSum, unit) => unitSum + unit.monthlyRent, 0) || 0;
		return sum + propertyRent;
	}, 0);

	const totalPricePerUnit = propertyPerformance.reduce(
		(sum, p) => sum + p.totalUnits * p.pricePerUnit,
		0
	);

	const totalRevenue = totalMonthlyRent - totalPricePerUnit;
	const revenuePercentage =
		totalRevenue > 0
			? Math.round((totalRevenue / (stats.totalRevenue || 1)) * 100)
			: 0;

	const statsCards = [
		{
			title: "My Properties",
			value: stats.myPropertiesCount.toLocaleString(),
			change: `+${stats.myPropertiesCount.toLocaleString()} this month`,
			changeType: "positive",
			icon: Building,
			color: "text-emerald-600",
			bgColor: "bg-emerald-50",
			borderColor: "border-emerald-200",
			href: `/dashboard/owner/properties`,
		},
		{
			title: "Total Revenue",
			value: totalRevenue.toLocaleString() + " ETB",
			change: `${revenuePercentage}% this month`,
			changeType: totalRevenue < 0 ? "negative" : "positive",
			icon: DollarSign,
			color: "text-purple-600",
			bgColor: "bg-purple-50",
			borderColor: "border-purple-200",
			href: `/dashboard/owner/reports`,
		},
		{
			title: "Occupancy Rate",
			value: `${occupancyPercent}%`,
			change: `${occupancyPercent}% this month`,
			icon: TrendingUp,
			changeType: "positive",
			color: "text-blue-600",
			bgColor: "bg-blue-50",
			borderColor: "border-blue-200",
			href: `/dashboard/owner/reports`,
		},
		{
			title: "Active Tenants",
			value: paidTenantCount.toLocaleString(),
			change: `+${paidTenantCount.toLocaleString()} this month`,
			changeType: "positive",
			icon: Users,
			color: "text-orange-600",
			bgColor: "bg-orange-50",
			borderColor: "border-orange-200",
			href: `/dashboard/owner/payments`,
		},
	];

	const visibleActivities = recentActivities.slice(0, MAX_VISIBLE);
	const visiblePerformance = propertyPerformance.slice(0, MAX_VISIBLE);

	return (
		<DashboardLayout>
			{loading ? (
				<div className="flex flex-col items-center justify-center h-[50vh] bg-background">
					<div className="w-12 h-12 border-4 border-primaryBlue-100 border-t-primaryBlue-600 rounded-full animate-spin"></div>
					<p className="mt-4 text-sm text-foreground/60 font-bold animate-pulse">
						Synchronizing portfolio data...
					</p>
				</div>
			) : error ? (
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<AlertCircle className="h-12 w-12 text-red-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			) : (
				<div className="space-y-6 p-4">
					{/* Header */}
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-xl font-bold text-foreground">
								Property Portfolio Overview
							</h1>
							<p className="text-sm text-muted-foreground font-medium">
								Welcome back{user?.firstname ? `, ${user.firstname}` : ""}! Here's how your investments are performing.
							</p>
							<p className="text-[10px] text-muted-foreground/60 uppercase tracking-widest font-bold">
								Real Estate Intelligence • Addis Ababa
							</p>
						</div>
						<div className="flex flex-col sm:flex-row gap-3">
							<Button className="bg-primaryBlue-600 hover:bg-primaryBlue-700 text-white rounded-xl shadow-lg shadow-primaryBlue-500/20" asChild>
								<Link href={`/dashboard/owner/properties/new`}>
									<Plus className="h-4 w-4 mr-2" />
									Add Property
								</Link>
							</Button>
							<Button
								variant="outline"
								className="border-border bg-card hover:bg-muted text-foreground rounded-xl"
								asChild
							>
								<Link href="/dashboard/owner/reports">
									<FileText className="h-4 w-4 mr-2" />
									View Analytics
								</Link>
							</Button>
						</div>
					</div>

					{/* Stats Cards */}
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
						{statsCards.map((stat, index) => (
							<Card
								key={index}
								className="bg-card border-border shadow-xl hover:shadow-2xl transition-all duration-300 rounded-3xl overflow-hidden group"
							>
								<div className={cn("h-1 w-full", stat.color.replace('text-', 'bg-'))} />
								<CardContent className="p-6">
									<div className="flex items-center justify-between mb-4">
										<div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner", stat.bgColor)}>
											<stat.icon className={cn("h-6 w-6", stat.color)} />
										</div>
									</div>
									<div className="space-y-1">
										<p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest leading-none mb-1">
											{stat.title}
										</p>
										<p className="text-2xl font-black text-foreground truncate">
											{stat.value}
										</p>
											<div className="flex items-center space-x-1">
												{stat.changeType === "positive" ? (
													<ArrowUpRight className="h-3 w-3 text-emerald-500" />
												) : (
													<ArrowDownRight className="h-3 w-3 text-red-500" />
												)}
												<p
													className={`text-xs font-medium truncate max-w-[80px] sm:max-w-[120px] ${
														stat.changeType === "positive"
															? "text-emerald-600"
															: "text-red-600"
													}`}
												>
													{stat.change}
												</p>
											</div>
										</div>
										<div
											className={`w-8 h-8 rounded-full ${stat.bgColor} flex items-center justify-center`}
										>
											<stat.icon className={`h-4 w-4 ${stat.color}`} />
										</div>
									</div>
								</CardContent>
							</Card>
						))}
					</div>

					<div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
						{/* Recent Activities */}
						<Card className="border-border bg-card shadow-xl rounded-3xl overflow-hidden">
							<CardHeader className="p-6 border-b border-border bg-muted/20">
								<div className="flex items-center justify-between">
									<div>
										<CardTitle className="text-base font-bold flex items-center space-x-2 text-foreground">
											<Clock className="h-5 w-5 text-primaryBlue-600" />
											<span>Pulse of Portfolio</span>
										</CardTitle>
										<CardDescription className="text-xs text-muted-foreground font-medium">
											Automated real-time property tracking
										</CardDescription>
									</div>
									{recentActivities.length > MAX_VISIBLE && (
										<Button
											variant="outline"
											size="sm"
											className="hover:bg-emerald-50"
											asChild
										>
											<Link href={`/dashboard/owner/notifications`}>
												View All
											</Link>
										</Button>
									)}
								</div>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-2">
									{visibleActivities.length > 0 ? (
										visibleActivities.map((activity, index) => (
											<div
												key={activity.id}
												className="flex items-start space-x-3 p-4 rounded-2xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-all group"
											>
												<div className="flex-shrink-0 mt-1 w-10 h-10 rounded-xl bg-background flex items-center justify-center shadow-inner">
													{activity.status === "success" && (
														<CheckCircle className="h-4 w-4 text-emerald-500" />
													)}
													{activity.status === "pending" && (
														<Clock className="h-4 w-4 text-orange-500" />
													)}
													{activity.status === "warning" && (
														<AlertCircle className="h-4 w-4 text-red-500" />
													)}
												</div>
												<div className="flex-1 min-w-0">
													<p className="text-sm font-medium text-gray-900 truncate max-w-[100px] sm:max-w-[150px]">
														{activity.message}
													</p>
													<div className="flex items-center justify-between text-xs">
														<p className="text-gray-500 truncate max-w-[80px] sm:max-w-[120px]">
															{formatDate(activity.date)}
														</p>
														{activity.amount && (
															<Badge className="bg-emerald-100 text-emerald-800 text-xs">
																+{activity.amount.toLocaleString()} ETB
															</Badge>
														)}
														{activity.cost && (
															<Badge className="bg-orange-100 text-orange-800 text-xs">
																-{activity.cost.toLocaleString()} ETB
															</Badge>
														)}
													</div>
												</div>
											</div>
										))
									) : (
										<p className="text-sm text-gray-500">
											No recent activities available.
										</p>
									)}
								</div>
							</CardContent>
						</Card>

						{/* Property Performance */}
						<Card className="border-border bg-card shadow-xl rounded-2xl overflow-hidden">
							<CardHeader className="p-6 border-b border-border bg-muted/20">
								<div className="flex items-center justify-between">
									<div>
										<CardTitle className="text-base font-bold flex items-center space-x-2 text-foreground">
											<TrendingUp className="h-5 w-5 text-emerald-600" />
											<span>Asset Performance</span>
										</CardTitle>
										<CardDescription className="text-xs text-muted-foreground font-medium">
											Unit-level occupancy and revenue mapping
										</CardDescription>
									</div>
									{propertyPerformance.length > MAX_VISIBLE && (
										<Button
											variant="outline"
											size="sm"
											className="hover:bg-blue-50"
											asChild
										>
											<Link href={`/dashboard/owner/properties`}>
												View Properties
											</Link>
										</Button>
									)}
								</div>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-4">
									{visiblePerformance.length > 0 ? (
										visiblePerformance.map((property, index) => {
											const matchedProperty = properties.find(
												(p) => p.name === property.property
											);
											if (
												!matchedProperty ||
												!Array.isArray(matchedProperty.units)
											)
												return null;

											const occupiedUnits = matchedProperty.units.filter(
												(u) => u.status.toLowerCase() === "occupied"
											).length;
											const occupancyPercent = Math.round(
												(occupiedUnits / matchedProperty.totalUnits) * 100
											);

											return (
												<div key={index} className="px-6 py-4 border-b border-border last:border-0 hover:bg-muted/30 transition-colors">
													<div className="flex items-center justify-between mb-3">
														<div className="flex items-center space-x-3">
															<div className="w-8 h-8 rounded-lg bg-background flex items-center justify-center border border-border">
																<MapPin className="h-4 w-4 text-muted-foreground" />
															</div>
															<div>
																<span className="text-sm font-bold text-foreground">
																	{property.property}
																</span>
																<p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">
																	{occupiedUnits} / {matchedProperty.totalUnits}{" "}
																	Occupied
																</p>
															</div>
														</div>
														<div className="flex items-center space-x-3">
															<span className="text-sm font-black text-foreground">
																{property.revenue.toLocaleString()} ETB
															</span>
															<Badge
																className={cn(
																	"text-[10px] font-bold uppercase py-0 rounded-md",
																	occupancyPercent >= 80
																		? "bg-emerald-50 text-emerald-700 border-none"
																		: "bg-red-50 text-red-700 border-none"
																)}
															>
																{occupancyPercent}%
															</Badge>
														</div>
													</div>
													<Progress
														value={occupancyPercent}
														className="h-1.5 bg-muted rounded-full"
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
					</div>

					{/* Quick Actions */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader className="p-3">
							<CardTitle className="text-base font-semibold">
								Quick Actions
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								Manage your properties efficiently
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="grid grid-cols-2 gap-2">
								{[
									{
										href: `/dashboard/owner/properties/new`,
										icon: Building,
										label: "Add Property",
										color: "text-emerald-600",
										bg: "bg-emerald-50",
										border: "border-emerald-200",
									},
									{
										href: `/dashboard/owner/leases`,
										icon: FileText,
										label: "Manage Leases",
										color: "text-blue-600",
										bg: "bg-blue-50",
										border: "border-blue-200",
									},
									{
										href: `/dashboard/owner/payments`,
										icon: DollarSign,
										label: "View Payments",
										color: "text-purple-600",
										bg: "bg-purple-50",
										border: "border-purple-200",
									},
									{
										href: `/dashboard/owner/reports`,
										icon: TrendingUp,
										label: "Generate Report",
										color: "text-orange-600",
										bg: "bg-orange-50",
										border: "border-orange-200",
									},
								].map((action, index) => (
									<Button
										key={index}
										variant="outline"
										asChild
										className={`h-20 flex flex-col items-center justify-center space-y-1 ${action.border} hover:bg-${action.bg} hover:shadow-md transition-all duration-200`}
									>
										<Link href={action.href}>
											<div className={`p-2 rounded-lg ${action.bg}`}>
												<action.icon className={`h-5 w-5 ${action.color}`} />
											</div>
											<span className="text-xs font-semibold text-center truncate max-w-[80px] sm:max-w-[100px]">
												{action.label}
											</span>
										</Link>
									</Button>
								))}
							</div>
						</CardContent>
					</Card>
				</div>
			)}
		</DashboardLayout>
	);
}
