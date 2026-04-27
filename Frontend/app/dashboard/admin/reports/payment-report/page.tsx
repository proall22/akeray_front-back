"use client";

import {
	CreditCard,
	ArrowLeft,
	Filter,
	ArrowUpRight,
	ArrowDownRight,
	Plus,
	MapPin,
} from "lucide-react";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import React, { useState, useEffect } from "react";
import {
	BarChart3,
	Download,
	Calendar,
	Building,
	TrendingUp,
	DollarSign,
	Users,
	FileText,
	Eye,
	CheckCircle,
	Clock,
	AlertCircle,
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
import { Progress } from "@/components/ui/progress";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import DashboardLayout from "@/components/dashboard-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

interface Unit {
	id: string;
	monthlyRent: number;
	status: "occupied" | "vacant";
}

interface Property {
	id: string;
	name: string;
	units: Unit[];
	totalUnits: number;
}

interface RevenueItem {
	month: string;
	revenue: number;
	target: number;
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

export default function PaymentReport() {
	const [dateRange, setDateRange] = useState<any>(null);
	const [reportType, setReportType] = useState("revenue");
	const [propertyFilter, setPropertyFilter] = useState("all");
	const [payments, setPayments] = useState<Payment[]>([]);
	const [properties, setProperties] = useState<Property[]>([]);
	const [leases, setLeases] = useState<Lease[]>([]);
	const [reportPeriod, setReportPeriod] = useState<string>("monthly");
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [revenueData, setRevenueData] = useState<RevenueItem[]>([]);
	const [propertyPerformance, setPropertyPerformance] = useState<
		PropertyPerformance[]
	>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	function getMonthRange(offset: number = 0) {
		const now = new Date();
		const year = now.getFullYear();
		const month = now.getMonth() + offset;
		const start = new Date(year, month, 1);
		const end = new Date(year, month + 1, 0);
		return { start, end };
	}

	const filteredPayments = payments.filter((payment) => {
		let tenantName = "";
		if (typeof payment.tenant === "string") {
			tenantName = payment.tenant;
		} else if (
			payment.tenant &&
			"name" in payment.tenant &&
			payment.tenant.name
		) {
			tenantName = payment.tenant.name;
		} else if (payment.lease?.tenant) {
			const first = payment.lease.tenant.firstname ?? "";
			const last = payment.lease.tenant.lastname ?? "";
			tenantName = `${first} ${last}`.trim();
		}

		const propertyName = payment.lease?.property?.name ?? "";

		const lowerSearchTerm = searchTerm.toLowerCase();
		const lowerTenantName = tenantName.toLowerCase();
		const lowerPropertyName = propertyName.toLowerCase();
		const lowerPaymentId = (payment.id ?? "").toLowerCase();

		const matchesSearch =
			lowerTenantName.includes(lowerSearchTerm) ||
			lowerPropertyName.includes(lowerSearchTerm) ||
			lowerPaymentId.includes(lowerSearchTerm);

		const matchesStatus =
			filterStatus === "all" || payment.status === filterStatus;

		return matchesSearch && matchesStatus;
	});

	const totalAmount = filteredPayments.reduce(
		(sum, payment) => sum + Number(payment.amount || 0),
		0
	);
	const totalCollected = totalAmount;

	const [currentRevenue, setCurrentRevenue] = useState(0);
	const [lastMonthRevenue, setLastMonthRevenue] = useState(0);

	useEffect(() => {
		async function loadProperties() {
			try {
				const response = await api.get<Property[]>("/admin/properties");
				setProperties(response.data);
			} catch (error) {
				console.error("Failed to load properties", error);
			}
		}
		loadProperties();
	}, []);

	useEffect(() => {
		async function fetchPerformance() {
			try {
				const resp = await api.get<PropertyPerformance[]>(
					"/admin/property-performance"
				);
				setPropertyPerformance(resp.data);
				setError(null);
			} catch (err: any) {
				console.error(err);
				setError("Failed to load property performance.");
			}
		}
		fetchPerformance();
	}, []);

	useEffect(() => {
		async function fetchRevenue() {
			const { start: currStart, end: currEnd } = getMonthRange(0);
			const { start: lastStart, end: lastEnd } = getMonthRange(-1);

			try {
				const [currRes, lastRes] = await Promise.all([
					api.get("/admin/property-performance", {
						params: {
							startDate: currStart.toISOString(),
							endDate: currEnd.toISOString(),
						},
					}),
					api.get("/admin/property-performance", {
						params: {
							startDate: lastStart.toISOString(),
							endDate: lastEnd.toISOString(),
						},
					}),
				]);

				const currentPerformance = currRes.data as PropertyPerformance[];
				const lastPerformance = lastRes.data as PropertyPerformance[];

				const currentTotal = currentPerformance.reduce(
					(sum, p) => sum + p.revenue,
					0
				);
				const lastTotal = lastPerformance.reduce(
					(sum, p) => sum + p.revenue,
					0
				);

				setCurrentRevenue(currentTotal);
				setLastMonthRevenue(lastTotal);
			} catch (err) {
				console.error("Failed to fetch revenue data", err);
			}
		}
		fetchRevenue();
	}, []);

	useEffect(() => {
		const fetchPayments = async () => {
			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment[]>("/admin/payments", {
					headers: { Authorization: `Bearer ${token}` },
				});
				setPayments(response.data || []);
				setError(null);
			} catch (err: any) {
				setError("Failed to fetch payments.");
				console.error(err);
				setPayments([]);
			} finally {
				setLoading(false);
			}
		};
		fetchPayments();
	}, []);

	useEffect(() => {
		const fetchLeases = async () => {
			const token = localStorage.getItem("accessToken");
			if (!token) return;

			try {
				const res = await api.get<Lease[]>("/admin/leases", {
					headers: { Authorization: `Bearer ${token}` },
				});
				setLeases(res.data);
			} catch (err) {
				console.error("Failed to fetch leases", err);
			}
		};
		fetchLeases();
	}, []);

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

	const averageOccupancy = propertyPerformance.length
		? Math.round(
				propertyPerformance.reduce((sum, p) => sum + p.occupancy, 0) /
					propertyPerformance.length
		  )
		: 0;

	const growthRate =
		lastMonthRevenue > 0
			? ((currentRevenue - lastMonthRevenue) / lastMonthRevenue) * 100
			: currentRevenue > 0
			? 100
			: 0;
	const formattedGrowth = `${growthRate >= 0 ? "+" : ""}${growthRate.toFixed(
		1
	)}%`;

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			case "partial":
				return "bg-orange-100 text-orange-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "paid":
				return CheckCircle;
			case "pending":
				return Clock;
			case "overdue":
				return AlertCircle;
			default:
				return Clock;
		}
	};

	const getMethodLabel = (method: string | null) => {
		if (!method) return "N/A";
		switch (method) {
			case "bank_transfer":
				return "Bank Transfer";
			case "cash":
				return "Cash";
			case "mobile_money":
				return "Mobile Money";
			default:
				return method;
		}
	};

	return (
		<DashboardLayout>
			<div className="space-y-6 p-4 sm:p-6 bg-gray-50 min-h-screen">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
					<div>
						<h1 className="text-xl font-semibold text-gray-900">
							Payment Report
						</h1>
						<p className="text-sm text-gray-600">
							Comprehensive analysis of rental payment collections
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
						value={reportPeriod}
						onValueChange={setReportPeriod}
						className="w-full sm:w-48"
					>
						<SelectTrigger className="border-gray-300 text-sm text-gray-700">
							<SelectValue placeholder="Report Period" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="daily">Daily Report</SelectItem>
							<SelectItem value="weekly">Weekly Report</SelectItem>
							<SelectItem value="monthly">Monthly Report</SelectItem>
							<SelectItem value="yearly">Yearly Report</SelectItem>
						</SelectContent>
					</Select>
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
								<SelectItem key={property.id} value={property.id}>
									{property.name}
								</SelectItem>
							))}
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
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-32">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">
									Total Collected
								</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{totalCollected.toLocaleString(undefined, {
										minimumFractionDigits: 1,
										maximumFractionDigits: 1,
									})}{" "}
									ETB
								</p>
							</div>
							<div className="flex items-center justify-between">
								<p className="text-xs text-gray-500">
									{formattedGrowth} this month
								</p>
								<div className="p-2 bg-gray-50 rounded-full">
									<DollarSign className="h-5 w-5 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-32">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">
									Collection Rate
								</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{averageOccupancy}%
								</p>
							</div>
							<div className="flex items-center justify-between">
								<p className="text-xs text-gray-500">
									{formattedGrowth} this month
								</p>
								<div className="p-2 bg-gray-50 rounded-full">
									<TrendingUp className="h-5 w-5 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-32">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">
									Average Monthly
								</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{totalMonthlyRent.toLocaleString(undefined, {
										minimumFractionDigits: 1,
										maximumFractionDigits: 1,
									})}{" "}
									ETB
								</p>
							</div>
							<div className="flex items-center justify-between">
								<p className="text-xs text-gray-500">
									{formattedGrowth} this month
								</p>
								<div className="p-2 bg-gray-50 rounded-full">
									<Calendar className="h-5 w-5 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-32">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">Outstanding</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{((totalMonthlyRent - totalPricePerUnit) / 1000).toFixed(0)}K
									ETB
								</p>
							</div>
							<div className="flex items-center justify-between">
								<p className="text-xs text-gray-500">
									{formattedGrowth} this month
								</p>
								<div className="p-2 bg-gray-50 rounded-full">
									<CreditCard className="h-5 w-5 text-orange-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
					{/* Monthly Payment Trends */}
					<Card className="border border-gray-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-900">
								<TrendingUp className="h-4 w-4 text-emerald-600" />
								Monthly Payment Trends
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								Payment collection performance over time
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							<div className="space-y-4">
								{propertyPerformance.length > 0 ? (
									propertyPerformance.map((item, index) => {
										const target = totalPricePerUnit;
										const relatedLease = leases.find(
											(lease) => lease.property.name === item.property
										);

										return (
											<div key={index} className="space-y-2">
												<div className="flex items-center justify-between">
													<span
														className="text-sm font-medium"
														style={{ wordWrap: "break-word" }}
													>
														{relatedLease
															? new Date(relatedLease.startDate).toLocaleString(
																	"default",
																	{ month: "long", year: "numeric" }
															  )
															: "No Lease Date"}
													</span>
													<div className="flex items-center space-x-2">
														<span
															className="text-sm text-gray-600"
															style={{ wordWrap: "break-word" }}
														>
															{(item.revenue / 1000).toFixed(0)}K ETB
														</span>
														<Badge
															className={
																item.revenue >= target
																	? "bg-emerald-100 text-emerald-800"
																	: "bg-red-100 text-red-800"
															}
														>
															{item.revenue >= target ? "Above" : "Below"}{" "}
															Target
														</Badge>
													</div>
												</div>
												<Progress
													value={Math.max(0, (item.revenue / target) * 100)}
													className="h-1.5 bg-gray-200"
												/>
											</div>
										);
									})
								) : (
									<p className="text-sm text-gray-500">
										No revenue data available.
									</p>
								)}
							</div>
						</CardContent>
					</Card>

					{/* Payment by Property */}
					<Card className="border border-gray-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-sm text-gray-900">
								<CreditCard className="h-4 w-4 text-blue-600" />
								Payment by Property
							</CardTitle>
							<CardDescription className="text-xs text-gray-500">
								Collection performance by property
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							{propertyPerformance.map((property, index) => {
								const matchedProperty = properties.find(
									(p) => p.name === property.property
								);
								if (!matchedProperty) {
									console.warn(`No matching property for ${property.property}`);
									return null;
								}
								if (!Array.isArray(matchedProperty.units)) {
									console.warn(
										`No units array for property ${matchedProperty.name}`
									);
									return null;
								}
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
												<MapPin className="h-3 w-3 text-gray-400" />
												<span
													className="text-sm font-medium text-gray-700"
													style={{ wordWrap: "break-word" }}
												>
													{property.property} ({occupiedUnits}/
													{matchedProperty.totalUnits} Units)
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
							})}
						</CardContent>
					</Card>
				</div>

				{/* Recent Payments Table */}
				<Card className="border border-gray-200">
					<CardHeader>
						<CardTitle className="text-sm text-gray-900">
							Recent Payment Transactions
						</CardTitle>
						<CardDescription className="text-xs text-gray-500">
							Latest payment records across all properties
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-xs">Payment ID</TableHead>
									<TableHead className="text-xs">Tenant</TableHead>
									<TableHead className="text-xs">Property & Unit</TableHead>
									<TableHead className="text-xs">Amount</TableHead>
									<TableHead className="text-xs">Date</TableHead>
									<TableHead className="text-xs">Method</TableHead>
									<TableHead className="text-xs">Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredPayments.map((payment) => {
									const StatusIcon = getStatusIcon(payment.status);
									return (
										<TableRow
											key={payment.id}
											className="hover:bg-gray-50 transition-colors duration-200"
										>
											<TableCell>
												<span
													className="font-mono text-sm"
													style={{ wordWrap: "break-word" }}
												>
													{payment.id}
												</span>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-2">
													<Avatar className="h-8 w-8 border border-blue-500">
														<AvatarImage
															src={
																payment.avatar || "/images/default-avatar.png"
															}
															alt="Tenant Avatar"
														/>
														<AvatarFallback className="bg-blue-100 text-blue-800 font-semibold">
															{(() => {
																const tenantName =
																	typeof payment.tenant === "string"
																		? payment.tenant
																		: `${
																				payment.lease?.tenant?.firstname ?? ""
																		  } ${
																				payment.lease?.tenant?.lastname ?? ""
																		  }`.trim();

																return tenantName
																	.split(" ")
																	.map((n) => n?.[0] || "")
																	.join("")
																	.toUpperCase();
															})()}
														</AvatarFallback>
													</Avatar>
													<div>
														<span
															className="font-medium text-gray-900"
															style={{ wordWrap: "break-word" }}
														>
															{payment.lease?.tenant
																? `${payment.lease.tenant.firstname ?? ""} ${
																		payment.lease.tenant.lastname ?? ""
																  }`.trim()
																: "Unknown Tenant"}
														</span>
														<br />
														<span
															className="text-sm text-gray-500"
															style={{ wordWrap: "break-word" }}
														>
															ID: {payment.lease?.tenant?.id ?? "N/A"}
														</span>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div
													className="text-sm space-y-1"
													style={{ wordWrap: "break-word" }}
												>
													<p>
														<span className="font-semibold text-gray-700">
															Property:
														</span>{" "}
														<span className="text-gray-900 font-medium">
															{payment.lease?.property?.name ?? "N/A"}
														</span>{" "}
														<span className="text-sm text-gray-500">
															(ID: {payment.lease?.property?.id ?? "N/A"})
														</span>
													</p>
													<p>
														<span className="font-semibold text-gray-700">
															Unit:
														</span>{" "}
														<span className="text-sm text-gray-500">
															ID: {payment.lease?.unit?.id ?? "N/A"}
														</span>
													</p>
												</div>
											</TableCell>
											<TableCell>
												<span
													className="font-semibold text-emerald-600"
													style={{ wordWrap: "break-word" }}
												>
													{payment.amount.toLocaleString()} ETB
												</span>
											</TableCell>
											<TableCell>
												{payment.paidDate ? (
													<div className="flex items-center space-x-2">
														<CheckCircle className="h-4 w-4 text-emerald-500" />
														<span
															className="text-sm"
															style={{ wordWrap: "break-word" }}
														>
															{new Date(payment.paidDate).toLocaleDateString()}
														</span>
													</div>
												) : (
													<span
														className="text-sm text-gray-400"
														style={{ wordWrap: "break-word" }}
													>
														Not paid
													</span>
												)}
											</TableCell>
											<TableCell>
												<span
													className="text-sm"
													style={{ wordWrap: "break-word" }}
												>
													{getMethodLabel(payment.paymentMethod)}
												</span>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-2">
													<StatusIcon className="h-4 w-4" />
													<Badge className={getStatusColor(payment.status)}>
														{payment.status}
													</Badge>
												</div>
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
