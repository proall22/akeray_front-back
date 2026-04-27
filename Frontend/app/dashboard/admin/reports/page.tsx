"use client";

import { useState, useEffect } from "react";
import {
	BarChart3,
	Download,
	Calendar,
	TrendingUp,
	DollarSign,
	Building,
	Users,
	FileText,
	ArrowUpRight,
	ArrowDownRight,
	Plus,
	MapPin,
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
import Link from "next/link";
import DashboardLayout from "@/components/dashboard-layout";
import api from "../../../../lib/api";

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

export default function ReportsPage() {
	const [dateRange, setDateRange] = useState<any>(null);
	const [reportType, setReportType] = useState("revenue");
	const [propertyFilter, setPropertyFilter] = useState("all");
	const [properties, setProperties] = useState<Property[]>([]);
	const [payments, setPayments] = useState<Payment[]>([]);
	const [leases, setLeases] = useState<Lease[]>([]);
	const [revenueData, setRevenueData] = useState<RevenueItem[]>([]);
	const [propertyPerformance, setPropertyPerformance] = useState<
		PropertyPerformance[]
	>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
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

	const [currentRevenue, setCurrentRevenue] = useState(0);
	const [lastMonthRevenue, setLastMonthRevenue] = useState(0);

	useEffect(() => {
		const fetchAllOwnerProperties = async () => {
			setLoading(true);
			setError("");
			try {
				const ownersRes = await api.get("/admin/properties");
				const owners = Array.isArray(ownersRes.data) ? ownersRes.data : [];
				const result: any[] = [];
				for (const owner of owners) {
					try {
						const propsRes = await api.get(`/admin/properties`);
						const props = Array.isArray(propsRes.data) ? propsRes.data : [];
						for (const p of props) {
							const totalUnits =
								p.totalUnits ?? (Array.isArray(p.units) ? p.units.length : 0);
							const occupiedUnits = Array.isArray(p.tenants)
								? p.tenants.length
								: 0;
							const monthlyRevenue =
								occupiedUnits * Number(p.pricePerUnit || 0) || 0;
							result.push({
								id: p.id,
								name: p.name,
								address: [p.address, p.city].filter(Boolean).join(", "),
								totalUnits,
								occupiedUnits,
								monthlyRevenue,
								owner:
									`${owner.firstname ?? ""} ${owner.lastname ?? ""}`.trim() ||
									owner.email,
								status: p.status || "active",
								image: p.images || ["/placeholder.svg"],
							});
						}
					} catch {}
				}
				setProperties(result);
				console.log("Properties loaded:", result);
			} catch (e: any) {
				setError(e?.response?.data?.message || "Failed to load properties");
			} finally {
				setLoading(false);
			}
		};
		fetchAllOwnerProperties();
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
			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Lease[]>("admin/leases", {
					headers: { Authorization: `Bearer ${token}` },
				});
				setLeases(response.data || []);
				setError(null);
			} catch (err: any) {
				setError(err.response?.data?.message || "Failed to fetch leases");
				console.error(err);
				setLeases([]);
			} finally {
				setLoading(false);
			}
		};

		fetchLeases();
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

	let occupancyPercent = 0;

	if (propertyPerformance.length > 0) {
		const propertyName = propertyPerformance[0].property;
		const matchedProperty = properties.find((p) => p.name === propertyName);

		if (matchedProperty && Array.isArray(matchedProperty.units)) {
			const occupiedUnits = matchedProperty.units.filter(
				(u) => u.status.toLowerCase() === "occupied"
			).length;
			occupancyPercent = Math.round(
				(occupiedUnits / matchedProperty.totalUnits) * 100
			);
		}
	}

	const totalProperties = propertyPerformance.length;
	const occupancyValues = propertyPerformance.map((property) => {
		const matched = properties.find((p) => p.name === property.property);
		const occupied =
			matched?.units?.filter((u) => u.status?.toLowerCase() === "occupied")
				.length ?? 0;
		const total = matched?.totalUnits ?? 0;
		return total > 0 ? Math.round((occupied / total) * 100) : 0;
	});

	const avgOccupancy =
		occupancyValues.length > 0
			? Math.round(
					occupancyValues.reduce((sum, val) => sum + val, 0) /
						occupancyValues.length
			  )
			: 0;

	const totalUnits = properties.reduce(
		(sum, property) => sum + (property.totalUnits || 0),
		0
	);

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

	return (
		<DashboardLayout>
			<div className="space-y-6 p-4 sm:p-6 bg-gray-50 min-h-screen">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							ሪፖርቶች እና ትንታኔዎች / Reports & Analytics
						</h1>
						<p className="text-sm text-gray-500">
							የንብረት አፈጻጸም እና የገንዘብ ሪፖርቶች / Property performance and financial
							reports
						</p>
					</div>
					<div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
						<Button
							variant="outline"
							className="w-full sm:w-auto border-gray-300 hover:bg-gray-100 text-gray-700"
						>
							<Download className="h-4 w-4 mr-2" />
							ወደ PDF ላክ / Export PDF
						</Button>
						<Button
							variant="outline"
							className="w-full sm:w-auto border-gray-300 hover:bg-gray-100 text-gray-700 mt-2 sm:mt-0"
						>
							<Download className="h-4 w-4 mr-2" />
							ወደ Excel ላክ / Export Excel
						</Button>
					</div>
				</div>

				{/* Filters */}
				<div className="flex flex-col sm:flex-row gap-4">
					<Select value={reportType} onValueChange={setReportType}>
						<SelectTrigger className="w-full sm:w-48 border-gray-300 text-sm">
							<SelectValue placeholder="የሪፖርት አይነት / Report Type" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="revenue">የገቢ ሪፖርት / Revenue Report</SelectItem>
							<SelectItem value="occupancy">
								የመኖሪያ ሪፖርት / Occupancy Report
							</SelectItem>
							<SelectItem value="maintenance">
								የጥገና ሪፖርት / Maintenance Report
							</SelectItem>
							<SelectItem value="payments">
								የክፍያ ሪፖርት / Payment Report
							</SelectItem>
						</SelectContent>
					</Select>

					<Select value={propertyFilter} onValueChange={setPropertyFilter}>
						<SelectTrigger className="w-full sm:w-48 border-gray-300 text-sm">
							<SelectValue placeholder="Select Property" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">ሁሉም ንብረቶች / All Properties</SelectItem>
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
						placeholder="ቀን ክልል ይምረጡ / Select date range"
					/>
				</div>

				{/* Summary Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
					<Card className="border-gray-200 shadow-sm">
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<DollarSign className="h-6 w-6 text-emerald-600" />
								<div>
									<p className="text-lg font-semibold text-gray-900">
										{totalRevenue.toLocaleString()} ETB
									</p>
									<p className="text-xs text-gray-600">
										ጠቅላላ ገቢ / Total Revenue
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border-gray-200 shadow-sm">
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<Building className="h-6 w-6 text-blue-600" />
								<div>
									<p className="text-lg font-semibold text-gray-900">
										{totalProperties}
									</p>
									<p className="text-xs text-gray-600">
										ጠቅላላ ንብረቶች / Total Properties
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border-gray-200 shadow-sm">
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<Users className="h-6 w-6 text-purple-600" />
								<div>
									<p className="text-lg font-semibold text-gray-900">
										{totalUnits}
									</p>
									<p className="text-xs text-gray-600">
										ጠቅላላ ክፍሎች / Total Units
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border-gray-200 shadow-sm">
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<TrendingUp className="h-6 w-6 text-orange-600" />
								<div>
									<p className="text-lg font-semibold text-gray-900">
										{formattedGrowth}
									</p>
									<p className="text-xs text-gray-600">
										የዕድገት መጠን / Growth Rate
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
					{/* Revenue Chart */}
					<Card className="border-gray-200 shadow-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-lg text-gray-900">
								<BarChart3 className="h-5 w-5 text-emerald-600" />
								<span>ወርሃዊ የገቢ ትንታኔ / Monthly Revenue Analysis</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-500">
								የባለፉት 6 ወራት የገቢ አፈጻጸም / Revenue performance for the last 6
								months
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							<div className="space-y-4">
								{propertyPerformance.length > 0 ? (
									propertyPerformance
										.filter((item) =>
											leases.some(
												(lease) => lease.property.name === item.property
											)
										)
										.map((item, index) => {
											const target = totalPricePerUnit;
											const relatedLease = leases.find(
												(lease) => lease.property.name === item.property
											);

											return (
												<div key={index} className="space-y-2">
													<div className="flex items-center justify-between">
														<span className="text-sm font-medium text-gray-700">
															<div>
																{relatedLease
																	? new Date(
																			relatedLease.startDate
																	  ).toLocaleString("default", {
																			month: "long",
																			year: "numeric",
																	  })
																	: "No Lease Date"}
															</div>
															<div className="text-xs text-gray-500">
																{item.property}
															</div>
														</span>
														<div className="flex items-center space-x-2">
															<span className="text-sm text-gray-600">
																{item.revenue.toLocaleString()} ETB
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
														className="h-2 bg-gray-200"
													/>
												</div>
											);
										})
								) : (
									<p className="text-sm text-gray-600">
										No revenue data available.
									</p>
								)}
							</div>
						</CardContent>
					</Card>

					{/* Property Performance */}
					<Card className="border-gray-200 shadow-sm">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-lg text-gray-900">
								<Building className="h-5 w-5 text-blue-600" />
								<span>የንብረት አፈጻጸም / Property Performance</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-500">
								የእያንዳንዱ ንብረት መኖሪያ እና ገቢ / Occupancy and revenue by property
							</CardDescription>
						</CardHeader>
						<CardContent className="p-4">
							<div className="space-y-6">
								{propertyPerformance.length > 0 ? (
									propertyPerformance.map((property, index) => {
										const matchedProperty = properties.find(
											(p) =>
												p.name.trim().toLowerCase() ===
												property.property.trim().toLowerCase()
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
											<div key={index} className="space-y-3">
												<div className="flex items-center justify-between">
													<div className="flex items-center space-x-3">
														<MapPin className="h-4 w-4 text-gray-400" />
														<span className="text-sm font-semibold text-gray-900">
															{property.property}
															<p className="text-xs text-gray-500">
																{occupiedUnits} / {totalUnits} units
															</p>
														</span>
														{property.trend === "up" && (
															<ArrowUpRight className="h-4 w-4 text-emerald-500" />
														)}
														{property.trend === "down" && (
															<ArrowDownRight className="h-4 w-4 text-red-500" />
														)}
													</div>
													<div className="flex items-center space-x-2">
														<span className="text-sm text-gray-600 font-medium">
															{property.revenue.toLocaleString()} ETB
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
									<p className="text-sm text-gray-600">
										No property performance data available.
									</p>
								)}
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Additional Reports */}
				<Card className="border-gray-200 shadow-sm">
					<CardHeader>
						<CardTitle className="text-lg text-gray-900">
							ተጨማሪ ሪፖርቶች / Additional Reports
						</CardTitle>
						<CardDescription className="text-sm text-gray-500">
							ሌሎች የሚገኙ ሪፖርቶች እና ትንታኔዎች / Other available reports and analytics
						</CardDescription>
					</CardHeader>
					<CardContent className="p-4">
						<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
							<Button
								variant="outline"
								className="h-16 flex flex-col items-center space-y-2 border-gray-300 hover:bg-gray-100 text-gray-700"
							>
								<Link
									href="/dashboard/admin/reports/payment-report"
									className="flex flex-col items-center space-y-1"
								>
									<FileText className="h-5 w-5 text-blue-600" />
									<span className="text-sm">የክፍያ ሪፖርት / Payment Report</span>
								</Link>
							</Button>
							<Button
								variant="outline"
								className="h-16 flex flex-col items-center space-y-2 border-gray-300 hover:bg-gray-100 text-gray-700"
							>
								<Link
									href="/dashboard/admin/reports/tenant-report"
									className="flex flex-col items-center space-y-1"
								>
									<Users className="h-5 w-5 text-emerald-600" />
									<span className="text-sm">የተከራይ ሪፖርት / Tenant Report</span>
								</Link>
							</Button>
							<Button
								variant="outline"
								className="h-16 flex flex-col items-center space-y-2 border-gray-300 hover:bg-gray-100 text-gray-700"
							>
								<Link
									href="/dashboard/admin/maintenance"
									className="flex flex-col items-center space-y-1"
								>
									<Users className="h-5 w-5 text-emerald-600" />
									<span className="text-sm">
										የጥገና ሪፖርት / Maintenance Report
									</span>
								</Link>
							</Button>
						</div>
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
