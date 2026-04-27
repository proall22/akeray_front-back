"use client";

import React, { useState, useEffect } from "react";
import {
	Bell,
	CreditCard,
	FileText,
	Wrench,
	Search,
	Filter,
	Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";
import {
	DropdownMenu,
	DropdownMenuTrigger,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useParams } from "next/navigation";

type Priority = "high" | "normal" | "low";
type Status = "read" | "unread";
type NotificationType = "payment" | "maintenance" | "lease";

interface Notification {
	id: string;
	title: string;
	message: string;
	type: NotificationType;
	status: Status;
	date: string;
	priority: Priority;
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

function getStatusColor(status: string) {
	switch (status) {
		case "read":
			return "bg-gray-100 text-gray-800";
		case "unread":
			return "bg-blue-100 text-blue-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

function getTypeColor(type: string) {
	switch (type) {
		case "payment":
			return "bg-emerald-100 text-emerald-800";
		case "maintenance":
			return "bg-orange-100 text-orange-800";
		case "lease":
			return "bg-purple-100 text-purple-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

function getPriorityColor(priority: string) {
	switch (priority) {
		case "high":
			return "bg-red-100 text-red-800";
		case "normal":
			return "bg-gray-100 text-gray-800";
		case "low":
			return "bg-green-100 text-green-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

function getTypeIcon(type: string) {
	switch (type) {
		case "payment":
			return <CreditCard className="h-5 w-5" />;
		case "maintenance":
			return <Wrench className="h-5 w-5" />;
		case "lease":
			return <FileText className="h-5 w-5" />;
		default:
			return <Bell className="h-5 w-5" />;
	}
}

export default function TenantNotificationsPage() {
	const { tenantId } = useParams<{ tenantId: string }>();
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [searchTerm, setSearchTerm] = useState("");
	const [filterType, setFilterType] = useState<"all" | NotificationType>("all");
	const [filterStatus, setFilterStatus] = useState<"all" | Status>("all");

	useEffect(() => {
		async function fetchNotifications() {
			setIsLoading(true);
			setError("");

			try {
				const [paymentsRes, maintenanceRes, leaseRes] = await Promise.all([
					api.get<any[]>("/tenant/payments"),
					api.get<any[]>("/tenant/maintenance"),
					api.get<any[]>("/tenant/leases"),
				]);

				const payments: Notification[] = paymentsRes.data.map((p) => ({
					id: `PAY-${p.id}`,
					title: `Payment ${
						p.status === "paid" ? "Confirmation" : "Due Reminder"
					}`,
					message:
						p.status === "paid"
							? `Your rent payment of ${formatCurrency(
									p.amount
							  )} has been received.`
							: `Your rent payment of ${formatCurrency(
									p.amount
							  )} is due on ${new Date(p.dueDate).toLocaleDateString()}.`,
					type: "payment",
					status: p.status === "paid" ? "read" : "unread",
					date: p.date || new Date().toISOString(),
					priority: p.status === "paid" ? "normal" : "high",
				}));

				const isValidPriority = (value: any): value is Priority =>
					["high", "normal", "low"].includes(value);

				const maintenance: Notification[] = maintenanceRes.data.map((m) => ({
					id: `MTN-${m.id}`,
					title: "Maintenance Request Update",
					message:
						m.status === "completed"
							? `Your request '${m.title}' has been completed.`
							: `Your request '${m.title}' is currently ${m.status}.`,
					type: "maintenance",
					status: m.status === "completed" ? "read" : "unread",
					date: m.updatedAt || new Date().toISOString(),
					priority: isValidPriority(m.priority) ? m.priority : "normal",
				}));

				const leases: Notification[] = leaseRes.data.map((l) => ({
					id: `LSE-${l.id}`,
					title: "Lease Renewal Notice",
					message: `Your lease agreement expires on ${new Date(
						l.endDate
					).toLocaleDateString()}. Please contact us if you wish to renew.`,
					type: "lease",
					status: "unread",
					date: l.updatedAt || new Date().toISOString(),
					priority: "high",
				}));

				const allNotifications: Notification[] = [
					...payments,
					...maintenance,
					...leases,
				].sort(
					(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
				);

				setNotifications(allNotifications);
			} catch (err: any) {
				setError(
					err?.response?.data?.message || "Failed to load notifications."
				);
			} finally {
				setIsLoading(false);
			}
		}

		fetchNotifications();
	}, []);

	const isThisWeek = (dateStr: string) => {
		const date = new Date(dateStr);
		const now = new Date();
		const sevenDaysAgo = new Date();
		sevenDaysAgo.setDate(now.getDate() - 7);
		return date >= sevenDaysAgo && date <= now;
	};

	const unreadCount = notifications.filter((n) => n.status === "unread").length;
	const highPriorityCount = notifications.filter(
		(n) => n.priority === "high"
	).length;
	const thisWeekCount = notifications.filter((n) => isThisWeek(n.date)).length;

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

	if (isLoading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Bell className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading notifications...</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-3 p-3">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Notifications
							</h1>
							<p className="text-sm text-gray-600">
								Stay updated with important messages and alerts
							</p>
							<p className="text-xs text-gray-500">
								Updates about payments, maintenance, and lease information
							</p>
						</div>
						{/* <Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
              <MessageSquare className="h-4 w-4 mr-2" />
              Mark All as Read
            </Button> */}
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-3">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">
										Total Notifications
									</p>
									<p className="text-lg font-medium text-gray-900">
										{notifications.length}
									</p>
								</div>
								<div className="p-2 rounded-full bg-blue-50">
									<Bell className="h-6 w-6 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">Unread</p>
									<p className="text-lg font-medium text-gray-900">
										{unreadCount}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<Bell className="h-6 w-6 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">
										High Priority
									</p>
									<p className="text-lg font-medium text-gray-900">
										{highPriorityCount}
									</p>
								</div>
								<div className="p-2 rounded-full bg-red-50">
									<Bell className="h-6 w-6 text-red-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
						<CardContent className="p-2">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-600">This Week</p>
									<p className="text-lg font-medium text-gray-900">
										{thisWeekCount}
									</p>
								</div>
								<div className="p-2 rounded-full bg-purple-50">
									<Bell className="h-6 w-6 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-2">
					<div className="relative flex-1">
						<Search className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search notifications by title, message, or ID..."
							className="pl-8 border-gray-300 focus:border-emerald-500 bg-gray-50 text-xs"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-emerald-50 text-xs"
								>
									<Filter className="h-4 w-4 mr-1" />
									Type: {filterType === "all" ? "All" : filterType}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="text-xs">
								<DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterType("all")}>
									All Types
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("payment")}>
									Payment
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("maintenance")}>
									Maintenance
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("lease")}>
									Lease
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-blue-50 text-xs"
								>
									<Filter className="h-4 w-4 mr-1" />
									Status: {filterStatus === "all" ? "All" : filterStatus}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="text-xs">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Status
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("unread")}>
									Unread
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("read")}>
									Read
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Notifications List */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
					<CardHeader>
						<CardTitle className="text-base font-medium text-gray-900">
							Your Notifications
						</CardTitle>
						<CardDescription className="text-xs text-gray-600">
							All notifications and alerts related to your tenancy
						</CardDescription>
					</CardHeader>
					<CardContent className="p-2 space-y-2">
						{filteredNotifications.length === 0 ? (
							<div className="text-center py-8">
								<Bell className="h-10 w-10 text-gray-400 mx-auto mb-2" />
								<p className="text-sm font-medium text-gray-900 mb-1">
									No notifications found
								</p>
								<p className="text-xs text-gray-600">
									{searchTerm || filterType !== "all" || filterStatus !== "all"
										? "Try adjusting your search or filter criteria."
										: "You're all caught up! No new notifications."}
								</p>
							</div>
						) : (
							filteredNotifications.map((notification) => (
								<div
									key={notification.id}
									className={`flex items-start space-x-2 p-2 rounded-lg border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full ${
										notification.status === "unread" ? "bg-blue-50" : "bg-white"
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
											{getTypeIcon(notification.type)}
										</div>
									</div>
									<div className="flex-1 min-w-0">
										<div className="flex items-start justify-between mb-1">
											<h3 className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
												{notification.title}
											</h3>
											<div className="flex flex-wrap items-center gap-1 ml-2">
												<Badge
													className={`${getTypeColor(
														notification.type
													)} text-xs`}
												>
													{notification.type}
												</Badge>
												<Badge
													className={`${getPriorityColor(
														notification.priority
													)} text-xs`}
												>
													{notification.priority}
												</Badge>
												<Badge
													className={`${getStatusColor(
														notification.status
													)} text-xs`}
												>
													{notification.status}
												</Badge>
											</div>
										</div>
										<p className="text-xs text-gray-600 truncate max-w-[300px]">
											{notification.message}
										</p>
										<div className="flex items-center justify-between mt-1">
											<p className="text-xs text-gray-500">
												{new Date(notification.date).toLocaleDateString()}
											</p>
											<Button
												variant="ghost"
												size="sm"
												className="text-blue-600 hover:text-blue-700 text-xs"
												asChild
											>
												<Link
													href={
														notification.type === "payment"
															? "/dashboard/tenant/payments"
															: notification.type === "lease"
															? "/dashboard/tenant/lease"
															: "/dashboard/tenant/maintenance"
													}
												>
													<Eye className="h-4 w-4 mr-1" />
													View Details
												</Link>
											</Button>
										</div>
									</div>
								</div>
							))
						)}
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
