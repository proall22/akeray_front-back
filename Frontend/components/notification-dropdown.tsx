"use client";

import { useState, useEffect } from "react";
import {
	Bell,
	CheckCircle,
	Clock,
	AlertCircle,
	Eye,
	FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";
import {
	DropdownMenu,
	DropdownMenuTrigger,
	DropdownMenuContent,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Notification {
	id: string;
	title: string;
	message: string;
	type: "invoice" | "payment" | "lease" | "maintenance" | "general";
	date: string;
	actionUrl?: string;
	relatedId?: string;
	priority: Priority;
	status: Status;
}

type Priority = "high" | "normal" | "low";
type Status = "read" | "unread";

interface NotificationDropdownProps {
	userRole: "admin" | "owner" | "tenant";
}

export default function NotificationDropdown({
	userRole,
}: NotificationDropdownProps) {
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [isOpen, setIsOpen] = useState(false);
	const router = useRouter();

	useEffect(() => {
		const fetchNotifications = async () => {
			try {
				let allNotifications: Notification[] = [];

				if (userRole === "tenant") {
					const [paymentsRes, maintenanceRes, leaseRes, invoicesRes] =
						await Promise.all([
							api.get<any[]>("/tenant/payments"),
							api.get<any[]>("/tenant/maintenance"),
							api.get<any[]>("/tenant/leases"),
							api.get<any[]>("/tenant/invoices"),
						]);

					const payments: Notification[] = paymentsRes.data.map((p) => ({
						id: `PAY-${p.id}`,
						title: `Payment ${
							p.status === "paid" ? "Confirmation" : "Due Reminder"
						}`,
						message:
							p.status === "paid"
								? `Your rent payment of ${p.amount.toLocaleString()} ETB has been received.`
								: `Your rent payment of ${p.amount.toLocaleString()} ETB is due on ${new Date(
										p.dueDate
								  ).toLocaleDateString()}.`,
						type: "payment",
						status: p.status === "paid" ? "read" : "unread",
						date: p.date || new Date().toISOString(),
						priority: p.status === "paid" ? "normal" : "high",
					}));

					const isValidPriority = (value: any): value is Priority =>
						["high", "normal", "low"].includes(value);

					const maintenance: Notification[] = maintenanceRes.data.map((m) => ({
						id: `MTN-${m.id}`,
						title: "Maintenance Request",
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

					const invoices: Notification[] = invoicesRes.data.map((inv) => ({
						id: `INV-${inv.id}`,
						title: `Your Invoice ${inv.status === "paid" ? "Paid" : "Sent"}`,
						message: `Your invoice of ${inv.amount.toLocaleString()} ETB for tenant ID ${
							inv.tenantId
						} has been ${inv.status}.`,
						type: "invoice",
						status: inv.status === "paid" ? "read" : "unread",
						date: inv.createdAt || new Date().toISOString(),
						priority: inv.status === "paid" ? "normal" : "high",
					}));
					allNotifications = [
						...payments,
						...maintenance,
						...leases,
						...invoices,
					];
				} else if (userRole === "owner") {
					const [invoicesRes, paymentsRes, leasesRes, maintenanceRes] =
						await Promise.all([
							api.get<any[]>("/owner/invoices"),
							api.get<any[]>("/owner/payments"),
							api.get<any[]>("/owner/leases"),
							api.get<any[]>("/owner/maintenance"),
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
					}));

					const payments: Notification[] = paymentsRes.data.map((p) => ({
						id: `PAY-${p.id}`,
						title: `Payment ${p.status === "paid" ? "Received" : "Pending"}`,
						message: `Payment of ${p.amount.toLocaleString()} ETB from tenant ${
							p.tenantId
						} is ${p.status}.`,
						type: "payment",
						status: p.status === "paid" ? "read" : "unread",
						date: p.createdAt || new Date().toISOString(),
						priority: p.status === "paid" ? "normal" : "high",
					}));

					const maintenance: Notification[] = maintenanceRes.data.map((m) => ({
						id: `MTN-${m.id}`,
						title: `Maintenance ${
							m.status === "completed" ? "Completed" : "Update"
						}`,
						message:
							m.status === "completed"
								? `Your maintenance request '${m.title}' has been completed.`
								: `Request '${m.title}' status: ${m.status}.`,
						type: "maintenance",
						status: m.status === "completed" ? "read" : "unread",
						date: m.updatedAt || m.createdAt || new Date().toISOString(),
						priority: m.priority || "normal",
					}));

					const leases: Notification[] = leasesRes.data.map((l) => ({
						id: `LSE-${l.id}`,
						title: `Lease Expiry Alert`,
						message: `Lease for tenant ${l.tenantId} ends on ${new Date(
							l.endDate
						).toLocaleDateString()}.`,
						type: "lease",
						status: "unread",
						date: l.updatedAt || new Date().toISOString(),
						priority: "high",
					}));

					allNotifications = [
						...invoices,
						...payments,
						...leases,
						...maintenance,
					];
				} else if (userRole === "admin") {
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
					}));

					const payments: Notification[] = paymentsRes.data.map((p) => ({
						id: `PAY-${p.id}`,
						title: `Payment ${p.status === "paid" ? "Received" : "Pending"}`,
						message: `Payment of ${p.amount.toLocaleString()} ETB from tenant ${
							p.tenantId
						} is ${p.status}.`,
						type: "payment",
						status: p.status === "paid" ? "read" : "unread",
						date: p.createdAt || new Date().toISOString(),
						priority: p.status === "paid" ? "normal" : "high",
					}));

					const maintenance: Notification[] = maintenanceRes.data.map((m) => ({
						id: `MTN-${m.id}`,
						title: `Maintenance ${
							m.status === "completed" ? "Completed" : "Update"
						}`,
						message:
							m.status === "completed"
								? `Your maintenance request '${m.title}' has been completed.`
								: `Request '${m.title}' status: ${m.status}.`,
						type: "maintenance",
						status: m.status === "completed" ? "read" : "unread",
						date: m.updatedAt || m.createdAt || new Date().toISOString(),
						priority: m.priority || "normal",
					}));

					const leases: Notification[] = leasesRes.data.map((l) => ({
						id: `LSE-${l.id}`,
						title: `Lease Expiry Alert`,
						message: `Lease for tenant ${l.tenantId} ends on ${new Date(
							l.endDate
						).toLocaleDateString()}.`,
						type: "lease",
						status: "unread",
						date: l.updatedAt || new Date().toISOString(),
						priority: "high",
					}));

					allNotifications = [
						...invoices,
						...payments,
						...leases,
						...maintenance,
					];
				}
				allNotifications.sort(
					(a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
				);

				setNotifications(allNotifications);
			} catch (err: any) {
				console.error("Failed to fetch notifications:", err);
			}
		};

		fetchNotifications();
	}, [userRole]);

	const unreadCount = notifications.filter((n) => n.status === "unread").length;

	const markAsRead = (notificationId: string) => {
		setNotifications((prev) =>
			prev.map((n) => (n.id === notificationId ? { ...n, status: "read" } : n))
		);
	};

	const markAllAsRead = () => {
		setNotifications((prev) => prev.map((n) => ({ ...n, status: "read" })));
	};

	const handleNotificationClick = (notification: Notification) => {
		markAsRead(notification.id);
		setIsOpen(false);
		if (notification.actionUrl) {
			router.push(notification.actionUrl);
		}
	};

	const getTypeIcon = (type: string): JSX.Element => {
		switch (type) {
			case "payment":
				return <CheckCircle className="w-4 h-4 text-primary-500" />;
			case "maintenance":
				return <AlertCircle className="w-4 h-4 text-orange-500" />;
			case "lease":
				return <Clock className="w-4 h-4 text-purple-500" />;
			case "invoice":
				return <FileText className="w-4 h-4 text-gray-500" />;
			default:
				return <Bell className="w-4 h-4 text-gray-500" />;
		}
	};

	const getPriorityColor = (priority: string) => {
		switch (priority) {
			case "high":
				return "bg-red-100 text-red-700";
			case "normal":
				return "bg-primary-100 text-primary-700";
			case "low":
				return "bg-green-100 text-green-700";
			default:
				return "bg-gray-100 text-gray-700";
		}
	};

	return (
		<DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="sm"
					className="relative hover:bg-gray-50"
					aria-label="View notifications"
				>
					<Bell className="h-5 w-5 text-gray-600" />
					{unreadCount > 0 && (
						<Badge className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-xs text-white flex items-center justify-center">
							{unreadCount}
						</Badge>
					)}
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent
				align="end"
				className="w-80 bg-white shadow-md border border-gray-200 rounded-lg"
			>
				<div className="p-3">
					<div className="flex items-center justify-between mb-3">
						<h3 className="text-base font-semibold text-gray-900">
							Notifications
						</h3>
						<div className="flex items-center space-x-2">
							{unreadCount > 0 && (
								<Button
									variant="ghost"
									size="sm"
									onClick={markAllAsRead}
									className="text-primary-500 hover:text-primary-600"
								>
									<CheckCircle className="h-4 w-4 mr-1" />
									Mark All Read
								</Button>
							)}
							<Button
								variant="ghost"
								size="sm"
								asChild
								className="text-primary-500 hover:text-primary-600"
							>
								<Link href={`/dashboard/${userRole}/notifications`}>
									<Eye className="h-4 w-4 mr-1" />
									View All
								</Link>
							</Button>
						</div>
					</div>

					<ScrollArea className="h-64">
						<div className="space-y-2">
							{notifications.length === 0 ? (
								<div className="text-center py-4">
									<Bell className="h-8 w-8 text-gray-400 mx-auto mb-2" />
									<p className="text-sm text-gray-500">No notifications</p>
								</div>
							) : (
								notifications.map((notification) => (
									<div
										key={notification.id}
										className={`p-2 rounded-lg border cursor-pointer transition-all duration-200 ${
											notification.status === "unread"
												? "bg-primary-50 border-primary-200"
												: "bg-white border-gray-100 hover:bg-gray-50"
										}`}
										onClick={() => handleNotificationClick(notification)}
									>
										<div className="flex items-start space-x-2">
											<div
												className={`p-1 rounded-full ${
													notification.status === "unread"
														? "bg-primary-100"
														: "bg-gray-100"
												}`}
											>
												{getTypeIcon(notification.type)}
											</div>
											<div className="flex-1 min-w-0">
												<div className="flex items-start justify-between mb-1">
													<h4
														className={`text-sm font-medium ${
															notification.status === "unread"
																? "text-gray-900"
																: "text-gray-700"
														}`}
													>
														{notification.title}
													</h4>
													<div className="flex items-center space-x-1">
														<Badge
															className={getPriorityColor(
																notification.priority
															)}
														>
															{notification.priority}
														</Badge>
														{notification.status === "unread" && (
															<div className="w-2 h-2 bg-primary-500 rounded-full" />
														)}
													</div>
												</div>
												<p className="text-xs text-gray-600 mb-1 line-clamp-2">
													{notification.message}
												</p>
												<p className="text-xs text-gray-500">
													{new Date(notification.date).toLocaleString()}
												</p>
											</div>
										</div>
									</div>
								))
							)}
						</div>
					</ScrollArea>

					{notifications.length > 0 && (
						<>
							<Separator className="my-2" />
							<div className="flex justify-center">
								<Button
									variant="outline"
									size="sm"
									asChild
									className="border-primary-500 text-primary-500 hover:bg-primary-50"
								>
									<Link href={`/dashboard/${userRole}/notifications`}>
										View All Notifications
									</Link>
								</Button>
							</div>
						</>
					)}
				</div>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
