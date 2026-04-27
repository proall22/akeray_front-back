"use client";

import { useState, useEffect } from "react";
import {
	Bell,
	Plus,
	Search,
	Filter,
	Eye,
	Trash2,
	Send,
	Clock,
	CheckCircle,
	AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";

type Priority = "high" | "normal" | "low";
type Status = "read" | "unread";

type Notification = {
	id: string;
	title: string;
	message: string;
	recipient: string;
	method: string;
	sentDate: string;
	type: "payment" | "maintenance" | "lease" | "invoice";
	status: Status;
	date: string;
	priority: Priority;
};

export default function NotificationsPage() {
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [searchTerm, setSearchTerm] = useState("");
	const [filterType, setFilterType] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");

	const filteredNotifications = notifications.filter((notification) => {
		const matchesSearch =
			notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			notification.id.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesType =
			filterType === "all" || notification.type === filterType;
		const matchesStatus =
			filterStatus === "all" || notification.status === filterStatus;
		return matchesSearch && matchesType && matchesStatus;
	});

	const handleDeleteNotification = async (notificationId: string) => {
		try {
			await api.delete(`/admin/notifications/${notificationId}`);
			setNotifications((prevNotifications) =>
				prevNotifications.filter((notif) => notif.id !== notificationId)
			);
			alert("Notification deleted successfully");
		} catch (error) {
			console.error("Failed to delete notification", error);
			alert("Failed to delete notification");
		}
	};

	useEffect(() => {
		async function fetchNotifications() {
			setLoading(true);
			setError(null);

			try {
				const [invoicesRes, paymentsRes, leasesRes, maintenanceRes] =
					await Promise.all([
						api.get<any[]>("/admin/invoices"),
						api.get<any[]>("/admin/payments"),
						api.get<any[]>("/admin/leases"),
						api.get<any[]>("/admin/maintenance"),
					]);

				const invoices: Notification[] = invoicesRes.data.map((inv) => ({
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

				const payments: Notification[] = paymentsRes.data.map((p) => ({
					id: `PAY-${p.id}`,
					title: `Payment ${p.status === "paid" ? "Received" : "Due"}`,
					message:
						p.status === "paid"
							? `Payment of ${p.amount.toLocaleString()} ETB from tenant ${
									p.tenantId
							  } confirmed.`
							: `Payment of ${p.amount.toLocaleString()} ETB is due from tenant ${
									p.tenantId
							  }.`,
					type: "payment",
					status: p.status === "paid" ? "read" : "unread",
					date: p.createdAt || new Date().toISOString(),
					priority: p.status === "paid" ? "normal" : "high",
					recipient: `tenant-${p.tenantId}`,
					method: "system",
					sentDate: p.createdAt || new Date().toISOString(),
				}));

				const leases: Notification[] = leasesRes.data.map((l) => ({
					id: `LSE-${l.id}`,
					title: `Lease Expiry Notice`,
					message: `Lease for tenant ${l.tenantId} ends on ${new Date(
						l.endDate
					).toLocaleDateString()}.`,
					type: "lease",
					status: "unread",
					date: l.updatedAt || new Date().toISOString(),
					priority: "high",
					recipient: `tenant-${l.tenantId}`,
					method: "system",
					sentDate: l.updatedAt || new Date().toISOString(),
				}));

				const maintenance: Notification[] = maintenanceRes.data.map((m) => ({
					id: `MTN-${m.id}`,
					title: `Maintenance Request - ${m.status}`,
					message:
						m.status === "completed"
							? `Maintenance request '${m.title}' has been resolved.`
							: `Maintenance request '${m.title}' is currently ${m.status}.`,
					type: "maintenance",
					status: m.status === "completed" ? "read" : "unread",
					date: m.updatedAt || m.createdAt || new Date().toISOString(),
					priority: m.priority || "normal",
					recipient: `tenant-${m.tenantId}`,
					method: "system",
					sentDate: m.updatedAt || m.createdAt || new Date().toISOString(),
				}));

				const all: Notification[] = [
					...invoices,
					...payments,
					...leases,
					...maintenance,
				].sort(
					(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
				);

				setNotifications(all);
			} catch (err: unknown) {
				console.error(err);
				setError(
					err instanceof Error ? err.message : "Failed to load notifications"
				);
			} finally {
				setLoading(false);
			}
		}

		fetchNotifications();
	}, []);

	const getStatusColor = (status: string) => {
		switch (status) {
			case "sent":
				return "bg-green-100 text-green-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "failed":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "sent":
				return CheckCircle;
			case "pending":
				return Clock;
			case "failed":
				return AlertCircle;
			default:
				return Clock;
		}
	};

	const getStatusLabel = (status: string) => {
		switch (status) {
			case "sent":
				return "ተልኳል / Sent";
			case "pending":
				return "በመጠባበቅ / Pending";
			case "failed":
				return "አልተሳካም / Failed";
			default:
				return status;
		}
	};

	const getTypeLabel = (type: string) => {
		switch (type) {
			case "payment":
				return "ክፍያ / Payment";
			case "maintenance":
				return "ጥገና / Maintenance";
			case "lease":
				return "ውል / Lease";
			case "invoice":
				return "ደረሰኝ / Invoice";
			default:
				return type;
		}
	};

	const sentNotifications = filteredNotifications.filter(
		(n) => n.status === "read"
	).length;

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							የማሳወቂያ መመዝገቢያ / Notifications
						</h1>
						<p className="text-sm text-gray-600">
							ሁሉንም የሲስተም ማሳወቂያዎች ያስተዳድሩ / Manage all system notifications
						</p>
					</div>
					<Button asChild className="border-gray-300 hover:bg-gray-50">
						<Link href="/dashboard/admin/notifications/new">
							<Plus className="h-4 w-4 mr-2" />
							አዲስ ማሳወቂያ / New Notification
						</Link>
					</Button>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<Bell className="h-5 w-5 text-blue-600" />
								<div>
									<p className="text-sm font-semibold">
										{filteredNotifications.length}
									</p>
									<p className="text-xs text-gray-600">
										ጠቅላላ ማሳወቂያዎች / Total Notifications
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<CheckCircle className="h-5 w-5 text-green-600" />
								<div>
									<p className="text-sm font-semibold">{sentNotifications}</p>
									<p className="text-xs text-gray-600">የተላኩ / Sent</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<Clock className="h-5 w-5 text-yellow-600" />
								<div>
									<p className="text-sm font-semibold">
										{filteredNotifications.length - sentNotifications}
									</p>
									<p className="text-xs text-gray-600">በመጠባበቅ / Pending</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center space-x-2">
								<AlertCircle className="h-5 w-5 text-red-600" />
								<div>
									<p className="text-sm font-semibold">0</p>
									<p className="text-xs text-gray-600">ያልተሳኩ / Failed</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-3">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
						<Input
							placeholder="በርዕስ፣ ተቀባይ ወይም መለያ ይፈልጉ / Search by title, recipient, or ID..."
							className="pl-10 h-9 text-sm border-gray-300 focus:border-gray-400"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="h-9 text-sm border-gray-300 hover:bg-gray-50 w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-1" />
									አይነት / Type:{" "}
									{filterType === "all"
										? "ሁሉም / All"
										: getTypeLabel(filterType)}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>
									በአይነት ማጣሪያ / Filter by Type
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterType("all")}>
									ሁሉም አይነቶች / All Types
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("payment")}>
									ክፍያ / Payment
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("maintenance")}>
									ጥገና / Maintenance
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("lease")}>
									ውል / Lease
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterType("invoice")}>
									ደረሰኝ / Invoice
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="h-9 text-sm border-gray-300 hover:bg-gray-50 w-full sm:w-auto"
								>
									<Filter className="h-4 w-4 mr-1" />
									ሁኔታ / Status:{" "}
									{filterStatus === "all"
										? "ሁሉም / All"
										: getStatusLabel(filterStatus)}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>
									በሁኔታ ማጣሪያ / Filter by Status
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									ሁሉም ሁኔታዎች / All Status
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("sent")}>
									ተልኳል / Sent
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("pending")}>
									በመጠባበቅ / Pending
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("failed")}>
									አልተሳካም / Failed
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Notifications Table */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-semibold">
							የማሳወቂያ ታሪክ / Notification History
						</CardTitle>
						<CardDescription className="text-sm text-gray-600">
							ሁሉም የተላኩ እና በመጠባበቅ ላይ ያሉ ማሳወቂያዎች / All sent and pending
							notifications
						</CardDescription>
					</CardHeader>
					<CardContent className="p-0">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-sm font-medium text-gray-700">
										መለያ / ID
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										ርዕስ / Title
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										ተቀባይ / Recipient
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										አይነት / Type
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										ዘዴ / Method
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										የተላከበት ቀን / Sent Date
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										ሁኔታ / Status
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700 text-right">
										እርምጃዎች / Actions
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredNotifications.map((notification) => {
									const StatusIcon = getStatusIcon(notification.status);
									return (
										<TableRow
											key={notification.id}
											className="hover:bg-gray-50"
										>
											<TableCell className="text-sm text-gray-900">
												<span className="font-mono">{notification.id}</span>
											</TableCell>
											<TableCell className="text-sm">
												<div>
													<p className="font-medium text-gray-900">
														{notification.title}
													</p>
													<p className="text-xs text-gray-500 truncate max-w-[150px] sm:max-w-[250px]">
														{notification.message}
													</p>
												</div>
											</TableCell>
											<TableCell className="text-sm text-gray-600">
												<span className="truncate max-w-[100px] sm:max-w-[150px]">
													{notification.recipient}
												</span>
											</TableCell>
											<TableCell className="text-sm">
												<Badge variant="outline" className="text-xs">
													{getTypeLabel(notification.type)}
												</Badge>
											</TableCell>
											<TableCell className="text-sm text-gray-600">
												<span className="truncate max-w-[80px] sm:max-w-[120px]">
													{notification.method}
												</span>
											</TableCell>
											<TableCell className="text-sm text-gray-600">
												{new Date(notification.sentDate).toLocaleString(
													"en-US",
													{
														year: "numeric",
														month: "short",
														day: "numeric",
														hour: "2-digit",
														minute: "2-digit",
													}
												)}
											</TableCell>
											<TableCell className="text-sm">
												<div className="flex items-center space-x-1">
													{StatusIcon && <StatusIcon className="h-4 w-4" />}
													<Badge
														className={`text-xs ${getStatusColor(
															notification.status
														)}`}
													>
														{getStatusLabel(notification.status)}
													</Badge>
												</div>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex justify-end space-x-2">
													<Button
														variant="ghost"
														size="sm"
														className="text-green-600 hover:text-green-700"
													>
														<Link
															href={
																notification.type === "payment"
																	? "/dashboard/admin/payments"
																	: notification.type === "lease"
																	? "/dashboard/admin/leases"
																	: "/dashboard/admin/maintenance"
															}
															className="flex items-center"
														>
															<Eye className="h-4 w-4" />
														</Link>
													</Button>
													{notification.status === "read" && (
														<Button
															variant="ghost"
															size="sm"
															className="text-blue-600 hover:text-blue-700"
														>
															<Send className="h-4 w-4" />
														</Button>
													)}
													<Button
														variant="ghost"
														size="sm"
														className="text-red-600 hover:text-red-700"
														onClick={() =>
															handleDeleteNotification(notification.id)
														}
													>
														<Trash2 className="h-4 w-4" />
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

				{/* Empty State */}
				{filteredNotifications.length === 0 && (
					<Card className="border border-gray-200 text-center p-6">
						<CardContent>
							<Bell className="h-10 w-10 text-gray-400 mx-auto mb-3" />
							<h3 className="text-sm font-medium text-gray-900">
								ምንም ማሳወቂያዎች አልተገኙም / No notifications found
							</h3>
							<p className="text-xs text-gray-600">
								{searchTerm || filterType !== "all" || filterStatus !== "all"
									? "የፍለጋ ወይም የማጣሪያ መስፈርቶችዎን ማስተካከል ይሞክሩ / Try adjusting your search or filter criteria."
									: "ምንም የማሳወቂያ ታሪክ የለም / No notification history available."}
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
