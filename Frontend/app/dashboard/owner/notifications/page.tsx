"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import {
	Bell,
	CheckCircle,
	Clock,
	AlertCircle,
	Mail,
	MessageSquare,
	Search,
	Filter,
	Eye,
} from "lucide-react";
import { useParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import api from "@/lib/api";

import { Badge } from "@/components/ui/badge";

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import DashboardLayout from "@/components/dashboard-layout";

interface Notification {
	id: string;
	title: string;
	message: string;
	type: string;
	status: string;
	priority: string;
	date: string;
}

export default function OwnerNotificationsPage() {
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const [searchTerm, setSearchTerm] = useState("");
	const [filterType, setFilterType] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");
	const { ownerId } = useParams();

	useEffect(() => {
		async function fetchNotifications() {
			setLoading(true);
			setError(null);

			try {
				const [paymentsRes, leasesRes, maintenanceRes] = await Promise.all([
					api.get<any[]>("/owner/payments"),
					api.get<any[]>("/owner/leases"),
					api.get<any[]>("/owner/maintenance"),
				]);

				let invoices: Notification[] = [];
				try {
					const invoicesRes = await api.get<any[]>("/owner/invoices");
					invoices = invoicesRes.data.map((inv) => ({
						id: `INV-${inv.id}`,
						title: `Invoice ${inv.status === "paid" ? "Paid" : "Sent"}`,
						message: `Invoice of ${inv.amount.toLocaleString()} ETB for tenant ID ${
							inv.tenantId
						} has been ${inv.status}.`,
						type: "invoice",
						status: inv.status === "paid" ? "read" : "unread",
						date: inv.createdAt || new Date().toISOString(),
						priority: inv.status === "paid" ? "normal" : "high",
						recipient: `tenant-${inv.tenantId}`,
						method: "system",
						sentDate: inv.createdAt || new Date().toISOString(),
					}));
				} catch (invErr: any) {
					if (invErr.response?.status !== 404) {
						throw invErr;
					}
					console.warn("No invoices found — continuing without invoices.");
				}

				const payments: Notification[] = paymentsRes.data.map((p) => ({
					id: `PAY-${p.id}`,
					title: `Payment ${p.status === "paid" ? "Received" : "Pending"}`,
					message:
						p.status === "paid"
							? `You received a payment of ${p.amount.toLocaleString()} ETB from tenant ${
									p.tenantId
							  }.`
							: `Payment of ${p.amount.toLocaleString()} ETB from tenant ${
									p.tenantId
							  } is pending.`,
					type: "payment",
					status: p.status === "paid" ? "read" : "unread",
					date: p.createdAt || new Date().toISOString(),
					priority: p.status === "paid" ? "normal" : "high",
					recipient: `owner-${p.ownerId}`,
					method: "system",
					sentDate: p.createdAt || new Date().toISOString(),
				}));

				const leases: Notification[] = leasesRes.data.map((l) => ({
					id: `LSE-${l.id}`,
					title: `Lease Agreement`,
					message: `Tenant ${l.tenantId} lease is active until ${new Date(
						l.endDate
					).toLocaleDateString()}.`,
					type: "lease",
					status: "unread",
					date: l.updatedAt || new Date().toISOString(),
					priority: "normal",
					recipient: `owner-${l.ownerId}`,
					method: "system",
					sentDate: l.updatedAt || new Date().toISOString(),
				}));

				const maintenance: Notification[] = maintenanceRes.data.map((m) => ({
					id: `MTN-${m.id}`,
					title: `Maintenance Request - ${m.status}`,
					message:
						m.status === "completed"
							? `Maintenance '${m.title}' for unit ${
									m.unitId || m.propertyId
							  } has been completed.`
							: `New maintenance request '${m.title}' from tenant ${
									m.tenant?.id || m.tenantId
							  }.`,
					type: "maintenance",
					status: m.status === "completed" ? "read" : "unread",
					date: m.updatedAt || m.createdAt || new Date().toISOString(),
					priority: m.priority || "normal",
					recipient: `owner-${m.ownerId || m.property?.owner?.id}`,
					method: "system",
					sentDate: m.updatedAt || m.createdAt || new Date().toISOString(),
				}));

				const all: Notification[] = [
					...payments,
					...leases,
					...maintenance,
					...invoices,
				].sort(
					(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
				);

				setNotifications(all);
			} catch (err: any) {
				console.error("Owner notification fetch error:", err);
				setError(
					err.response?.data?.message || "Failed to load owner notifications."
				);
			} finally {
				setLoading(false);
			}
		}

		fetchNotifications();
	}, []);

	const filteredNotifications = notifications.filter((notification) => {
		const matchesSearch =
			notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			notification.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
			notification.id.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesType =
			filterType === "all" || notification.type === filterType;
		const matchesStatus =
			filterStatus === "all" || notification.status === filterStatus;
		return matchesSearch && matchesType && matchesStatus;
	});

	const getStatusColor = (status: string) => {
		switch (status.toLowerCase()) {
			case "read":
				return "bg-gray-100 text-gray-800";
			case "unread":
				return "bg-blue-100 text-blue-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getTypeColor = (type: string) => {
		switch (type.toLowerCase()) {
			case "payment":
				return "bg-emerald-100 text-emerald-800";
			case "maintenance":
				return "bg-orange-100 text-orange-800";
			case "lease":
				return "bg-purple-100 text-purple-800";
			case "application":
				return "bg-blue-100 text-blue-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getPriorityColor = (priority: string) => {
		switch (priority.toLowerCase()) {
			case "high":
				return "bg-red-100 text-red-800";
			case "normal":
				return "bg-gray-100 text-gray-800";
			case "low":
				return "bg-green-100 text-green-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getTypeIcon = (type: string) => {
		switch (type.toLowerCase()) {
			case "payment":
				return CheckCircle;
			case "maintenance":
				return AlertCircle;
			case "lease":
				return Clock;
			case "application":
				return Mail;
			default:
				return Bell;
		}
	};

	const unreadCount = filteredNotifications.filter(
		(n) => n.status === "unread"
	).length;
	const highPriorityCount = filteredNotifications.filter(
		(n) => n.priority.toLowerCase() === "high"
	).length;

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Bell className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading notifications...</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Bell className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Notifications
						</h1>
						<p className="text-sm text-gray-600">
							Stay updated with important alerts and messages about your
							properties
						</p>
						<p className="text-xs text-gray-500">
							Monitor payments, maintenance, lease renewals, and tenant
							communications
						</p>
					</div>
					<Button
						variant="outline"
						className="border-emerald-300 hover:bg-emerald-50 text-sm"
					>
						<MessageSquare className="h-4 w-4 mr-2" />
						Mark All as Read
					</Button>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										Total Notifications
									</p>
									<p className="text-base font-semibold text-gray-900">
										{filteredNotifications.length}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-blue-50">
									<Bell className="h-6 w-6 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>

					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">Unread</p>
									<p className="text-base font-semibold text-gray-900">
										{unreadCount}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-emerald-50">
									<Mail className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>

					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">
										High Priority
									</p>
									<p className="text-base font-semibold text-gray-900">
										{highPriorityCount}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-red-50">
									<AlertCircle className="h-6 w-6 text-red-600" />
								</div>
							</div>
						</CardContent>
					</Card>

					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-sm font-medium text-gray-500">This Week</p>
									<p className="text-base font-semibold text-gray-900">
										{filteredNotifications.length}
									</p>
								</div>
								<div className="p-2 rounded-lg bg-purple-50">
									<Clock className="h-6 w-6 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="space-y-4">
					<div className="relative">
						<Search className="absolute left-2 top-2 h-4 w-4 text-gray-400" />
						<Input
							type="search"
							placeholder="Search by title, message, or ID..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="pl-8 w-full"
						/>
					</div>
					<div className="flex flex-col sm:flex-row gap-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-emerald-300 hover:bg-emerald-50 text-sm w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-2" />
									Type:{" "}
									{filterType.charAt(0).toUpperCase() + filterType.slice(1)}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
								<DropdownMenuSeparator />
								{["all", "payment", "maintenance", "lease", "application"].map(
									(type) => (
										<DropdownMenuItem
											key={type}
											onClick={() => setFilterType(type)}
										>
											{type.charAt(0).toUpperCase() + type.slice(1)}
										</DropdownMenuItem>
									)
								)}
							</DropdownMenuContent>
						</DropdownMenu>

						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-emerald-300 hover:bg-emerald-50 text-sm w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-2" />
									Status:{" "}
									{filterStatus.charAt(0).toUpperCase() + filterStatus.slice(1)}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								{["all", "read", "unread"].map((status) => (
									<DropdownMenuItem
										key={status}
										onClick={() => setFilterStatus(status)}
									>
										{status.charAt(0).toUpperCase() + status.slice(1)}
									</DropdownMenuItem>
								))}
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Notifications List */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base">Your Notifications</CardTitle>
						<CardDescription>
							All notifications and alerts related to your tenancy
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<div className="space-y-4">
							{filteredNotifications.map((notification) => {
								const TypeIcon = getTypeIcon(notification.type);
								return (
									<div
										key={notification.id}
										className={`flex items-start space-x-3 p-3 rounded-lg ${
											notification.status === "unread"
												? "bg-blue-50 border border-blue-200"
												: "bg-white border border-gray-100 hover:bg-gray-50"
										}`}
									>
										<div className="flex-shrink-0 mt-1">
											<div
												className={`p-2 rounded-lg ${
													notification.status === "unread"
														? "bg-blue-100"
														: "bg-gray-100"
												}`}
											>
												<TypeIcon
													className={`h-5 w-5 ${
														notification.status === "unread"
															? "text-blue-600"
															: "text-gray-600"
													}`}
												/>
											</div>
										</div>
										<div className="flex-1 min-w-0">
											<div className="flex items-start justify-between mb-1">
												<h3
													className={`text-sm font-semibold ${
														notification.status === "unread"
															? "text-gray-900"
															: "text-gray-700"
													} truncate max-w-[70%]`}
												>
													{notification.title}
												</h3>
												<div className="flex items-center space-x-1">
													<Badge className={getTypeColor(notification.type)}>
														{notification.type}
													</Badge>
													<Badge
														className={getPriorityColor(notification.priority)}
													>
														{notification.priority}
													</Badge>
													<Badge
														className={getStatusColor(notification.status)}
													>
														{notification.status}
													</Badge>
												</div>
											</div>
											<p className="text-xs text-gray-600 mb-1 line-clamp-2">
												{notification.message}
											</p>
											<div className="flex items-center justify-between text-xs">
												<p className="text-gray-500">
													{new Date(notification.date).toLocaleString()}
												</p>
												<Button
													variant="ghost"
													size="sm"
													className="text-blue-600 hover:text-blue-700"
												>
													<Eye className="h-4 w-4 mr-1" />
													View Details
												</Button>
											</div>
										</div>
									</div>
								);
							})}
						</div>
					</CardContent>
				</Card>

				{/* Empty State */}
				{filteredNotifications.length === 0 && (
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3 text-center">
							<Bell className="h-8 w-8 text-gray-400 mx-auto mb-2" />
							<h3 className="text-base font-medium text-gray-900 mb-1">
								No notifications found
							</h3>
							<p className="text-sm text-gray-600">
								{searchTerm || filterType !== "all" || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "You're all caught up! No new notifications."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
