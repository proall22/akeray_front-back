"use client";

import { useState, useEffect, useRef } from "react";
import {
	User,
	Save,
	Mail,
	Phone,
	Camera,
	Edit,
	Home,
	Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface TenantProfile {
	id: number;
	email: string;
	firstname: string | null;
	lastname: string | null;
	phone: string | null;
	occupation: string | null;
	address: string | null;
	bio: string | null;
	emergencyContactName: string | null;
	emergencyContactPhone: string | null;
	emergencyContactRelation: string | null;
	createdAt: string;
	updatedAt: string;
	verified: boolean;
	status: "PENDING" | "APPROVED" | "REJECTED";
	profileImage: string | null;
}

interface Payment {
	id: number;
	amount: number;
	date: string;
}

interface MaintenanceRequest {
	id: number;
	description: string;
	status: string;
	createdAt: string;
}

interface RentalInfo {
	activeLeases: number;
	membershipDuration: string;
}

interface TenantStats {
	activeLeases: number;
	totalPayments: number;
	maintenanceRequests: number;
	membershipDuration: string;
}

interface Lease {
	id: string;
	startDate: string;
	endDate: string;
	rentAmount: number;
	status: string;
	propertyName: string;
	unitNumber: string;
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

export default function TenantProfilePage() {
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [errors, setErrors] = useState<{
		firstname?: string;
		lastname?: string;
		email?: string;
		phone?: string;
	}>({});
	const [formData, setFormData] = useState<TenantProfile | null>(null);
	const [leases, setLeases] = useState<Lease[]>([]);
	const [isEditing, setIsEditing] = useState(false);
	const [stats, setStats] = useState<TenantStats>({
		activeLeases: 0,
		totalPayments: 0,
		maintenanceRequests: 0,
		membershipDuration: "",
	});
	const fileInputRef = useRef<HTMLInputElement | null>(null);
	const { toast } = useToast();

	useEffect(() => {
		async function fetchTenantData() {
			const token =
				localStorage.getItem("token") || localStorage.getItem("accessToken");
			if (!token) {
				setError("You must be logged in to view this data.");
				setIsLoading(false);
				return;
			}

			try {
				const [
					profileRes,
					paymentsRes,
					maintenanceRes,
					rentalInfoRes,
					leasesRes,
				] = await Promise.all([
					api.get<TenantProfile>("/auth/me", {
						headers: { Authorization: `Bearer ${token}` },
					}),
					api.get<Payment[]>("/tenant/payments", {
						headers: { Authorization: `Bearer ${token}` },
					}),
					api.get<MaintenanceRequest[]>("/tenant/maintenance", {
						headers: { Authorization: `Bearer ${token}` },
					}),
					api.get<RentalInfo>("/tenant/rental-info", {
						headers: { Authorization: `Bearer ${token}` },
					}),
					api.get<Lease[]>("/tenant/leases", {
						headers: { Authorization: `Bearer ${token}` },
					}),
				]);

				setFormData(profileRes.data);
				setLeases(leasesRes.data);
				setStats({
					activeLeases: leasesRes.data.length,
					totalPayments: paymentsRes.data.length || 0,
					maintenanceRequests: maintenanceRes.data.length || 0,
					membershipDuration: profileRes.data.createdAt
						? new Date(profileRes.data.createdAt).toLocaleDateString()
						: "N/A",
				});
				setError("");
			} catch (err: any) {
				setError(
					err.response?.data?.message || "Failed to load tenant profile data."
				);
			} finally {
				setIsLoading(false);
			}
		}

		fetchTenantData();
	}, [toast]);

	const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		if (!e.target.files?.[0]) return;
		const file = e.target.files[0];
		if (!file.type.startsWith("image/")) {
			toast({
				title: "Invalid file type",
				description: "Only image files are allowed",
				variant: "destructive",
			});
			return;
		}
		if (file.size > 5 * 1024 * 1024) {
			toast({
				title: "File too large",
				description: "Maximum file size is 5MB",
				variant: "destructive",
			});
			return;
		}

		const formPayload = new FormData();
		formPayload.append("profileImage", file);

		try {
			setIsLoading(true);
			const token =
				localStorage.getItem("token") || localStorage.getItem("accessToken");
			const response = await api.post<{ profileImageUrl: string }>(
				"/upload-profile-image",
				formPayload,
				{
					headers: {
						"Content-Type": "multipart/form-data",
						Authorization: `Bearer ${token}`,
					},
				}
			);

			const imageUrl = response.data.profileImageUrl.startsWith("http")
				? response.data.profileImageUrl
				: `http://localhost:5000${response.data.profileImageUrl}`;

			setFormData((prev) =>
				prev ? { ...prev, profileImage: imageUrl } : prev
			);

			toast({
				title: "Avatar Updated",
				description: "Profile image uploaded successfully",
			});
		} catch (err) {
			toast({
				title: "Upload Failed",
				description: "Failed to upload profile image",
				variant: "destructive",
			});
		} finally {
			setIsLoading(false);
		}
	};

	const handleButtonClick = () => {
		fileInputRef.current?.click();
	};

	const handleInputChange = (field: keyof TenantProfile, value: string) => {
		setFormData((prev) => (prev ? { ...prev, [field]: value || null } : prev));
		setErrors((prev) => ({ ...prev, [field]: "" }));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");
		setErrors({});

		if (!formData) {
			setError("No profile data available to update.");
			setIsLoading(false);
			return;
		}

		const newErrors: typeof errors = {};
		if (!formData.firstname?.trim())
			newErrors.firstname = "First name is required.";
		if (!formData.lastname?.trim())
			newErrors.lastname = "Last name is required.";
		if (!formData.email?.trim()) newErrors.email = "Email is required.";
		if (!formData.phone?.trim()) newErrors.phone = "Phone number is required.";

		if (Object.keys(newErrors).length > 0) {
			setErrors(newErrors);
			setIsLoading(false);
			return;
		}

		try {
			const token =
				localStorage.getItem("token") || localStorage.getItem("accessToken");
			await api.patch("/tenant/me", formData, {
				headers: { Authorization: `Bearer ${token}` },
			});
			setIsEditing(false);
			toast({
				title: "Profile Updated Successfully",
				description: "Your profile information has been updated",
			});
		} catch (err: any) {
			setError(err.response?.data?.message || "Failed to update profile.");
		} finally {
			setIsLoading(false);
		}
	};

	if (isLoading || !formData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<User className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading profile details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Tenant Profile
							</h1>
							<p className="text-sm text-gray-600">
								Manage your tenant profile and personal information
							</p>
							<p className="text-xs text-gray-500">
								Keep your profile updated for better rental applications
							</p>
						</div>
						<Button
							onClick={() => setIsEditing(!isEditing)}
							className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
						>
							<Edit className="h-4 w-4 mr-2" />
							{isEditing ? "Cancel Edit" : "Edit Profile"}
						</Button>
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-4">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				{/* Tenant Overview */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-3">
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Active Leases
									</p>
									<p className="text-sm font-medium text-gray-900">
										{stats.activeLeases}
									</p>
								</div>
								<div className="p-2 rounded-full bg-emerald-50">
									<Home className="h-5 w-5 text-emerald-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Total Payments
									</p>
									<p className="text-sm font-medium text-gray-900">
										{stats.totalPayments}
									</p>
								</div>
								<div className="p-2 rounded-full bg-blue-50">
									<Calendar className="h-5 w-5 text-blue-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Maintenance Requests
									</p>
									<p className="text-sm font-medium text-gray-900">
										{stats.maintenanceRequests}
									</p>
								</div>
								<div className="p-2 rounded-full bg-purple-50">
									<User className="h-5 w-5 text-purple-600" />
								</div>
							</div>
						</CardContent>
					</Card>
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardContent className="p-3">
							<div className="flex items-center justify-between">
								<div className="space-y-1">
									<p className="text-xs font-medium text-gray-500">
										Member Since
									</p>
									<p className="text-sm font-medium text-gray-900">
										{stats.membershipDuration}
									</p>
								</div>
								<div className="p-2 rounded-full bg-orange-50">
									<Calendar className="h-5 w-5 text-orange-600" />
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
						{/* Personal Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
									<User className="h-5 w-5 text-emerald-600" />
									<span>Personal Information</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Your personal details and contact information
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3 space-y-3">
								<div className="flex justify-center mb-4">
									<div className="relative">
										{formData?.profileImage ? (
											<Avatar className="h-20 w-20 ring-2 ring-emerald-200">
												<AvatarImage
													src={formData.profileImage}
													alt="User profile image"
													onError={(e) => {
														e.currentTarget.src = "/placeholder-user.jpg";
													}}
												/>
												<AvatarFallback>
													{(formData.firstname?.[0] ?? "") +
														(formData.lastname?.[0] ?? "")}
												</AvatarFallback>
											</Avatar>
										) : (
											<Avatar className="h-20 w-20 ring-2 ring-emerald-200">
												<AvatarImage
													src="/placeholder-user.jpg"
													alt="Placeholder"
												/>
												<AvatarFallback>
													{(formData.firstname?.[0] ?? "") +
														(formData.lastname?.[0] ?? "")}
												</AvatarFallback>
											</Avatar>
										)}
										{isEditing && (
											<>
												<input
													type="file"
													accept="image/*"
													className="hidden"
													ref={fileInputRef}
													onChange={handleImageUpload}
												/>
												<Button
													type="button"
													size="sm"
													className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 p-0 bg-emerald-600 hover:bg-emerald-700 text-white"
													onClick={handleButtonClick}
												>
													<Camera className="h-4 w-4" />
												</Button>
											</>
										)}
									</div>
								</div>
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
									<div className="space-y-1">
										<Label
											htmlFor="firstname"
											className="text-xs font-medium text-gray-700"
										>
											First Name *
										</Label>
										{errors.firstname && (
											<p className="text-xs text-red-600">{errors.firstname}</p>
										)}
										<Input
											id="firstname"
											value={formData.firstname ?? ""}
											onChange={(e) =>
												handleInputChange("firstname", e.target.value)
											}
											disabled={!isEditing}
											className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
										/>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="lastname"
											className="text-xs font-medium text-gray-700"
										>
											Last Name *
										</Label>
										{errors.lastname && (
											<p className="text-xs text-red-600">{errors.lastname}</p>
										)}
										<Input
											id="lastname"
											value={formData.lastname ?? ""}
											onChange={(e) =>
												handleInputChange("lastname", e.target.value)
											}
											disabled={!isEditing}
											className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
										/>
									</div>
								</div>
								<div className="space-y-1">
									<Label
										htmlFor="email"
										className="text-xs font-medium text-gray-700"
									>
										Email Address *
									</Label>
									{errors.email && (
										<p className="text-xs text-red-600">{errors.email}</p>
									)}
									<div className="relative">
										<Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
										<Input
											id="email"
											type="email"
											value={formData.email}
											onChange={(e) =>
												handleInputChange("email", e.target.value)
											}
											disabled={!isEditing}
											className="pl-10 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
										/>
									</div>
								</div>
								<div className="space-y-1">
									<Label
										htmlFor="phone"
										className="text-xs font-medium text-gray-700"
									>
										Phone Number *
									</Label>
									{errors.phone && (
										<p className="text-xs text-red-600">{errors.phone}</p>
									)}
									<div className="relative">
										<Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
										<Input
											id="phone"
											value={formData.phone ?? ""}
											onChange={(e) =>
												handleInputChange("phone", e.target.value)
											}
											disabled={!isEditing}
											className="pl-10 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
										/>
									</div>
								</div>
								<div className="space-y-1">
									<Label
										htmlFor="address"
										className="text-xs font-medium text-gray-700"
									>
										Address
									</Label>
									<Input
										id="address"
										value={formData.address ?? ""}
										onChange={(e) =>
											handleInputChange("address", e.target.value)
										}
										disabled={!isEditing}
										className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
									/>
								</div>
								<div className="space-y-1">
									<Label
										htmlFor="bio"
										className="text-xs font-medium text-gray-700"
									>
										Bio
									</Label>
									<Textarea
										id="bio"
										value={formData.bio ?? ""}
										onChange={(e) => handleInputChange("bio", e.target.value)}
										disabled={!isEditing}
										className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
										rows={3}
									/>
								</div>
							</CardContent>
						</Card>

						{/* Professional Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
									<User className="h-5 w-5 text-blue-600" />
									<span>Professional Information</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Your employment and account details
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3 space-y-3">
								<div className="space-y-1">
									<Label
										htmlFor="occupation"
										className="text-xs font-medium text-gray-700"
									>
										Occupation
									</Label>
									<Input
										id="occupation"
										value={formData.occupation ?? ""}
										onChange={(e) =>
											handleInputChange("occupation", e.target.value)
										}
										disabled={!isEditing}
										className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
									/>
								</div>
								<Separator />
								<div className="space-y-2">
									<h4 className="text-xs font-medium text-gray-900">
										Emergency Contact
									</h4>
									<div className="space-y-1">
										<Label
											htmlFor="emergencyContactName"
											className="text-xs font-medium text-gray-700"
										>
											Emergency Contact Name
										</Label>
										<Input
											id="emergencyContactName"
											value={formData.emergencyContactName ?? ""}
											onChange={(e) =>
												handleInputChange(
													"emergencyContactName",
													e.target.value
												)
											}
											disabled={!isEditing}
											className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
										/>
									</div>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="emergencyContactPhone"
												className="text-xs font-medium text-gray-700"
											>
												Emergency Phone
											</Label>
											<Input
												id="emergencyContactPhone"
												value={formData.emergencyContactPhone ?? ""}
												onChange={(e) =>
													handleInputChange(
														"emergencyContactPhone",
														e.target.value
													)
												}
												disabled={!isEditing}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											/>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="emergencyContactRelation"
												className="text-xs font-medium text-gray-700"
											>
												Relationship
											</Label>
											<Input
												id="emergencyContactRelation"
												value={formData.emergencyContactRelation ?? ""}
												onChange={(e) =>
													handleInputChange(
														"emergencyContactRelation",
														e.target.value
													)
												}
												disabled={!isEditing}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											/>
										</div>
									</div>
								</div>
								<Separator />
								<div className="space-y-2">
									<h4 className="text-xs font-medium text-gray-900">
										Account Information
									</h4>
									<div className="space-y-1 text-xs">
										<div className="flex justify-between">
											<span className="text-gray-600">Member Since:</span>
											<span className="font-medium">
												{new Date(formData.createdAt).toLocaleDateString()}
											</span>
										</div>
										<div className="flex justify-between">
											<span className="text-gray-600">Last Login:</span>
											<span className="font-medium">
												{new Date(formData.updatedAt).toLocaleDateString()}
											</span>
										</div>
										<div className="flex justify-between">
											<span className="text-gray-600">Account Status:</span>
											<Badge className="bg-emerald-100 text-emerald-800 text-xs">
												{formData.status}
											</Badge>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Active Leases */}
						{leases.length > 0 && (
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 lg:col-span-2">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<Home className="h-5 w-5 text-purple-600" />
										<span>Active Leases</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Your current lease agreements
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<div className="space-y-2">
										{leases.map((lease) => (
											<div
												key={lease.id}
												className="flex items-center justify-between p-2 rounded-lg bg-purple-50 border border-purple-100"
											>
												<div className="space-y-1">
													<p className="text-xs font-medium text-gray-700 truncate max-w-[200px]">
														{lease.propertyName} - Unit {lease.unitNumber}
													</p>
													<p className="text-xs text-gray-600">
														Rent: {formatCurrency(lease.rentAmount)} | Status:{" "}
														{lease.status}
													</p>
													<p className="text-xs text-gray-600">
														{new Date(lease.startDate).toLocaleDateString()} -{" "}
														{new Date(lease.endDate).toLocaleDateString()}
													</p>
												</div>
												<Badge className="bg-purple-100 text-purple-800 text-xs">
													{lease.status}
												</Badge>
											</div>
										))}
									</div>
								</CardContent>
							</Card>
						)}
					</div>

					{/* Save Button */}
					{isEditing && (
						<div className="flex justify-end space-x-2 mt-4">
							<Button
								type="button"
								variant="outline"
								onClick={() => setIsEditing(false)}
								className="border-gray-300 hover:bg-gray-50 text-sm"
							>
								Cancel
							</Button>
							<Button
								type="submit"
								className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
								disabled={isLoading}
							>
								{isLoading ? (
									<div className="flex items-center space-x-2">
										<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
										<span>Saving Changes...</span>
									</div>
								) : (
									<div className="flex items-center space-x-2">
										<Save className="h-4 w-4" />
										<span>Save Changes</span>
									</div>
								)}
							</Button>
						</div>
					)}
				</form>
			</div>
		</DashboardLayout>
	);
}
