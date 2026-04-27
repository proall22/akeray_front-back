"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Download,
	Building,
	Calendar,
	TrendingUp,
	Clock,
	Bell,
	ArrowLeft,
	AlertTriangle,
	Eye,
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
import { format, addDays, parseISO } from "date-fns";
import { DatePickerWithRange } from "@/components/ui/date-range-picker";
import { useParams } from "next/navigation";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "../../../../../lib/api";
import { UserIcon } from "@heroicons/react/24/solid";

interface Lease {
	id: number;
	tenant: {
		id: string;
		profileImage?: string;
		firstname?: string;
		lastname?: string;
	};
	property: { id: number; name: string };
	unit: { name: string; id?: number; monthlyRent?: number };
	startDate: string;
	endDate: string;
	rentAmount: number;
	monthlyRent?: number;
	status: LeaseStatus;
}

interface Property {
	id: string;
	name: string;
	units: Unit[];
	totalUnits: number;
	myproPertiesCount: number;
}

interface Unit {
	id: string;
	monthlyRent: number;
	status: "occupied" | "vacant";
}

type LeaseStatus = "active" | "pending" | "terminated" | "expired" | "expiring";

interface RenewalItem {
	month: string;
	renewed: number;
	expired: number;
	rate: number;
}

const renewalHistory: RenewalItem[] = [
	{ month: "August 2025", renewed: 12, expired: 3, rate: 80 },
	{ month: "July 2025", renewed: 7, expired: 5, rate: 58 },
	{ month: "June 2025", renewed: 15, expired: 0, rate: 100 },
];

export default function LeaseReportPage() {
	const [searchTerm, setSearchTerm] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [leases, setLeases] = useState<Lease[]>([]);
	const [properties, setProperties] = useState<Property[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const today = new Date();

	const activeLeasesCount = leases.filter((lease) => {
		if (!lease.startDate || !lease.endDate) return false;
		const start = new Date(lease.startDate);
		const end = new Date(lease.endDate);
		return start <= today && today <= end;
	}).length;

	const params = useParams();
	const ownerId = params.ownerId;

	useEffect(() => {
		const fetchLeases = async () => {
			try {
				setLoading(true);
				const response = await api.get<Lease[]>("/owner/leases");
				setLeases(response.data);
			} catch (err: any) {
				console.error(err);
				setError(err.response?.data?.message || "Failed to fetch leases");
				setLeases([]);
			} finally {
				setLoading(false);
			}
		};
		fetchLeases();
	}, []);

	useEffect(() => {
		const fetchProperties = async () => {
			try {
				setLoading(true);
				const response = await api.get<Property[]>("/owner/properties");
				setProperties(response.data);
			} catch (err: any) {
				console.error(err);
				setError(err.response?.data?.message || "Failed to fetch properties");
			} finally {
				setLoading(false);
			}
		};
		fetchProperties();
	}, []);

	function getStatusColor(status: LeaseStatus): string {
		switch (status) {
			case "active":
				return "bg-green-100 text-green-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "expired":
				return "bg-red-100 text-red-800";
			case "terminated":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-200 text-gray-600";
		}
	}

	const getStatusLabel = (status: string) => {
		switch (status) {
			case "active":
				return "Active";
			case "expiring":
				return "Expiring Soon";
			case "expired":
				return "Expired";
			case "terminated":
				return "Terminated";
			default:
				return status;
		}
	};

	const filteredLeases = leases.filter((lease) => {
		const matchesSearch =
			!searchTerm || lease.id.toString().includes(searchTerm);
		const matchesStatus =
			filterStatus === "all" || lease.status === filterStatus;
		return matchesSearch && matchesStatus;
	});

	const activeLeases = filteredLeases.filter(
		(l) => l.status === "active"
	).length;
	const expiringLeases = filteredLeases.filter(
		(l) => l.status === "expiring"
	).length;
	const totalRevenue = filteredLeases.reduce(
		(sum, lease) => sum + (lease.monthlyRent || lease.rentAmount || 0),
		0
	);

	const getExpiryPeriod = (days: number) => {
		if (days <= 7) return "Expiring in 0–7 days";
		if (days <= 30) return "Expiring in 8–30 days";
		return "Expiring in 30+ days";
	};

	const expiryTimelineMap: Record<string, { count: number; leases: string[] }> =
		{};

	leases.forEach((lease) => {
		if (!lease.endDate) return;
		const daysUntilExpiry = Math.ceil(
			(new Date(lease.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
		);
		const period = getExpiryPeriod(daysUntilExpiry);
		if (!expiryTimelineMap[period]) {
			expiryTimelineMap[period] = { count: 0, leases: [] };
		}
		const tenantName = `${lease.tenant?.firstname ?? ""} ${
			lease.tenant?.lastname ?? ""
		}`.trim();
		expiryTimelineMap[period].count += 1;
		expiryTimelineMap[period].leases.push(
			`${tenantName} (in ${daysUntilExpiry} days)`
		);
	});

	const expiryTimeline = Object.entries(expiryTimelineMap).map(
		([period, data]) => ({
			period,
			count: data.count,
			leases: data.leases,
		})
	);

	const [dateRange, setDateRange] = useState<any>(null);
	const [propertyFilter, setPropertyFilter] = useState("all");

	const getDaysRemainingColor = (days: number) => {
		if (days <= 30) return "text-red-600";
		if (days <= 90) return "text-yellow-600";
		return "text-emerald-600";
	};

	return (
		<DashboardLayout>
			{loading ? (
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Clock className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading lease report...</p>
				</div>
			) : error ? (
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<AlertTriangle className="h-12 w-12 text-red-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			) : (
				<div className="space-y-4 p-4">
					{/* Header */}
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-gray-50"
								asChild
							>
								<Link href="/dashboard/owner/reports">
									<ArrowLeft className="h-4 w-4 mr-2" />
									Back to Reports
								</Link>
							</Button>
						</div>
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Lease Report
							</h1>
							<p className="text-sm text-gray-600">
								Comprehensive analysis of lease agreements and renewals
							</p>
							<p className="text-xs text-gray-500">
								Monitor lease expiry dates, renewal rates, and tenant retention
							</p>
						</div>
						<div className="flex space-x-2">
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-gray-50"
							>
								<Download className="h-4 w-4 mr-2" />
								Export PDF
							</Button>
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-gray-50"
							>
								<Download className="h-4 w-4 mr-2" />
								Export Excel
							</Button>
						</div>
					</div>

					{/* Filters */}
					<div className="flex flex-col sm:flex-row gap-4">
						<Select value={propertyFilter} onValueChange={setPropertyFilter}>
							<SelectTrigger className="w-48">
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
						<Select value={filterStatus} onValueChange={setFilterStatus}>
							<SelectTrigger className="w-48">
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
						/>
					</div>

					{/* Stats Cards */}
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
						<Card className="border border-emerald-200 hover:shadow-md transition-shadow duration-200">
							<CardContent className="p-3">
								<div className="flex items-center justify-between">
									<div className="space-y-1">
										<p className="text-sm font-medium text-gray-600">
											Active Leases
										</p>
										<p className="text-lg font-semibold text-gray-900 truncate max-w-[100px] sm:max-w-[150px]">
											{activeLeasesCount}
										</p>
									</div>
									<div className="w-8 h-8 bg-emerald-50 flex items-center justify-center">
										<FileText className="h-4 w-4 text-emerald-600" />
									</div>
								</div>
							</CardContent>
						</Card>
						<Card className="border border-yellow-200 hover:shadow-md transition-shadow duration-200">
							<CardContent className="p-3">
								<div className="flex items-center justify-between">
									<div className="space-y-1">
										<p className="text-sm font-medium text-gray-600">
											Expiring Soon
										</p>
										<p className="text-lg font-semibold text-gray-900 truncate max-w-[100px] sm:max-w-[150px]">
											{expiringLeases}
										</p>
									</div>
									<div className="w-8 h-8 bg-yellow-50 flex items-center justify-center">
										<Clock className="h-4 w-4 text-yellow-600" />
									</div>
								</div>
							</CardContent>
						</Card>
						<Card className="border border-blue-200 hover:shadow-md transition-shadow duration-200">
							<CardContent className="p-3">
								<div className="flex items-center justify-between">
									<div className="space-y-1">
										<p className="text-sm font-medium text-gray-600">
											Monthly Revenue
										</p>
										<p className="text-lg font-semibold text-gray-900 truncate max-w-[100px] sm:max-w-[150px]">
											{totalRevenue.toLocaleString()} ETB
										</p>
									</div>
									<div className="w-8 h-8 bg-blue-50 flex items-center justify-center">
										<Building className="h-4 w-4 text-blue-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>

					<div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
						{/* Lease Expiry Timeline */}
						<Card className="border border-emerald-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-semibold flex items-center space-x-2">
									{expiryTimeline.some((p) => p.count > 0) ? (
										<Bell className="h-4 w-4 text-yellow-500" />
									) : (
										<Calendar className="h-4 w-4 text-emerald-600" />
									)}
									<span>Lease Expiry Timeline</span>
								</CardTitle>
								<CardDescription className="text-sm text-gray-600">
									Upcoming lease expirations and renewal opportunities
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-4">
									{expiryTimeline.map((period, index) => (
										<div
											key={index}
											className={`relative rounded-xl border p-3 shadow-sm transition-all duration-300 group
                        ${
													period.count > 0
														? "border-yellow-300 bg-yellow-50 hover:bg-yellow-100"
														: "border-emerald-300 bg-emerald-50 hover:bg-emerald-100"
												}`}
										>
											<div
												className={`absolute top-0 left-0 h-full w-1 rounded-l-xl ${
													period.count > 0 ? "bg-yellow-400" : "bg-emerald-400"
												}`}
											></div>
											<div className="flex justify-between items-start">
												<div>
													<h3 className="text-sm font-semibold text-gray-900 truncate max-w-[100px] sm:max-w-[150px]">
														{period.period}
													</h3>
													<p className="text-xs text-gray-600 mt-1 truncate max-w-[80px] sm:max-w-[120px]">
														{period.count > 0
															? `${period.count} lease${
																	period.count > 1 ? "s" : ""
															  } expiring soon`
															: "No leases expiring in this period"}
													</p>
												</div>
												<Badge
													className={`h-6 px-3 rounded-full font-medium text-xs mt-1
                            ${
															period.count > 0
																? "bg-yellow-200 text-yellow-800"
																: "bg-emerald-200 text-emerald-800"
														}`}
												>
													{period.count}
												</Badge>
											</div>
											{period.leases.length > 0 && (
												<div className="mt-2 space-y-1">
													{period.leases.map((lease, i) => (
														<div
															key={i}
															className="flex items-start gap-1 text-sm text-gray-700 hover:text-gray-900 transition"
														>
															<span className="mt-0.5 text-lg leading-none text-gray-400">
																•
															</span>
															<span className="truncate max-w-[80px] sm:max-w-[120px]">
																{lease}
															</span>
														</div>
													))}
												</div>
											)}
										</div>
									))}
								</div>
							</CardContent>
						</Card>

						{/* Renewal Rate Trends */}
						<Card className="border border-blue-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="text-base font-semibold flex items-center space-x-2">
									<TrendingUp className="h-4 w-4 text-blue-600" />
									<span>Renewal Rate Trends</span>
								</CardTitle>
								<CardDescription className="text-sm text-gray-600">
									Historical lease renewal performance
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="space-y-4">
									{renewalHistory.map((item, index) => (
										<div key={index} className="space-y-2">
											<div className="flex items-center justify-between">
												<span className="text-sm font-medium truncate max-w-[100px] sm:max-w-[150px]">
													{item.month}
												</span>
												<div className="flex items-center space-x-2">
													<span className="text-sm text-gray-600 truncate max-w-[80px] sm:max-w-[120px]">
														{item.renewed} renewed, {item.expired} expired
													</span>
													<Badge
														className={
															item.rate >= 80
																? "bg-emerald-100 text-emerald-800"
																: item.rate >= 60
																? "bg-yellow-100 text-yellow-800"
																: "bg-red-100 text-red-800"
														}
													>
														{item.rate}%
													</Badge>
												</div>
											</div>
											<Progress value={item.rate} className="h-2 bg-gray-200" />
										</div>
									))}
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Detailed Lease Table */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="text-base font-semibold">
								Lease Records
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								Complete list of all your rental leases and their current status
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Lease ID</TableHead>
										<TableHead>Tenant</TableHead>
										<TableHead>Property & Unit</TableHead>
										<TableHead>Start Date</TableHead>
										<TableHead>Monthly Rent</TableHead>
										<TableHead>Expiring Date</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredLeases.map((lease) => {
										const days = Math.ceil(
											(new Date(lease.endDate).getTime() - Date.now()) /
												(1000 * 60 * 60 * 24)
										);
										const isExpired = days < 0;
										return (
											<TableRow key={lease.id} className="hover:bg-gray-50">
												<TableCell>
													<span className="font-mono text-sm font-medium truncate max-w-[80px] sm:max-w-[120px]">
														LSE-ID: {lease.id}
													</span>
												</TableCell>
												<TableCell>
													<div className="flex items-center space-x-2">
														<Avatar className="h-8 w-8">
															<AvatarImage src={lease.tenant?.profileImage} />
															<AvatarFallback>
																<UserIcon className="w-6 h-6 text-gray-400" />
															</AvatarFallback>
														</Avatar>
														<div>
															<span className="font-medium text-sm text-gray-900 truncate max-w-[80px] sm:max-w-[120px]">
																{`${lease.tenant?.firstname ?? ""} ${
																	lease.tenant?.lastname ?? ""
																}`}
															</span>
															<br />
															<span className="text-xs text-gray-500 truncate max-w-[60px] sm:max-w[100px]">
																ID: {lease.tenant?.id ?? "?"}
															</span>
														</div>
													</div>
												</TableCell>
												<TableCell>
													<div className="text-sm space-y-1">
														<p className="truncate max-w-[80px] sm:max-w-[120px]">
															<span className="text-gray-900 font-medium">
																{lease.property?.name ?? "N/A"}
															</span>{" "}
															<span className="text-xs text-gray-500">
																(ID: {lease.property?.id ?? "N/A"})
															</span>
														</p>
														<p className="truncate max-w-[80px] sm:max-w-[120px]">
															<span className="font-semibold text-gray-700">
																Unit:
															</span>{" "}
															<span className="text-xs text-gray-500">
																ID: {lease.unit?.id ?? "Standalone Home"}
															</span>
														</p>
													</div>
												</TableCell>
												<TableCell>
													<div className="flex items-center space-x-2">
														<Calendar className="h-3 w-3 text-gray-400" />
														<span className="text-sm truncate max-w-[80px] sm:max-w-[120px]">
															{new Date(lease.startDate).toLocaleDateString()}
														</span>
													</div>
												</TableCell>
												<TableCell>
													<span className="inline-block bg-emerald-50 text-emerald-700 font-semibold px-2 py-1 rounded-md text-sm truncate max-w-[80px] sm:max-w-[120px]">
														{(
															lease.unit?.monthlyRent ??
															lease.rentAmount ??
															0
														).toLocaleString()}{" "}
														ETB
													</span>
												</TableCell>
												<TableCell>
													<div className="flex flex-col space-y-1">
														<span className="font-medium text-gray-800 truncate max-w-[80px] sm:max-w-[120px]">
															{format(new Date(lease.endDate), "dd/MM/yyyy")}
														</span>
														<span
															className={`inline-block w-fit px-2 py-0.5 rounded-md text-xs font-semibold ${
																isExpired
																	? "bg-gray-100 text-gray-500"
																	: "bg-red-100 text-yellow-600"
															}`}
														>
															{isExpired
																? `${Math.abs(days)} day${
																		Math.abs(days) !== 1 ? "s" : ""
																  } ago`
																: `${days} day${days !== 1 ? "s" : ""} left`}
														</span>
													</div>
												</TableCell>
												<TableCell>
													<Badge
														className={getStatusColor(lease.status ?? "active")}
													>
														{getStatusLabel(lease.status ?? "active")}
													</Badge>
												</TableCell>
												<TableCell className="text-right">
													<div className="flex items-center justify-end space-x-2">
														<Button variant="ghost" size="sm" asChild>
															<Link
																href={`/dashboard/owner/leases/${lease.id}`}
															>
																<Eye className="h-4 w-4" />
															</Link>
														</Button>
														<Button variant="ghost" size="sm">
															<Download className="h-4 w-4" />
														</Button>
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
			)}
		</DashboardLayout>
	);
}
