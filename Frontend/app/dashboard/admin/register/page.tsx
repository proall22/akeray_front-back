"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import {
	Users,
	Plus,
	Search,
	Filter,
	Eye,
	Check,
	X,
	Phone,
	Mail,
	FileText,
	Calendar,
	User,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import DashboardLayout from "@/components/dashboard-layout"; // Ensure this import is present
import { useToast } from "@/hooks/use-toast";

export default function AdminRegisterPage() {
	const [searchTerm, setSearchTerm] = useState("");
	const [filterRole, setFilterRole] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");
	const [selectedRegistration, setSelectedRegistration] = useState<any>(null);
	const [registrations, setRegistrations] = useState<any[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [newAdminData, setNewAdminData] = useState({
		fullName: "",
		email: "",
		phone: "",
		password: "",
		role: "admin",
	});
	const { toast } = useToast();

	const [showRejectModal, setShowRejectModal] = useState(false);
	const [rejectingRegistration, setRejectingRegistration] = useState<any>(null);
	const [rejectReason, setRejectReason] = useState("");

	const handleRejectClick = (registration: any) => {
		setRejectReason("");
		setRejectingRegistration(registration);
		setShowRejectModal(true);
	};

	const handleRejectConfirm = async () => {
		if (!rejectingRegistration) return;
		try {
			const reg = rejectingRegistration;
			if (reg.role === "owner") {
				await api.patch(`/admin/owners/reject/${reg.id}`, {
					reason: rejectReason,
				});
			} else {
				await api.patch(`/admin/tenant/reject/${reg.id}`, {
					reason: rejectReason,
				});
			}
			setRegistrations((prev) =>
				prev.map((r) =>
					r.id === reg.id && r.role === reg.role
						? { ...r, status: "rejected" }
						: r
				)
			);
			toast({
				title: "Application Rejected",
				description: "User has been notified.",
			});
		} catch (e: any) {
			toast({
				title: "Reject failed",
				description: e?.response?.data?.message || "Unexpected error",
				variant: "destructive",
			});
		}
		setShowRejectModal(false);
		setRejectingRegistration(null);
		setRejectReason("");
	};

	const handleRejectCancel = () => {
		setShowRejectModal(false);
		setRejectingRegistration(null);
		setRejectReason("");
	};

	useEffect(() => {
		const fetchData = async () => {
			setLoading(true);
			setError("");
			try {
				const ownersRes = await api.get("/admin/owners");
				const owners = Array.isArray(ownersRes.data) ? ownersRes.data : [];
				const tenantsRes = await api.get("/admin/tenant");
				const tenants = Array.isArray(tenantsRes.data) ? tenantsRes.data : [];

				const mappedOwners = owners.map((o: any) => ({
					id: o.id,
					fullName: `${o.firstname ?? ""} ${o.lastname ?? ""}`.trim(),
					fatherName: o.lastname ?? "",
					idNumber: o.idNumber ?? "",
					phone: o.phone ?? "",
					email: o.email ?? "",
					role: "owner",
					occupation: null,
					location: o.location ?? "",
					googleMapLink: o.googleMapLink ?? "",
					ownershipProof: o.ownershipProofUrl ?? "",
					submittedDate: o.createdAt ?? o.updatedAt ?? new Date().toISOString(),
					status: (o.status || "").toLowerCase(),
					profileImage: "/placeholder-user.jpg",
				}));

				const mappedTenants = tenants.map((t: any) => ({
					id: t.id,
					fullName: `${t.firstname ?? ""} ${t.lastname ?? ""}`.trim(),
					fatherName: t.lastname ?? "",
					idNumber: t.idNumber ?? "",
					phone: t.phone ?? "",
					email: t.email ?? "",
					role: "tenant",
					occupation: t.occupation ?? null,
					location: null,
					googleMapLink: null,
					ownershipProof: null,
					submittedDate: t.createdAt ?? t.updatedAt ?? new Date().toISOString(),
					status: (t.status || "").toLowerCase(),
					profileImage: t.profileImage || "/placeholder-user.jpg",
				}));

				setRegistrations([...mappedOwners, ...mappedTenants]);
			} catch (e: any) {
				setError(e?.response?.data?.message || "Failed to load registrations");
			} finally {
				setLoading(false);
			}
		};
		fetchData();
	}, []);

	const filteredRegistrations = registrations.filter((registration) => {
		const matchesSearch =
			registration.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
			registration.phone.includes(searchTerm) ||
			registration.email.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesRole =
			filterRole === "all" || registration.role === filterRole;
		const matchesStatus =
			filterStatus === "all" || registration.status === filterStatus;
		return matchesSearch && matchesRole && matchesStatus;
	});

	const pendingCount = registrations.filter(
		(r) => r.status === "pending"
	).length;
	const todaysCount = registrations.filter((r) => {
		const t = new Date(r.submittedDate).getTime();
		return !isNaN(t) && Date.now() - t < 24 * 60 * 60 * 1000;
	}).length;

	const handleApprove = async (registration: any) => {
		try {
			if (registration.role === "owner") {
				await api.patch(`/admin/owners/verify/${registration.id}`);
			} else {
				await api.patch(`/admin/tenant/approve/${registration.id}`);
			}
			setRegistrations((prev) =>
				prev.filter(
					(r) => r.id !== registration.id || r.role !== registration.role
				)
			);
			toast({
				title: "Application Approved",
				description: "User has been approved.",
			});
		} catch (e: any) {
			toast({
				title: "Approve failed",
				description: e?.response?.data?.message || "Unexpected error",
				variant: "destructive",
			});
		}
	};

	const handleCreateAdmin = () => {
		if (
			!newAdminData.fullName ||
			!newAdminData.email ||
			!newAdminData.phone ||
			!newAdminData.password
		) {
			toast({
				title: "Error",
				description: "Please fill in all required fields",
				variant: "destructive",
			});
			return;
		}

		toast({
			title: "Admin Created Successfully",
			description: `New admin account created for ${newAdminData.fullName}`,
		});

		setNewAdminData({
			fullName: "",
			email: "",
			phone: "",
			password: "",
			role: "admin",
		});
	};

	const getRoleColor = (role: string) => {
		switch (role) {
			case "owner":
				return "bg-emerald-100 text-emerald-800";
			case "tenant":
				return "bg-blue-100 text-blue-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "approved":
				return "bg-emerald-100 text-emerald-800";
			case "rejected":
				return "bg-red-100 text-red-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const handleViewProof = async (filename: string) => {
		try {
			const res = await api.get(
				`/admin/owners/proof/${encodeURIComponent(filename)}`,
				{ responseType: "blob" }
			);
			const contentType =
				(res.headers &&
					(res.headers["content-type"] ||
						(res.headers as any).get?.("content-type"))) ||
				"application/octet-stream";
			const blob = new Blob([res.data as any], { type: contentType });
			const blobUrl = URL.createObjectURL(blob);
			window.open(blobUrl, "_blank");
		} catch (e: any) {
			toast({
				title: "Unable to open document",
				description: e?.response?.data?.message || "Unexpected error",
				variant: "destructive",
			});
		}
	};

	const handleDownloadProof = async (filename: string) => {
		try {
			const res = await api.get(
				`/admin/owners/proof/${encodeURIComponent(filename)}`,
				{ responseType: "blob" }
			);
			const contentType =
				(res.headers &&
					(res.headers["content-type"] ||
						(res.headers as any).get?.("content-type"))) ||
				"application/octet-stream";
			const blob = new Blob([res.data as any], { type: contentType });
			const blobUrl = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = blobUrl;
			link.download = filename;
			document.body.appendChild(link);
			link.click();
			link.remove();
			URL.revokeObjectURL(blobUrl);
		} catch (e: any) {
			toast({
				title: "Unable to download document",
				description: e?.response?.data?.message || "Unexpected error",
				variant: "destructive",
			});
		}
	};

	return (
		<DashboardLayout>
			<div className="space-y-6 p-4 sm:p-6 bg-gray-50 min-h-screen">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
					<div>
						<h1 className="text-xl font-semibold text-gray-900">
							User Registration Management
						</h1>
						<p className="text-sm text-gray-600">
							Review and approve new user registrations
						</p>
					</div>
					<Dialog>
						<DialogTrigger asChild>
							<Button className="border border-gray-300 hover:bg-gray-50 text-gray-700">
								<Plus className="h-4 w-4 mr-2" /> Create Admin
							</Button>
						</DialogTrigger>
						<DialogContent className="sm:max-w-md">
							<DialogHeader>
								<DialogTitle className="text-lg font-semibold text-gray-900">
									Create New Admin
								</DialogTitle>
								<DialogDescription className="text-sm text-gray-600">
									Add a new administrator to the system
								</DialogDescription>
							</DialogHeader>
							<div className="space-y-4 py-4">
								<div className="space-y-2">
									<Label
										htmlFor="adminFullName"
										className="text-sm text-gray-700"
									>
										Full Name
									</Label>
									<Input
										id="adminFullName"
										placeholder="Enter full name"
										value={newAdminData.fullName}
										onChange={(e) =>
											setNewAdminData({
												...newAdminData,
												fullName: e.target.value,
											})
										}
										className="text-sm"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="adminEmail" className="text-sm text-gray-700">
										Email
									</Label>
									<Input
										id="adminEmail"
										type="email"
										placeholder="admin@akeray.et"
										value={newAdminData.email}
										onChange={(e) =>
											setNewAdminData({
												...newAdminData,
												email: e.target.value,
											})
										}
										className="text-sm"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="adminPhone" className="text-sm text-gray-700">
										Phone
									</Label>
									<Input
										id="adminPhone"
										placeholder="+251911234567"
										value={newAdminData.phone}
										onChange={(e) =>
											setNewAdminData({
												...newAdminData,
												phone: e.target.value,
											})
										}
										className="text-sm"
									/>
								</div>
								<div className="space-y-2">
									<Label
										htmlFor="adminPassword"
										className="text-sm text-gray-700"
									>
										Password
									</Label>
									<Input
										id="adminPassword"
										type="password"
										placeholder="Create password"
										value={newAdminData.password}
										onChange={(e) =>
											setNewAdminData({
												...newAdminData,
												password: e.target.value,
											})
										}
										className="text-sm"
									/>
								</div>
								<Button
									onClick={handleCreateAdmin}
									className="w-full border border-gray-300 hover:bg-gray-50 text-gray-700"
								>
									Create Admin Account
								</Button>
							</div>
						</DialogContent>
					</Dialog>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-28">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">
									Pending Applications
								</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{pendingCount || 0}
								</p>
							</div>
							<div className="flex items-center justify-between">
								<div className="p-2 bg-gray-50 rounded-full">
									<Users className="h-5 w-5 text-yellow-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-28">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">
									Owner Applications
								</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{registrations.filter((r) => r.role === "owner").length}
								</p>
							</div>
							<div className="flex items-center justify-between">
								<div className="p-2 bg-gray-50 rounded-full">
									<User className="h-5 w-5 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-28">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">
									Tenant Applications
								</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{registrations.filter((r) => r.role === "tenant").length}
								</p>
							</div>
							<div className="flex items-center justify-between">
								<div className="p-2 bg-gray-50 rounded-full">
									<Users className="h-5 w-5 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:bg-gray-50 transition-colors duration-200 h-28">
						<CardContent className="p-4 flex flex-col justify-between h-full">
							<div>
								<p className="text-xs font-medium text-gray-600">
									Today's Applications
								</p>
								<p
									className="text-sm font-semibold text-gray-900"
									style={{ wordWrap: "break-word" }}
								>
									{todaysCount}
								</p>
							</div>
							<div className="flex items-center justify-between">
								<div className="p-2 bg-gray-50 rounded-full">
									<Calendar className="h-5 w-5 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-4">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search by name, phone, or email..."
							className="pl-10 text-sm"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-gray-50 text-gray-700"
								>
									<Filter className="h-4 w-4 mr-2" /> Role:{" "}
									{filterRole === "all" ? "All" : filterRole}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Role</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterRole("all")}>
									All Roles
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterRole("owner")}>
									Property Owner
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterRole("tenant")}>
									Tenant
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="outline"
									className="border-gray-300 hover:bg-gray-50 text-gray-700"
								>
									<Filter className="h-4 w-4 mr-2" /> Status:{" "}
									{filterStatus === "all" ? "All" : filterStatus}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Status
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("pending")}>
									Pending
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("approved")}>
									Approved
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("rejected")}>
									Rejected
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Registrations Table */}
				<Card className="border border-gray-200">
					<CardHeader>
						<CardTitle className="text-sm text-gray-900">
							Pending Registrations
						</CardTitle>
						<CardDescription className="text-xs text-gray-600">
							Review and approve new user applications
						</CardDescription>
					</CardHeader>
					<CardContent>
						{loading ? (
							<div className="py-8 flex items-center justify-center text-gray-500 text-sm">
								Loading...
							</div>
						) : registrations.length === 0 ? (
							<div className="py-8 text-center text-gray-600 text-sm">
								No registered users found.
							</div>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="text-xs">User</TableHead>
										<TableHead className="text-xs">Contact</TableHead>
										<TableHead className="text-xs">Role</TableHead>
										<TableHead className="text-xs">ID Number</TableHead>
										<TableHead className="text-xs">Submitted Date</TableHead>
										<TableHead className="text-xs">Status</TableHead>
										<TableHead className="text-xs text-right">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredRegistrations.map((registration) => (
										<TableRow
											key={registration.id}
											className="hover:bg-gray-50 transition-colors duration-200"
										>
											<TableCell>
												<div className="flex items-center space-x-2">
													<Avatar className="h-8 w-8 border border-blue-500">
														<AvatarImage
															src={
																registration.profileImage &&
																registration.profileImage !== ""
																	? registration.profileImage
																	: "/placeholder-user.jpg"
															}
															alt={registration.fullName}
														/>
														<AvatarFallback>
															{registration.fullName
																.split(" ")
																.map((n: string) => n[0])
																.join("")
																.toUpperCase()}
														</AvatarFallback>
													</Avatar>
													<div>
														<p
															className="font-medium text-gray-900 text-sm"
															style={{ wordWrap: "break-word" }}
														>
															{registration.fullName}
														</p>
														<p
															className="text-xs text-gray-500"
															style={{ wordWrap: "break-word" }}
														>
															Father: {registration.fatherName}
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="space-y-1">
													<div className="flex items-center space-x-2">
														<Phone className="h-3 w-3 text-gray-400" />
														<span
															className="text-sm"
															style={{ wordWrap: "break-word" }}
														>
															{registration.phone}
														</span>
													</div>
													{registration.email && (
														<div className="flex items-center space-x-2">
															<Mail className="h-3 w-3 text-gray-400" />
															<span
																className="text-sm"
																style={{ wordWrap: "break-word" }}
															>
																{registration.email}
															</span>
														</div>
													)}
												</div>
											</TableCell>
											<TableCell>
												<Badge className={getRoleColor(registration.role)}>
													{registration.role}
												</Badge>
											</TableCell>
											<TableCell>
												<span
													className="font-mono text-sm"
													style={{ wordWrap: "break-word" }}
												>
													{registration.idNumber}
												</span>
											</TableCell>
											<TableCell>
												<span
													className="text-sm"
													style={{ wordWrap: "break-word" }}
												>
													{new Date(
														registration.submittedDate
													).toLocaleDateString()}
												</span>
											</TableCell>
											<TableCell>
												<Badge className={getStatusColor(registration.status)}>
													{registration.status}
												</Badge>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex items-center justify-end space-x-2">
													<Dialog>
														<DialogTrigger asChild>
															<Button
																variant="ghost"
																size="sm"
																className="hover:bg-gray-50"
																onClick={() =>
																	setSelectedRegistration(registration)
																}
															>
																<Eye className="h-4 w-4" />
															</Button>
														</DialogTrigger>
													</Dialog>
													{registration.status === "pending" && (
														<>
															<Button
																variant="ghost"
																size="sm"
																className="text-emerald-600 hover:text-emerald-700"
																onClick={() => handleApprove(registration)}
															>
																<Check className="h-4 w-4" />
															</Button>
															<Button
																variant="ghost"
																size="sm"
																className="text-red-600 hover:text-red-700"
																onClick={() => handleRejectClick(registration)}
															>
																<X className="h-4 w-4" />
															</Button>
														</>
													)}
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>

				{/* Registration Details Modal */}
				{selectedRegistration && (
					<Dialog
						open={!!selectedRegistration}
						onOpenChange={() => setSelectedRegistration(null)}
					>
						<DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
							<DialogHeader>
								<DialogTitle className="text-lg font-semibold text-gray-900">
									Registration Details
								</DialogTitle>
								<DialogDescription className="text-sm text-gray-600">
									Review application for {selectedRegistration.fullName}
								</DialogDescription>
							</DialogHeader>
							<div className="space-y-6">
								{/* Personal Information */}
								<div>
									<h3 className="text-sm font-semibold text-gray-900 mb-2">
										Personal Information
									</h3>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										<div>
											<Label className="text-xs font-medium text-gray-600">
												Full Name
											</Label>
											<p
												className="font-medium text-sm"
												style={{ wordWrap: "break-word" }}
											>
												{selectedRegistration.fullName}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-gray-600">
												Father's Name
											</Label>
											<p
												className="font-medium text-sm"
												style={{ wordWrap: "break-word" }}
											>
												{selectedRegistration.fatherName}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-gray-600">
												ID Number
											</Label>
											<p
												className="font-mono text-sm"
												style={{ wordWrap: "break-word" }}
											>
												{selectedRegistration.idNumber}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-gray-600">
												Role
											</Label>
											<Badge
												className={getRoleColor(selectedRegistration.role)}
											>
												{selectedRegistration.role}
											</Badge>
										</div>
									</div>
								</div>

								{/* Contact Information */}
								<div>
									<h3 className="text-sm font-semibold text-gray-900 mb-2">
										Contact Information
									</h3>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										<div>
											<Label className="text-xs font-medium text-gray-600">
												Phone
											</Label>
											<p
												className="font-medium text-sm"
												style={{ wordWrap: "break-word" }}
											>
												{selectedRegistration.phone}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-gray-600">
												Email
											</Label>
											<p
												className="font-medium text-sm"
												style={{ wordWrap: "break-word" }}
											>
												{selectedRegistration.email || "Not provided"}
											</p>
										</div>
									</div>
								</div>

								{/* Role-specific Information */}
								{selectedRegistration.role === "owner" && (
									<div>
										<h3 className="text-sm font-semibold text-gray-900 mb-2">
											Property Owner Information
										</h3>
										<div className="grid grid-cols-1 gap-4">
											<div>
												<Label className="text-xs font-medium text-gray-600">
													Location
												</Label>
												<p
													className="font-medium text-sm"
													style={{ wordWrap: "break-word" }}
												>
													{selectedRegistration.location}
												</p>
											</div>
											{selectedRegistration.googleMapLink && (
												<div>
													<Label className="text-xs font-medium text-gray-600">
														Google Maps Link
													</Label>
													<p
														className="font-medium text-blue-600 text-sm truncate"
														style={{ wordWrap: "break-word" }}
													>
														{selectedRegistration.googleMapLink}
													</p>
												</div>
											)}
											<div>
												<Label className="text-xs font-medium text-gray-600">
													Ownership Proof
												</Label>
												{selectedRegistration.ownershipProof ? (
													<div className="flex gap-2">
														<Button
															variant="outline"
															className="text-sm"
															onClick={() =>
																handleViewProof(
																	selectedRegistration.ownershipProof
																)
															}
														>
															View Document
														</Button>
														<Button
															variant="secondary"
															className="text-sm"
															onClick={() =>
																handleDownloadProof(
																	selectedRegistration.ownershipProof
																)
															}
														>
															Download
														</Button>
													</div>
												) : (
													<p className="font-medium text-gray-500 text-sm">
														No document uploaded
													</p>
												)}
											</div>
										</div>
									</div>
								)}

								{selectedRegistration.role === "tenant" &&
									selectedRegistration.occupation && (
										<div>
											<h3 className="text-sm font-semibold text-gray-900 mb-2">
												Tenant Information
											</h3>
											<div>
												<Label className="text-xs font-medium text-gray-600">
													Occupation
												</Label>
												<p
													className="font-medium text-sm"
													style={{ wordWrap: "break-word" }}
												>
													{selectedRegistration.occupation}
												</p>
											</div>
										</div>
									)}

								{/* Actions */}
								{selectedRegistration.status === "pending" && (
									<div className="flex space-x-4">
										<Button
											className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700"
											onClick={() => {
												handleApprove(selectedRegistration);
												setSelectedRegistration(null);
											}}
										>
											<Check className="h-4 w-4 mr-2" /> Approve Application
										</Button>
										<Button
											variant="destructive"
											className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700"
											onClick={() => {
												handleRejectClick(selectedRegistration);
												setSelectedRegistration(null);
											}}
										>
											<X className="h-4 w-4 mr-2" /> Reject Application
										</Button>
									</div>
								)}
							</div>
						</DialogContent>
					</Dialog>
				)}

				{/* Reject Modal */}
				{showRejectModal && (
					<div className="fixed inset-0 flex z-50 items-center justify-center bg-black bg-opacity-30">
						<div className="bg-white rounded-lg shadow-lg p-4 w-full max-w-md">
							<h2 className="text-sm font-semibold mb-2 text-gray-900">
								Reject Application
							</h2>
							<p className="mb-2 text-xs text-gray-600">
								Enter a reason for rejection (sent to user):
							</p>
							<textarea
								className="w-full min-h-[72px] border border-gray-300 rounded px-2 py-1 mb-2 text-sm"
								value={rejectReason}
								onChange={(e) => setRejectReason(e.target.value)}
								placeholder="Type rejection reason (optional)"
							/>
							<div className="flex justify-end space-x-2">
								<Button
									variant="outline"
									className="text-sm border border-gray-300 hover:bg-gray-50 text-gray-700"
									onClick={handleRejectCancel}
								>
									Cancel
								</Button>
								<Button
									variant="destructive"
									className="text-sm border border-gray-300 hover:bg-gray-50 text-gray-700"
									onClick={handleRejectConfirm}
								>
									Reject
								</Button>
							</div>
						</div>
					</div>
				)}
			</div>
		</DashboardLayout>
	);
}
