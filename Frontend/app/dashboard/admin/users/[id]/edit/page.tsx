"use client";

import { useEffect, useState } from "react";
import {
	ArrowLeft,
	Save,
	User,
	Mail,
	Phone,
	MapPin,
	Shield,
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

export default function EditUserPage() {
	const params = useParams();
	const router = useRouter();
	const { toast } = useToast();
	const userId = String(params.id || "");

	const [isLoading, setIsLoading] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [role, setRole] = useState<"owner" | "tenant" | "">("");

	const [formData, setFormData] = useState({
		firstName: "",
		lastName: "",
		email: "",
		phone: "",
		role: "tenant",
		address: "",
		city: "",
		emergencyContact: "",
		emergencyPhone: "",
		notes: "",
		status: "pending" as "active" | "inactive" | "pending",
		// role-specific
		idNumber: "",
		occupation: "",
		location: "",
	});

	const toUiStatus = (s: any): "active" | "inactive" | "pending" => {
		const v = String(s || "").toLowerCase();
		if (v === "approved") return "active";
		if (v === "rejected") return "inactive";
		return "pending";
	};
	const toApiStatus = (s: "active" | "inactive" | "pending") =>
		s === "active" ? "approved" : s === "inactive" ? "rejected" : "pending";

	useEffect(() => {
		const load = async () => {
			setLoading(true);
			setError("");
			try {
				// Try owner first
				try {
					const oRes = await api.get(`/admin/owners/${userId}`);
					const o = oRes.data;
					setRole("owner");
					setFormData((prev) => ({
						...prev,
						firstName: o.firstname || "",
						lastName: o.lastname || "",
						email: o.email || "",
						phone: o.phone || "",
						role: "owner",
						address: o.location || "",
						city: "",
						status: toUiStatus(o.status),
						notes: o.rejectionReason
							? `Rejection reason: ${o.rejectionReason}`
							: "",
						location: o.location || "",
						idNumber: o.idNumber || "",
						occupation: "",
						emergencyContact: o.emergencyContact || "",
						emergencyPhone: o.emergencyPhone || "",
					}));
					setLoading(false);
					return;
				} catch {}

				// Fallback to tenant
				const tRes = await api.get(`/admin/tenant/${userId}`);
				const t = tRes.data;
				setRole("tenant");
				setFormData((prev) => ({
					...prev,
					firstName: t.firstname || "",
					lastName: t.lastname || "",
					email: t.email || "",
					phone: t.phone || "",
					role: "tenant",
					address: "",
					city: "",
					status: toUiStatus(t.status),
					notes: t.rejectionReason
						? `Rejection reason: ${t.rejectionReason}`
						: "",
					idNumber: t.idNumber || "",
					occupation: t.occupation || "",
					location: "",
					emergencyContact: t.emergencyContact || "",
					emergencyPhone: t.emergencyPhone || "",
				}));
			} catch (e: any) {
				setError(e?.response?.data?.message || "Failed to load user");
			} finally {
				setLoading(false);
			}
		};
		if (userId) load();
	}, [userId]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		try {
			if (role === "owner") {
				await api.patch(`/admin/owners/${userId}`, {
					firstname: formData.firstName,
					lastname: formData.lastName,
					email: formData.email,
					phone: formData.phone,
					location: formData.location || formData.address,
					emergencyContact: formData.emergencyContact,
					emergencyPhone: formData.emergencyPhone,
					status: toApiStatus(formData.status),
				});
			} else if (role === "tenant") {
				await api.patch(`/admin/tenant/${userId}`, {
					firstname: formData.firstName,
					lastname: formData.lastName,
					email: formData.email,
					phone: formData.phone,
					idNumber: formData.idNumber,
					occupation: formData.occupation,
					emergencyContact: formData.emergencyContact,
					emergencyPhone: formData.emergencyPhone,
					status: toApiStatus(formData.status),
				});
			}
			toast({
				title: "ተጠቃሚ ተዘምኗል / User Updated Successfully",
				description: `${formData.firstName} ${formData.lastName} information has been updated`,
			});
			router.push(`/dashboard/admin/users/${userId}`);
		} catch (e: any) {
			toast({
				title: "Update failed",
				description: e?.response?.data?.message || "Unexpected error",
				variant: "destructive",
			});
		} finally {
			setIsLoading(false);
		}
	};

	const handleInputChange = (field: string, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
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

	if (error) {
		return (
			<DashboardLayout
				userRole="admin"
				userName="አስተዳዳሪ አበበ / Admin Abebe"
				userEmail="admin@akeray.et"
			>
				<div className="px-2 sm:px-4 py-4 text-center text-red-600">
					{error}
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
							<Link href={`/dashboard/admin/users/${userId}`}>
								<ArrowLeft className="h-4 w-4 mr-2" />
								ተመለስ / Back
							</Link>
						</Button>
						<div>
							<h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-1">
								ተጠቃሚ አርም / Edit User
							</h1>
							<p className="text-sm text-gray-600">
								የተጠቃሚ መረጃ ያዘምኑ / Update user information
							</p>
						</div>
					</div>
				</div>

				<form onSubmit={handleSubmit} className="space-y-6">
					<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
						{/* Profile Section */}
						<Card className="hover:shadow-md transition-shadow duration-200">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-lg">
									<User className="h-5 w-5 text-emerald-600" />
									<span>የመገለጫ መረጃ / Profile Information</span>
								</CardTitle>
								<CardDescription className="text-sm">
									መሰረታዊ የተጠቃሚ መረጃ / Basic user information
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4 p-4">
								<div className="flex justify-center">
									<Avatar className="h-20 w-20 ring-4 ring-emerald-200">
										<AvatarImage src="/placeholder-user.jpg" />
										<AvatarFallback className="bg-gradient-to-br from-emerald-500 to-blue-500 text-white font-bold text-lg">
											{formData.firstName?.[0] || "U"}
											{formData.lastName?.[0] || ""}
										</AvatarFallback>
									</Avatar>
								</div>
								<div className="space-y-2">
									<Label htmlFor="firstName" className="text-sm">
										የመጀመሪያ ስም / First Name *
									</Label>
									<Input
										id="firstName"
										value={formData.firstName}
										onChange={(e) =>
											handleInputChange("firstName", e.target.value)
										}
										required
										className="text-sm"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="lastName" className="text-sm">
										የአባት ስም / Last Name *
									</Label>
									<Input
										id="lastName"
										value={formData.lastName}
										onChange={(e) =>
											handleInputChange("lastName", e.target.value)
										}
										required
										className="text-sm"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="role" className="text-sm">
										ሚና / Role *
									</Label>
									<Select
										value={formData.role}
										onValueChange={(value) => handleInputChange("role", value)}
										className="text-sm"
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="owner">
												ባለቤት / Property Owner
											</SelectItem>
											<SelectItem value="tenant">ተከራይ / Tenant</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-2">
									<Label htmlFor="status" className="text-sm">
										ሁኔታ / Status *
									</Label>
									<Select
										value={formData.status}
										onValueChange={(value) =>
											handleInputChange("status", value)
										}
										className="text-sm"
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="active">ንቁ / Active</SelectItem>
											<SelectItem value="inactive">
												ንቁ ያልሆነ / Inactive
											</SelectItem>
											<SelectItem value="pending">በመጠባበቅ / Pending</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</CardContent>
						</Card>

						{/* Contact Information */}
						<Card className="hover:shadow-md transition-shadow duration-200">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-lg">
									<Phone className="h-5 w-5 text-blue-600" />
									<span>የመገናኛ መረጃ / Contact Information</span>
								</CardTitle>
								<CardDescription className="text-sm">
									የኢሜይል እና ስልክ መረጃ / Email and phone details
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4 p-4">
								<div className="space-y-2">
									<Label htmlFor="email" className="text-sm">
										ኢሜይል / Email *
									</Label>
									<div className="relative">
										<Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
										<Input
											id="email"
											type="email"
											className="pl-10 text-sm"
											value={formData.email}
											onChange={(e) =>
												handleInputChange("email", e.target.value)
											}
											required
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="phone" className="text-sm">
										ስልክ ቁጥር / Phone Number *
									</Label>
									<div className="relative">
										<Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
										<Input
											id="phone"
											className="pl-10 text-sm"
											value={formData.phone}
											onChange={(e) =>
												handleInputChange("phone", e.target.value)
											}
											required
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="address" className="text-sm">
										አድራሻ / Address
									</Label>
									<div className="relative">
										<MapPin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
										<Input
											id="address"
											className="pl-10 text-sm"
											value={formData.address}
											onChange={(e) =>
												handleInputChange("address", e.target.value)
											}
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="city" className="text-sm">
										ከተማ / City
									</Label>
									<Input
										id="city"
										className="text-sm"
										value={formData.city}
										onChange={(e) => handleInputChange("city", e.target.value)}
									/>
								</div>
								{role === "owner" && (
									<div className="space-y-2">
										<Label htmlFor="location" className="text-sm">
											Owner Location
										</Label>
										<Input
											id="location"
											className="text-sm"
											value={formData.location}
											onChange={(e) =>
												handleInputChange("location", e.target.value)
											}
										/>
									</div>
								)}
								{role === "tenant" && (
									<>
										<div className="space-y-2">
											<Label htmlFor="idNumber" className="text-sm">
												ID Number
											</Label>
											<Input
												id="idNumber"
												className="text-sm"
												value={formData.idNumber}
												onChange={(e) =>
													handleInputChange("idNumber", e.target.value)
												}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="occupation" className="text-sm">
												Occupation
											</Label>
											<Input
												id="occupation"
												className="text-sm"
												value={formData.occupation}
												onChange={(e) =>
													handleInputChange("occupation", e.target.value)
												}
											/>
										</div>
									</>
								)}
							</CardContent>
						</Card>

						{/* Emergency Contact & Notes */}
						<Card className="hover:shadow-md transition-shadow duration-200">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-lg">
									<Shield className="h-5 w-5 text-purple-600" />
									<span>ተጨማሪ መረጃ / Additional Information</span>
								</CardTitle>
								<CardDescription className="text-sm">
									የአደጋ ጊዜ መገናኛ እና ማስታወሻዎች / Emergency contact and notes
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4 p-4">
								<div className="space-y-2">
									<Label htmlFor="emergencyContact" className="text-sm">
										የአደጋ ጊዜ መገናኛ / Emergency Contact
									</Label>
									<Input
										id="emergencyContact"
										className="text-sm"
										value={formData.emergencyContact}
										onChange={(e) =>
											handleInputChange("emergencyContact", e.target.value)
										}
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="emergencyPhone" className="text-sm">
										የአደጋ ጊዜ ስልክ / Emergency Phone
									</Label>
									<Input
										id="emergencyPhone"
										className="text-sm"
										value={formData.emergencyPhone}
										onChange={(e) =>
											handleInputChange("emergencyPhone", e.target.value)
										}
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="notes" className="text-sm">
										ማስታወሻዎች / Notes
									</Label>
									<Textarea
										id="notes"
										className="text-sm"
										value={formData.notes}
										onChange={(e) => handleInputChange("notes", e.target.value)}
										rows={4}
									/>
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Action Buttons */}
					<div className="flex justify-end space-x-4 px-2 sm:px-4 py-4">
						<Button
							variant="outline"
							type="button"
							asChild
							className="hover:scale-105 transition-transform duration-200"
						>
							<Link href={`/dashboard/admin/users/${userId}`}>
								ተወው / Cancel
							</Link>
						</Button>
						<Button
							type="submit"
							className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 text-white hover:scale-105 transition-transform duration-200"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span className="text-sm">በማዘመን ላይ... / Updating...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span className="text-sm">ለውጦች ቀምጥ / Save Changes</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
