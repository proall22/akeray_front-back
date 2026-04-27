"use client";

import React, { useState, useEffect } from "react";
import {
	Home,
	Users,
	Building,
	FileText,
	CreditCard,
	Wrench,
	BarChart3,
	TrendingUp,
	Bell,
	Settings,
	LogOut,
	Menu,
	User,
	ChevronDown,
	Building2,
	ShoppingCart,
	LayoutDashboard,
	ClipboardSignature,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import Link from "next/link";
import { usePathname, useRouter, useParams } from "next/navigation";
import { cn } from "@/lib/utils";
import NotificationDropdown from "@/components/notification-dropdown";

type User = {
	firstname: string;
	lastname?: string;
	email: string;
	role: "admin" | "owner" | "tenant";
	id?: string;
	profileImage?: string | null;
};

interface DashboardLayoutProps {
	children: React.ReactNode;
}

function getRoleColor(role: User["role"]) {
	switch (role) {
		case "admin":
			return "bg-red-600 text-white";
		case "owner":
			return "bg-blue-600 text-white";
		case "tenant":
			return "bg-green-600 text-white";
		default:
			return "bg-gray-400 text-white";
	}
}

function getRoleLabel(role: User["role"]) {
	switch (role) {
		case "admin":
			return "Administrator";
		case "owner":
			return "Owner";
		case "tenant":
			return "Tenant";
		default:
			return "User";
	}
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const [unauthorized, setUnauthorized] = useState(false);
	const [user, setUser] = useState<User | null>(null);
	const [loading, setLoading] = useState(true);

	const pathname = usePathname();
	const router = useRouter();
	const params = useParams();

	const { role: routeRole, id: routeId } = params;

	useEffect(() => {
		const fetchUser = async () => {
			try {
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No token found");

				const res = await fetch("http://localhost:5000/auth/me", {
					headers: { Authorization: `Bearer ${token}` },
				});

				if (res.status === 401) {
					localStorage.removeItem("accessToken");
					router.push("/login");
					return;
				}

				if (!res.ok) {
					throw new Error("Failed to fetch user");
				}

				const userData: User = await res.json();
				console.log("Fetched user data:", userData);

				const profileImage = userData.profileImage || null;

				if (routeRole && routeId) {
					if (
						userData.role !== routeRole ||
						userData.id?.toString() !== routeId?.toString()
					) {
						localStorage.removeItem("accessToken");
						router.push("/login");
						return;
					}
				}

				setUser({ ...userData, profileImage });
			} catch (err) {
				console.error("Fetch user failed:", err);
				localStorage.removeItem("accessToken");
				router.push("/login");
			} finally {
				setLoading(false);
			}
		};
		fetchUser();
	}, [router, routeRole, routeId]);

	useEffect(() => {
		setSidebarOpen(false);
	}, [pathname]);

	const handleLogout = () => {
		localStorage.removeItem("accessToken");
		router.push("/login");
	};

	if (loading) {
		return (
			<div className="flex flex-col justify-center items-center min-h-screen space-y-4 bg-background">
				<div className="w-10 h-10 border-4 border-primaryBlue-100 border-t-primaryBlue-600 rounded-full animate-spin"></div>
				<p className="text-primaryBlue-600 text-sm font-bold animate-pulse">
					Loading...
				</p>
			</div>
		);
	}

	if (!user) {
		return (
			<div className="flex items-center justify-center min-h-screen bg-background px-4">
				<div className="bg-card shadow-2xl rounded-2xl p-8 max-w-md w-full text-center space-y-6 border border-border">
					<div className="flex justify-center">
						<div className="w-8 h-8 border-4 border-transparent border-t-primary-500 rounded-full animate-spin"></div>
					</div>
					<div>
						<h2 className="text-xl font-bold text-foreground flex items-center justify-center gap-2">
							🔒 Access Denied
						</h2>
						<p className="text-sm text-muted-foreground mt-2">
							You don’t have permission to view this page. If you believe this
							is an error, please contact support.
						</p>
					</div>
					<div>
						<button
							className="mt-4 px-4 py-2 bg-primary-500 text-white text-sm font-medium rounded hover:bg-primary-600 transition-colors"
							onClick={() => window.location.reload()}
						>
							Retry
						</button>
					</div>
				</div>
			</div>
		);
	}

	const userId = user.id;
	const displayName = `${user.firstname} ${user.lastname ?? ""}`;
	const navigationItems = {
		admin: [
			{ name: "Dashboard", href: `/dashboard/admin`, icon: Home },
			{ name: "Users", href: `/dashboard/admin/users`, icon: Users },
			{ name: "Register", href: `/dashboard/admin/register`, icon: User },
			{
				name: "Properties",
				href: `/dashboard/admin/properties`,
				icon: Building,
			},
			{
				name: "Track Rental Payments",
				href: `/dashboard/admin/payments`,
				icon: CreditCard,
			},
			{
				name: "Sales and Purchase Request",
				href: `/dashboard/admin/sales`,
				icon: TrendingUp,
			},
			{
				name: "Leases",
				href: `/dashboard/admin/leases`,
				icon: ClipboardSignature,
			},
			{ name: "Invoices", href: "/dashboard/admin/invoices", icon: FileText },
			{
				name: "Maintenance",
				href: `/dashboard/admin/maintenance`,
				icon: Wrench,
			},
			{ name: "Reports", href: `/dashboard/admin/reports`, icon: BarChart3 },
			{
				name: "Notifications",
				href: `/dashboard/admin/notifications`,
				icon: Bell,
			},
			{ name: "Settings", href: `/dashboard/admin/settings`, icon: Settings },
		],
		owner: userId
			? [
					{
						name: "Dashboard",
						href: `/dashboard/owner`,
						icon: LayoutDashboard,
					},
					{
						name: "Properties",
						href: `/dashboard/owner/properties`,
						icon: Building,
					},
					{
						name: "Leases",
						href: `/dashboard/owner/leases`,
						icon: ClipboardSignature,
					},
					{
						name: "Track Rental Payments",
						href: `/dashboard/owner/payments`,
						icon: CreditCard,
					},
					{
						name: "Sales and Purchase Request",
						href: `/dashboard/owner/sales`,
						icon: TrendingUp,
					},
					{
						name: "Invoices",
						href: "/dashboard/owner/invoices",
						icon: FileText,
					},
					{
						name: "Business Setup",
						href: "/dashboard/owner/business-setup",
						icon: Settings,
					},
					{
						name: "Maintenance",
						href: `/dashboard/owner/maintenance`,
						icon: Wrench,
					},
					{
						name: "Reports",
						href: `/dashboard/owner/reports`,
						icon: BarChart3,
					},
					{
						name: "Notifications",
						href: `/dashboard/owner/notifications`,
						icon: Bell,
					},
			  ]
			: [],
		tenant: userId
			? [
					{
						name: "Dashboard",
						href: `/dashboard/tenant`,
						icon: LayoutDashboard,
					},
					{
						name: "My Properties",
						href: `/dashboard/tenant/my-properties`,
						icon: Building,
					},
					{
						name: "Find Your Home",
						href: `/dashboard/tenant/properties`,
						icon: Home,
					},
					{
						name: "Track Rental Payments",
						href: `/dashboard/tenant/payments`,
						icon: CreditCard,
					},
					{
						name: "Purchase Requests",
						href: `/dashboard/tenant/purchase-requests`,
						icon: ShoppingCart,
					},
					{
						name: "Lease",
						href: `/dashboard/tenant/lease`,
						icon: ClipboardSignature,
					},
					{
						name: "Invoices",
						href: "/dashboard/tenant/invoices",
						icon: FileText,
					},
					{
						name: "Maintenance",
						href: `/dashboard/tenant/maintenance`,
						icon: Wrench,
					},
					{
						name: "Notifications",
						href: `/dashboard/tenant/notifications`,
						icon: Bell,
					},
			  ]
			: [],
	};

	const navigation = navigationItems[user.role] || [];

	return (
		<div className="min-h-screen bg-background">
			{/* Desktop Sidebar */}
			<div className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-64 lg:flex-col">
				<div className="flex grow flex-col gap-y-5 overflow-y-auto bg-card border-r border-border px-4 py-4 shadow-xl">
					{/* Logo */}
					<div className="flex h-16 shrink-0 items-center">
						<div className="flex items-center space-x-3">
							<div className="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center shadow-sm relative hover:shadow-md transition-shadow">
								<Building2 className="h-5 w-5 text-white" />
								<div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
									<span className="text-xs font-bold text-gray-800">A</span>
								</div>
							</div>
							<div>
								<span className="font-bold text-lg text-primaryBlue-600">
									Akeray PMS
								</span>
								<p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">
									Real Estate Management
								</p>
							</div>
						</div>
					</div>

					{/* Navigation */}
					<nav className="flex flex-1 flex-col">
						<ul role="list" className="flex flex-1 flex-col gap-y-2">
							<li>
								<ul role="list" className="-mx-2 space-y-1">
									{navigation.map((item) => {
										const isActive = pathname === item.href;
										return (
											<li key={item.name}>
												<Link
													href={item.href}
													className={cn(
														"group flex gap-x-3 rounded-lg p-2 text-sm font-medium leading-5 transition-all duration-200",
														isActive
															? "bg-primaryBlue-50 text-primaryBlue-600 dark:bg-primaryBlue-900/20"
															: "text-muted-foreground hover:bg-muted hover:text-primaryBlue-600"
													)}
												>
													<item.icon
														className={cn(
															"h-5 w-5 shrink-0 transition-colors",
															isActive
																? "text-primary-500"
																: "text-gray-400 group-hover:text-primary-500"
														)}
													/>
													<span className="truncate">{item.name}</span>
												</Link>
											</li>
										);
									})}
								</ul>
							</li>
						</ul>
					</nav>

					{/* User Profile */}
					<div className="mt-auto">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="ghost"
									className="w-full justify-start p-2 h-auto hover:bg-muted rounded-xl transition-colors"
								>
									<div className="flex items-center space-x-2 w-full">
										<Avatar className="h-9 w-9 ring-2 ring-border shadow-sm">
											<AvatarImage
												src={user.profileImage || "/placeholder-user.jpg"}
												alt="User Avatar"
												onError={(e) => {
													e.currentTarget.src = "/placeholder-user.jpg";
												}}
											/>
											<AvatarFallback className="bg-primary-500 text-white font-medium text-sm">
												{(user.firstname?.[0] ?? "") +
													(user.lastname?.[0] ?? "")}
											</AvatarFallback>
										</Avatar>
										<div className="flex-1 text-left">
											<p className="text-sm font-bold text-foreground truncate">
												{displayName}
											</p>
											<div className="flex items-center space-x-1">
												<Badge
													className={cn("text-[10px] uppercase font-bold", getRoleColor(user.role))}
												>
													{getRoleLabel(user.role)}
												</Badge>
											</div>
										</div>
										<ChevronDown className="h-4 w-4 text-muted-foreground" />
									</div>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent
								align="end"
								className="w-56 bg-card border-border shadow-2xl"
							>
								<DropdownMenuLabel className="text-center">
									<div className="font-medium text-sm">{displayName}</div>
									<div className="text-xs text-gray-500">
										{user.email || `${user.role}@akeray.et`}
									</div>
								</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<DropdownMenuItem className="cursor-pointer" asChild>
									<Link
										href={`/dashboard/${user.role}/profile`}
										className="flex items-center"
									>
										<User className="mr-2 h-4 w-4" />
										Profile
									</Link>
								</DropdownMenuItem>
								<DropdownMenuItem className="cursor-pointer" asChild>
									<Link
										href={`/dashboard/${user.role}/settings`}
										className="flex items-center"
									>
										<Settings className="mr-2 h-4 w-4" />
										Settings
									</Link>
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									className="text-red-600 cursor-pointer"
									onClick={handleLogout}
								>
									<LogOut className="mr-2 h-4 w-4" />
									Logout
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				</div>
			</div>

			{/* Mobile Sidebar */}
			<Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
				<SheetContent
					side="left"
					className="w-64 p-0 bg-card border-r border-border"
				>
					<div className="flex grow flex-col gap-y-5 overflow-y-auto px-4 py-4">
						{/* Logo */}
						<div className="flex h-16 shrink-0 items-center">
							<div className="flex items-center space-x-3">
								<div className="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center shadow-sm relative hover:shadow-md transition-shadow">
									<Building2 className="h-5 w-5 text-white" />
									<div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
										<span className="text-xs font-bold text-gray-800">A</span>
									</div>
								</div>
								<div>
									<span className="font-semibold text-lg text-primary-500">
										Akeray PMS
									</span>
									<p className="text-xs text-gray-600">
										Property Management System
									</p>
								</div>
							</div>
						</div>

						{/* Navigation */}
						<nav className="flex flex-1 flex-col">
							<ul role="list" className="flex flex-1 flex-col gap-y-2">
								<li>
									<ul role="list" className="-mx-2 space-y-1">
										{navigation.map((item) => {
											const isActive = pathname === item.href;
											return (
												<li key={item.name}>
													<Link
														href={item.href}
														className={cn(
															"group flex gap-x-3 rounded-lg p-2 text-sm font-medium leading-5 transition-all duration-200",
															isActive
																? "bg-primaryBlue-50 text-primaryBlue-600 dark:bg-primaryBlue-900/20"
																: "text-muted-foreground hover:bg-muted hover:text-primaryBlue-600"
														)}
														onClick={() => setSidebarOpen(false)}
													>
														<item.icon
															className={cn(
																"h-5 w-5 shrink-0 transition-colors",
																isActive
																	? "text-primary-500"
																	: "text-gray-400 group-hover:text-primary-500"
															)}
														/>
														<span className="truncate">{item.name}</span>
													</Link>
												</li>
											);
										})}
									</ul>
								</li>
							</ul>
						</nav>
					</div>
				</SheetContent>
			</Sheet>

			{/* Main content */}
			<div className="lg:pl-64">
				{/* Top header */}
				<div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-card/80 backdrop-blur-md px-2 sm:px-4 lg:px-6 shadow-sm">
					<Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
						<SheetTrigger asChild>
							<Button
								variant="ghost"
								size="sm"
								className="lg:hidden hover:bg-gray-50"
							>
								<Menu className="h-5 w-5" />
								<span className="sr-only">Open sidebar</span>
							</Button>
						</SheetTrigger>
					</Sheet>

					<div className="flex flex-1 gap-x-4 self-stretch sm:gap-x-6">
						<div className="flex flex-1 items-center">
							<div className="text-sm text-muted-foreground">
								<span className="font-medium">Welcome,</span>{" "}
								<span className="font-bold text-primaryBlue-600">
									{displayName.split(" ")[0]}
								</span>
							</div>
						</div>
						<div className="flex items-center gap-x-2 sm:gap-x-4">
							<NotificationDropdown userRole={user.role} />
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant="ghost"
										size="sm"
										className="relative hover:bg-muted rounded-xl"
									>
										<Avatar className="h-8 w-8 ring-2 ring-border">
											<AvatarImage
												src={user.profileImage || "/placeholder-user.jpg"}
											/>
											<AvatarFallback className="bg-primary-500 text-white font-medium text-sm">
												{(user.firstname?.[0] ?? "") +
													(user.lastname?.[0] ?? "")}
											</AvatarFallback>
										</Avatar>
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent
									align="end"
									className="w-56 bg-card border-border shadow-2xl"
								>
									<DropdownMenuLabel className="text-center">
										<div className="font-medium text-sm">{displayName}</div>
										<div className="text-xs text-gray-500">
											{user.email || `${user.role}@akeray.et`}
										</div>
									</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuItem className="cursor-pointer" asChild>
										<Link
											href={`/dashboard/${user.role}/profile`}
											className="flex items-center"
										>
											<User className="mr-2 h-4 w-4" />
											Profile
										</Link>
									</DropdownMenuItem>
									<DropdownMenuItem className="cursor-pointer" asChild>
										<Link
											href={`/dashboard/${user.role}/settings`}
											className="flex items-center"
										>
											<Settings className="mr-2 h-4 w-4" />
											Settings
										</Link>
									</DropdownMenuItem>
									<DropdownMenuSeparator />
									<DropdownMenuItem
										className="text-red-600 cursor-pointer"
										onClick={handleLogout}
									>
										<LogOut className="mr-2 h-4 w-4" />
										Logout
									</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				</div>

				{/* Page content */}
				<main className="py-6 px-2 sm:px-4 lg:px-6">
					<div>{children}</div>
				</main>
			</div>
		</div>
	);
}
