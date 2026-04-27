"use client";

import { useState, useEffect } from "react";
import {
	Users,
	Plus,
	Search,
	Filter,
	Eye,
	Edit,
	Trash2,
	Mail,
	Phone,
	Shield,
	UserCheck,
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
import api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function UsersPage() {
	const [searchTerm, setSearchTerm] = useState("");
	const [filterRole, setFilterRole] = useState("all");
	const [filterStatus, setFilterStatus] = useState("all");
	const { toast } = useToast();
	const [users, setUsers] = useState<any[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	const mapStatus = (s: any): "active" | "inactive" | "pending" => {
		const v = String(s || "").toLowerCase();
		if (v === "approved") return "active";
		if (v === "rejected") return "inactive";
		return "pending";
	};

	useEffect(() => {
		const fetchUsers = async () => {
			setLoading(true);
			setError("");
			try {
				const [ownersRes, tenantsRes] = await Promise.all([
					api.get("/admin/owners"),
					api.get("/admin/tenant"),
				]);
				const owners = Array.isArray(ownersRes.data) ? ownersRes.data : [];
				const tenants = Array.isArray(tenantsRes.data) ? tenantsRes.data : [];

				const mappedOwners = owners.map((o: any) => ({
					id: o.id,
					name: `${o.firstname ?? ""} ${o.lastname ?? ""}`.trim(),
					email: o.email ?? "",
					phone: o.phone ?? "",
					role: "owner",
					status: mapStatus(o.status),
					property:
						o.properties && Array.isArray(o.properties)
							? `${o.properties.length} Properties`
							: "-",
					joinDate: o.createdAt ?? o.updatedAt ?? new Date().toISOString(),
					avatar: "/placeholder-user.jpg",
				}));

				const mappedTenants = tenants.map((t: any) => ({
					id: t.id,
					name: `${t.firstname ?? ""} ${t.lastname ?? ""}`.trim(),
					email: t.email ?? "",
					phone: t.phone ?? "",
					role: "tenant",
					status: mapStatus(t.status),
					property: "-",
					joinDate: t.createdAt ?? t.updatedAt ?? new Date().toISOString(),
					profileImage: t.profileImage || "/placeholder-user.jpg",
				}));

				setUsers([...mappedOwners, ...mappedTenants]);
			} catch (e: any) {
				setError(e?.response?.data?.message || "Failed to load users");
			} finally {
				setLoading(false);
			}
		};
		fetchUsers();
	}, []);

	const filteredUsers = users.filter((user) => {
		const matchesSearch =
			user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
			user.phone.includes(searchTerm);
		const matchesRole = filterRole === "all" || user.role === filterRole;
		const matchesStatus =
			filterStatus === "all" || user.status === filterStatus;
		return matchesSearch && matchesRole && matchesStatus;
	});

	const handleDelete = async (user: any) => {
		try {
			if (user.role === "owner") {
				await api.delete(`/admin/owners/${user.id}`);
			} else if (user.role === "tenant") {
				await api.delete(`/admin/tenant/${user.id}`);
			} else {
				toast({
					title: "Delete not supported",
					description: "Only owners and tenants can be deleted here.",
				});
				return;
			}
			setUsers((prev) =>
				prev.filter((u) => u.id !== user.id || u.role !== user.role)
			);
			toast({ title: "User deleted" });
		} catch (e: any) {
			toast({
				title: "Delete failed",
				description: e?.response?.data?.message || "Unexpected error",
				variant: "destructive",
			});
		}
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
				return "bg-gray-100 text-gray-800";
		}
	};

	const getRoleIcon = (role: string) => {
		switch (role) {
			case "admin":
				return Shield;
			case "owner":
				return UserCheck;
			case "tenant":
				return Users;
			default:
				return Users;
		}
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="space-y-6 px-2 sm:px-4">
					<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
						<div>
							<Skeleton className="h-8 w-40 mb-2" />
							<Skeleton className="h-4 w-60" />
						</div>
						<Skeleton className="h-10 w-32" />
					</div>
					<div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
						{[...Array(4)].map((_, i) => (
							<Skeleton key={i} className="h-24 rounded-lg" />
						))}
					</div>
					<Card>
						<CardContent className="p-4">
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-64 w-full mt-4" />
						</CardContent>
					</Card>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="text-center py-8 px-2 sm:px-4">
					<AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-4" />
					<h1 className="text-xl font-bold text-red-600 mb-2">
						Error Loading Users
					</h1>
					<p className="text-sm text-gray-600 mb-4">{error}</p>
					<Button
						onClick={() => window.location.reload()}
						className="bg-red-600 hover:bg-red-700 text-white"
					>
						Retry
					</Button>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-6 px-2 sm:px-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
					<div>
						<h1 className="text-2xl font-bold text-gray-900 mb-1">Users</h1>
						<p className="text-sm text-gray-600">
							Manage all system users - owners, tenants, and administrators
						</p>
					</div>
					<Button
						asChild
						className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 hover:scale-105 transition-transform duration-200"
					>
						<Link href="/dashboard/admin/users/new">
							<Plus className="h-4 w-4 mr-2" />
							Add User
						</Link>
					</Button>
				</div>

				{/* Stats Cards */}
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<Users className="h-6 w-6 text-blue-600" />
								<div>
									<p className="text-lg font-bold">{users.length}</p>
									<p className="text-xs text-gray-600">Total Users</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<UserCheck className="h-6 w-6 text-purple-600" />
								<div>
									<p className="text-lg font-bold">
										{users.filter((u) => u.role === "owner").length}
									</p>
									<p className="text-xs text-gray-600">Owners</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<Users className="h-6 w-6 text-green-600" />
								<div>
									<p className="text-lg font-bold">
										{users.filter((u) => u.role === "tenant").length}
									</p>
									<p className="text-xs text-gray-600">Tenants</p>
								</div>
							</div>
						</CardContent>
					</Card>
					<Card>
						<CardContent className="p-4">
							<div className="flex items-center space-x-2">
								<UserCheck className="h-6 w-6 text-green-600" />
								<div>
									<p className="text-lg font-bold">
										{users.filter((u) => u.status === "active").length}
									</p>
									<p className="text-xs text-gray-600">Active Users</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Search and Filter */}
				<div className="flex flex-col sm:flex-row gap-4">
					<div className="relative flex-1">
						<Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
						<Input
							placeholder="Search users by name, email, or phone..."
							className="pl-10 text-sm"
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
						/>
					</div>
					<div className="flex space-x-2">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="outline" className="text-sm">
									<Filter className="h-4 w-4 mr-2" />
									Role: {filterRole === "all" ? "All" : filterRole}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Role</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterRole("all")}>
									All Roles
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterRole("owner")}>
									Owners
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterRole("tenant")}>
									Tenants
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterRole("admin")}>
									Admins
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="outline" className="text-sm">
									<Filter className="h-4 w-4 mr-2" />
									Status: {filterStatus === "all" ? "All" : filterStatus}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={() => setFilterStatus("all")}>
									All Status
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("active")}>
									Active
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("inactive")}>
									Inactive
								</DropdownMenuItem>
								<DropdownMenuItem onClick={() => setFilterStatus("pending")}>
									Pending
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>

				{/* Users Table */}
				<Card>
					<CardHeader>
						<CardTitle className="text-lg">All Users</CardTitle>
						<CardDescription className="text-xs">
							A list of all users in the system with their roles and status
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>User</TableHead>
									<TableHead>Contact</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Property/Units</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Join Date</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredUsers.map((user) => {
									const RoleIcon = getRoleIcon(user.role);
									return (
										<TableRow key={user.id} className="hover:bg-gray-50">
											<TableCell>
												<div className="flex items-center space-x-2">
													<Avatar className="h-8 w-8">
														<AvatarImage
															src={user.profileImage || "/placeholder-user.jpg"}
														/>
														<AvatarFallback>
															{user.name
																.split(" ")
																.map((n: string) => n[0])
																.join("")}
														</AvatarFallback>
													</Avatar>
													<div>
														<p className="text-sm font-medium text-gray-900">
															{user.name}
														</p>
														<p className="text-xs text-gray-500">
															ID: {user.id}
														</p>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="space-y-1">
													<div className="flex items-center space-x-1.5">
														<Mail className="h-4 w-4 text-gray-400" />
														<span className="text-sm">{user.email}</span>
													</div>
													<div className="flex items-center space-x-1.5">
														<Phone className="h-4 w-4 text-gray-400" />
														<span className="text-sm">{user.phone}</span>
													</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-1.5">
													<RoleIcon className="h-4 w-4" />
													<Badge
														className={getRoleColor(user.role) + " text-xs"}
													>
														{user.role}
													</Badge>
												</div>
											</TableCell>
											<TableCell>
												<span className="text-sm text-gray-600">
													{user.property}
												</span>
											</TableCell>
											<TableCell>
												<Badge
													className={getStatusColor(user.status) + " text-xs"}
												>
													{user.status}
												</Badge>
											</TableCell>
											<TableCell>
												<span className="text-sm text-gray-600">
													{new Date(user.joinDate).toLocaleDateString()}
												</span>
											</TableCell>
											<TableCell className="text-right">
												<div className="flex items-center justify-end space-x-1">
													<Button variant="ghost" size="sm" asChild>
														<Link href={`/dashboard/admin/users/${user.id}`}>
															<Eye className="h-4 w-4" />
														</Link>
													</Button>
													<Button variant="ghost" size="sm" asChild>
														<Link
															href={`/dashboard/admin/users/${user.id}/edit`}
														>
															<Edit className="h-4 w-4" />
														</Link>
													</Button>
													<AlertDialog>
														<AlertDialogTrigger asChild>
															<Button
																variant="ghost"
																size="sm"
																className="text-red-600 hover:text-red-700"
															>
																<Trash2 className="h-4 w-4" />
															</Button>
														</AlertDialogTrigger>
														<AlertDialogContent>
															<AlertDialogHeader>
																<AlertDialogTitle>Delete User</AlertDialogTitle>
																<AlertDialogDescription>
																	Are you sure you want to delete {user.name}?
																	This action cannot be undone.
																</AlertDialogDescription>
															</AlertDialogHeader>
															<AlertDialogFooter>
																<AlertDialogCancel>Cancel</AlertDialogCancel>
																<AlertDialogAction
																	className="bg-red-600 hover:bg-red-700 text-white"
																	onClick={() => handleDelete(user)}
																>
																	Delete
																</AlertDialogAction>
															</AlertDialogFooter>
														</AlertDialogContent>
													</AlertDialog>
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
				{filteredUsers.length === 0 && (
					<Card className="text-center py-6">
						<CardContent>
							<Users className="h-10 w-10 text-gray-400 mx-auto mb-3" />
							<h3 className="text-base font-medium text-gray-900 mb-1">
								No users found
							</h3>
							<p className="text-sm text-gray-600 mb-3">
								{searchTerm || filterRole !== "all" || filterStatus !== "all"
									? "Try adjusting your search or filter criteria."
									: "Get started by adding your first user."}
							</p>
							{!searchTerm &&
								filterRole === "all" &&
								filterStatus === "all" && (
									<Button
										asChild
										className="bg-emerald-600 hover:bg-emerald-700 text-white"
									>
										<Link href="/dashboard/admin/users/new">
											<Plus className="h-4 w-4 mr-2" />
											Add User
										</Link>
									</Button>
								)}
						</CardContent>
					</Card>
				)}
			</div>
		</DashboardLayout>
	);
}
