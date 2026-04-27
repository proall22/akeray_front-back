"use client";

import { useEffect, useState } from "react";
import {
	ArrowLeft,
	Edit,
	Trash2,
	Mail,
	Phone,
	MapPin,
	Calendar,
	Shield,
	Building,
	FileText,
	Wrench,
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
import { Separator } from "@/components/ui/separator";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

export default function UserDetailsPage() {
	const params = useParams();
	const router = useRouter();
	const { toast } = useToast();
	const userId = String(params.id || "");

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	const [user, setUser] = useState<any | null>(null);
	const [role, setRole] = useState<"owner" | "tenant" | null>(null);
	const [properties, setProperties] = useState<any[]>([]);
	const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
	const [maintenanceRequests, setMaintenanceRequests] = useState<any[]>([]);

	const mapStatus = (s: any): "active" | "inactive" | "pending" => {
		const v = String(s || "").toLowerCase();
		if (v === "approved") return "active";
		if (v === "rejected") return "inactive";
		return "pending";
	};

	useEffect(() => {
		const load = async () => {
			setLoading(true);
			setError("");
			try {
				// Try owner first
				try {
					const oRes = await api.get(`/admin/owners/${userId}`);
					const o = oRes.data;
					setUser({
						id: o.id,
						name: `${o.firstname ?? ""} ${o.lastname ?? ""}`.trim() || o.email,
						email: o.email ?? "",
						phone: o.phone ?? "",
						role: "owner",
						status: mapStatus(o.status),
						address: o.location || "",
						city: "",
						joinDate: o.createdAt ?? o.updatedAt ?? new Date().toISOString(),
						emergencyContact: o.emergencyContact || "",
						emergencyPhone: o.emergencyPhone || "",
						avatar: "/placeholder-user.jpg",
						notes: o.rejectionReason
							? `Rejection reason: ${o.rejectionReason}`
							: "",
					});
					setRole("owner");
					try {
						const propsRes = await api.get(`/properties/owner/${o.id}`);
						setProperties(Array.isArray(propsRes.data) ? propsRes.data : []);
					} catch {
						setProperties([]);
					}
					setPaymentHistory([]);
					setMaintenanceRequests([]);
					setLoading(false);
					return;
				} catch {}

				// Fall back to tenant
				const tRes = await api.get(`/admin/tenant/${userId}`);
				const t = tRes.data;
				setUser({
					id: t.id,
					name: `${t.firstname ?? ""} ${t.lastname ?? ""}`.trim() || t.email,
					email: t.email ?? "",
					phone: t.phone ?? "",
					role: "tenant",
					status: mapStatus(t.status),
					address: "",
					city: "",
					joinDate: t.createdAt ?? t.updatedAt ?? new Date().toISOString(),
					emergencyContact: "",
					emergencyPhone: "",
					avatar: "/placeholder-user.jpg",
					notes: t.rejectionReason
						? `Rejection reason: ${t.rejectionReason}`
						: "",
				});
				setRole("tenant");
				try {
					const tProps = await api.get(
						`/properties/tenant/${t.id}/my-properties`
					);
					setProperties(Array.isArray(tProps.data) ? tProps.data : []);
				} catch {
					setProperties([]);
				}
				setPaymentHistory([]);
				setMaintenanceRequests([]);
			} catch (e: any) {
				setError(e?.response?.data?.message || "Failed to load user");
			} finally {
				setLoading(false);
			}
		};
		if (userId) load();
	}, [userId]);

	const handleDeactivate = () => {
		toast({
			title: "ተጠቃሚ ተሰናክሏል / User Deactivated",
			description: `${user?.name || "User"} has been deactivated (UI only)`,
		});
		router.push("/dashboard/admin/users");
	};

	const getRoleColor = (role: string) => {
		switch (role) {
			case "admin":
				return "!bg-purple-100 !text-purple-800";
			case "owner":
				return "!bg-blue-100 !text-blue-800";
			case "tenant":
				return "!bg-green-100 !text-green-800";
			default:
				return "bg-gray-100 !text-gray-800";
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "active":
				return "!bg-green-100 !text-green-800";
			case "inactive":
				return "!bg-red-100 !text-red-800";
			case "pending":
				return "!bg-yellow-100 !text-yellow-800";
			default:
				return "bg-gray-100 !text-gray-800";
		}
	};

	if (loading) {
		return (
			<DashboardLayout
				userRole="admin"
				userName="አስተዳዳሪ አበበ / Admin Abebe"
				userEmail="admin@akeray.et"
			>
				<div className="px-2 sm:px-4 py-4 text-center text-gray-600">
					Loading user...
				</div>
			</DashboardLayout>
		);
	}

	if (error || !user) {
		return (
			<DashboardLayout
				userRole="admin"
				userName="አስተዳዳሪ አበበ / Admin Abebe"
				userEmail="admin@akeray.et"
			>
				<div className="px-2 sm:px-4 py-4 text-center text-red-600">
					{error || "User not found"}
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout
			userRole="admin"
			userName="አስተዳዳሪ አበበ / Admin Abebe"
			userEmail="admin@akeray.et"
		>
			<div className="space-y-6 px-2 sm:px-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
					<div className="flex items-center space-x-3">
						<Button
							variant="outline"
							size="sm"
							asChild
							className="hover:scale-105 transition-transform duration-200"
						>
							<Link href="/dashboard/admin/users">
								<ArrowLeft className="h-4 w-4 mr-2" />
								ተመለስ / Back
							</Link>
						</Button>
						<div>
							<h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-1">
								የተጠቃሚ ዝርዝር / User Details
							</h1>
							<p className="text-sm text-gray-600">
								ሙሉ የተጠቃሚ መረጃ እና ታሪክ / Complete user information and history
							</p>
						</div>
					</div>
					<div className="flex space-x-3">
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50 hover:scale-105 transition-transform duration-200"
						>
							<Link href={`/dashboard/admin/users/${userId}/edit`}>
								<Edit className="h-4 w-4 mr-2" />
								አርም / Edit
							</Link>
						</Button>
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button
									variant="outline"
									className="text-red-600 hover:text-red-700 hover:scale-105 transition-transform duration-200"
								>
									<Trash2 className="h-4 w-4 mr-2" />
									አሰናክል / Deactivate
								</Button>
							</AlertDialogTrigger>
							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle>
										ተጠቃሚ አሰናክል / Deactivate User
									</AlertDialogTitle>
									<AlertDialogDescription>
										Are you sure you want to deactivate {user.name}? This will
										prevent them from accessing the system.
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel>ተወው / Cancel</AlertDialogCancel>
									<AlertDialogAction
										onClick={handleDeactivate}
										className="bg-red-600 hover:bg-red-700 text-white"
									>
										አሰናክል / Deactivate
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					</div>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
					{/* User Profile */}
					<Card className="lg:col-span-1 hover:shadow-md transition-shadow duration-200">
						<CardHeader className="text-center p-4">
							<Avatar className="h-20 w-20 mx-auto ring-4 ring-emerald-200">
								<AvatarImage src={user.avatar || "/placeholder-user.jpg"} />
								<AvatarFallback className="bg-gradient-to-br from-emerald-500 to-blue-500 text-white font-bold text-lg">
									{user.name
										.split(" ")
										.map((n: string) => n[0])
										.join("")}
								</AvatarFallback>
							</Avatar>
							<CardTitle className="text-lg mt-2">{user.name}</CardTitle>
							<div className="flex justify-center space-x-2 mt-1">
								<Badge className={getRoleColor(user.role)}>{user.role}</Badge>
								<Badge className={getStatusColor(user.status)}>
									{user.status}
								</Badge>
							</div>
						</CardHeader>
						<CardContent className="space-y-3 p-4">
							<div className="space-y-2">
								<div className="flex items-center space-x-2">
									<Mail className="h-4 w-4 text-gray-400" />
									<span className="text-sm">{user.email}</span>
								</div>
								<div className="flex items-center space-x-2">
									<Phone className="h-4 w-4 text-gray-400" />
									<span className="text-sm">{user.phone}</span>
								</div>
								<div className="flex items-center space-x-2">
									<MapPin className="h-4 w-4 text-gray-400" />
									<span className="text-sm">
										{user.address || user.city || "No address"}
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<Shield className="h-4 w-4 text-gray-400" />
									<span className="text-sm">
										{user.emergencyContact || "-"}{" "}
										{user.emergencyPhone ? `(${user.emergencyPhone})` : ""}
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<Calendar className="h-4 w-4 text-gray-400" />
									<span className="text-sm">
										Joined {new Date(user.joinDate).toLocaleDateString()}
									</span>
								</div>
							</div>

							<Separator />

							<div className="space-y-2">
								<h4 className="font-semibold text-gray-900 flex items-center">
									<Shield className="h-4 w-4 mr-2 text-red-500" />
									የአደጋ ጊዜ መገናኛ / Emergency Contact
								</h4>
								<div className="text-sm space-y-1">
									<p className="font-medium">{user.emergencyContact || "-"}</p>
									<p className="text-gray-600">{user.emergencyPhone || "-"}</p>
								</div>
							</div>

							{user.notes ? (
								<>
									<Separator />
									<div className="space-y-2">
										<h4 className="font-semibold text-gray-900">
											ማስታወሻዎች / Notes
										</h4>
										<p className="text-sm text-gray-600">{user.notes}</p>
									</div>
								</>
							) : null}
						</CardContent>
					</Card>

					{/* User Activity */}
					<div className="lg:col-span-2 space-y-6">
						{/* Properties */}
						<Card className="hover:shadow-md transition-shadow duration-200">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-lg">
									<Building className="h-5 w-5 text-emerald-600" />
									<span>ንብረቶች / Properties</span>
								</CardTitle>
								<CardDescription className="text-sm">
									{role === "tenant"
										? "የተከራዩ ንብረቶች / Rented properties"
										: "የባለቤት ንብረቶች / Owned properties"}
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4">
								{properties.length === 0 ? (
									<p className="text-sm text-gray-500">
										{role === "tenant"
											? "ተከራይ ንብረት የለውም / Tenant has no properties."
											: "ባለቤት ንብረት የለውም / Owner has no properties."}
									</p>
								) : (
									<div className="space-y-3">
										{properties.map((p: any) => (
											<div
												key={p.id}
												className="p-3 border rounded-lg hover:bg-gray-50 transition-colors duration-200"
											>
												<div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
													<div>
														<h4 className="font-semibold text-sm">
															{p.name ||
																p.title ||
																p.address ||
																`Property #${p.id}`}
														</h4>
														{p.unit && (
															<p className="text-xs text-gray-600">
																Unit {p.unit}
															</p>
														)}
														{(p.leaseStart || p.lease_end || p.leaseEnd) && (
															<p className="text-xs text-gray-500">
																{p.leaseStart
																	? new Date(p.leaseStart).toLocaleDateString()
																	: ""}{" "}
																{p.leaseEnd || p.lease_end ? "-" : ""}{" "}
																{p.leaseEnd
																	? new Date(p.leaseEnd).toLocaleDateString()
																	: p.lease_end
																	? new Date(p.lease_end).toLocaleDateString()
																	: ""}
															</p>
														)}
													</div>
													<div className="text-right mt-2 sm:mt-0">
														<p className="font-bold text-emerald-600 text-sm">
															{(p.monthlyRent || p.rent || 0).toLocaleString()}{" "}
															ETB
														</p>
														<Badge className={getStatusColor(user.status)}>
															{user.status}
														</Badge>
													</div>
												</div>
											</div>
										))}
									</div>
								)}
							</CardContent>
						</Card>

						{/* Payment History */}
						<Card className="hover:shadow-md transition-shadow duration-200">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-lg">
									<FileText className="h-5 w-5 text-purple-600" />
									<span>የክፍያ ታሪክ / Payment History</span>
								</CardTitle>
								<CardDescription className="text-sm">
									የቅርብ ጊዜ ክፍያዎች / Recent payments
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4">
								{paymentHistory.length === 0 ? (
									<p className="text-sm text-gray-500">
										የክፍ�ya መረጃ የለም / No payment data available.
									</p>
								) : (
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead className="text-xs">ወር / Month</TableHead>
												<TableHead className="text-xs">መጠን / Amount</TableHead>
												<TableHead className="text-xs">ሁኔታ / Status</TableHead>
												<TableHead className="text-xs">ቀን / Date</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{paymentHistory.map((payment: any) => (
												<TableRow key={payment.id} className="hover:bg-gray-50">
													<TableCell className="font-medium text-sm">
														{payment.month || payment.description || "-"}
													</TableCell>
													<TableCell className="text-sm">
														{(payment.amount || 0).toLocaleString()} ETB
													</TableCell>
													<TableCell className="text-sm">
														<Badge
															className={
																payment.status === "paid"
																	? "!bg-green-100 !text-green-800"
																	: "!bg-red-100 !text-red-800"
															}
														>
															{payment.status || "unknown"}
														</Badge>
													</TableCell>
													<TableCell className="text-sm">
														{new Date(
															payment.date || payment.createdAt || Date.now()
														).toLocaleDateString()}
													</TableCell>
												</TableRow>
											))}
										</TableBody>
									</Table>
								)}
							</CardContent>
						</Card>

						{/* Maintenance Requests */}
						<Card className="hover:shadow-md transition-shadow duration-200">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-lg">
									<Wrench className="h-5 w-5 text-orange-600" />
									<span>የጥገና ጥያቄዎች / Maintenance Requests</span>
								</CardTitle>
								<CardDescription className="text-sm">
									የቅርብ ጊዜ የጥገና ጥያቄዎች / Recent maintenance requests
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4">
								{maintenanceRequests.length === 0 ? (
									<p className="text-sm text-gray-500">
										የጥገና መረጃ የለም / No maintenance data available.
									</p>
								) : (
									<div className="space-y-3">
										{maintenanceRequests.map((request: any) => (
											<div
												key={request.id}
												className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors duration-200"
											>
												<div>
													<h4 className="font-semibold text-sm">
														{request.title}
													</h4>
													<p className="text-xs text-gray-500">
														{new Date(
															request.date || request.createdAt || Date.now()
														).toLocaleDateString()}
													</p>
												</div>
												<div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 mt-2 sm:mt-0">
													<Badge
														className={
															request.priority === "high"
																? "!bg-red-100 !text-red-800"
																: request.priority === "medium"
																? "!bg-yellow-100 !text-yellow-800"
																: "!bg-green-100 !text-green-800"
														}
													>
														{request.priority || "normal"}
													</Badge>
													<Badge
														className={
															request.status === "completed"
																? "!bg-green-100 !text-green-800"
																: request.status === "in_progress"
																? "!bg-yellow-100 !text-yellow-800"
																: "!bg-red-100 !text-red-800"
														}
													>
														{request.status || "open"}
													</Badge>
												</div>
											</div>
										))}
									</div>
								)}
							</CardContent>
						</Card>
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
