"use client";

import { useState } from "react";
import {
	ArrowLeft,
	Save,
	User,
	Mail,
	Phone,
	MapPin,
	Building,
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
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

export default function NewUserPage() {
	const [isLoading, setIsLoading] = useState(false);
	const [formData, setFormData] = useState({
		firstName: "",
		lastName: "",
		email: "",
		phone: "",
		role: "",
		address: "",
		city: "",
		emergencyContact: "",
		emergencyPhone: "",
		notes: "",
		profileImage: "",
	});
	const router = useRouter();
	const { toast } = useToast();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);

		// Simulate API call
		setTimeout(() => {
			setIsLoading(false);
			toast({
				title: "ተጠቃሚ ተጨምሯል / User Added Successfully",
				description: `${formData.firstName} ${formData.lastName} has been added to the system`,
			});
			router.push("/dashboard/admin/users");
		}, 1500);
	};

	const handleInputChange = (field: string, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};

	return (
		<DashboardLayout
			userRole="admin"
			userName="አስተዳዳሪ አበበ / Admin Abebe"
			userEmail="admin@akeray.et"
		>
			<div className="space-y-6 p-4 sm:p-6 bg-gray-50 min-h-screen">
				{/* Header */}
				<div className="flex items-center justify-between flex-col sm:flex-row gap-4">
					<div className="flex items-center space-x-3">
						<Button
							variant="outline"
							size="sm"
							asChild
							className="border-gray-300 hover:bg-gray-100"
						>
							<Link href="/dashboard/admin/users">
								<ArrowLeft className="h-4 w-4 mr-2" />
								ተመለስ / Back
							</Link>
						</Button>
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								አዲስ ተጠቃሚ ጨምር / Add New User
							</h1>
							<p className="text-sm text-gray-500 mt-1">
								አዲስ ተጠቃሚ መረጃ ያስገቡ / Enter new user information
							</p>
						</div>
					</div>
				</div>

				<form onSubmit={handleSubmit} className="space-y-6">
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
						{/* Profile Section */}
						<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
									<User className="h-4 w-4 text-gray-600" />
									<span>የመገለጫ መረጃ / Profile Information</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-500">
									መሰረታዊ የተጠቃሚ መረጃ / Basic user information
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4 space-y-3">
								<div className="flex justify-center">
									<Avatar className="h-16 w-16 ring-2 ring-gray-200">
										<AvatarImage
											src={formData.profileImage || "/placeholder-user.jpg"}
										/>
										<AvatarFallback className="bg-gray-200 text-gray-700 font-medium text-sm">
											{formData.firstName[0]}
											{formData.lastName[0]}
										</AvatarFallback>
									</Avatar>
								</div>
								<div className="space-y-2">
									<Label htmlFor="firstName" className="text-sm text-gray-700">
										የመጀመሪያ ስም / First Name *
									</Label>
									<Input
										id="firstName"
										value={formData.firstName}
										onChange={(e) =>
											handleInputChange("firstName", e.target.value)
										}
										placeholder="Enter first name"
										required
										className="text-sm border-gray-300 focus:border-blue-500"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="lastName" className="text-sm text-gray-700">
										የአባት ስም / Last Name *
									</Label>
									<Input
										id="lastName"
										value={formData.lastName}
										onChange={(e) =>
											handleInputChange("lastName", e.target.value)
										}
										placeholder="Enter last name"
										required
										className="text-sm border-gray-300 focus:border-blue-500"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="role" className="text-sm text-gray-700">
										ሚና / Role *
									</Label>
									<Select
										value={formData.role}
										onValueChange={(value) => handleInputChange("role", value)}
										className="text-sm"
									>
										<SelectTrigger className="border-gray-300 focus:ring-0 focus:border-blue-500">
											<SelectValue placeholder="Select user role" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="admin" className="text-sm">
												አስተዳዳሪ / Administrator
											</SelectItem>
											<SelectItem value="owner" className="text-sm">
												ባለቤት / Property Owner
											</SelectItem>
											<SelectItem value="tenant" className="text-sm">
												ተከራይ / Tenant
											</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</CardContent>
						</Card>

						{/* Contact Information */}
						<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
									<Phone className="h-4 w-4 text-gray-600" />
									<span>የመገናኛ መረጃ / Contact Information</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-500">
									የኢሜይል እና ስልክ መረጃ / Email and phone details
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4 space-y-3">
								<div className="space-y-2">
									<Label htmlFor="email" className="text-sm text-gray-700">
										ኢሜይል / Email *
									</Label>
									<div className="relative">
										<Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
										<Input
											id="email"
											type="email"
											className="pl-10 text-sm border-gray-300 focus:border-blue-500"
											value={formData.email}
											onChange={(e) =>
												handleInputChange("email", e.target.value)
											}
											placeholder="user@example.com"
											required
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="phone" className="text-sm text-gray-700">
										ስልክ ቁጥር / Phone Number *
									</Label>
									<div className="relative">
										<Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
										<Input
											id="phone"
											className="pl-10 text-sm border-gray-300 focus:border-blue-500"
											value={formData.phone}
											onChange={(e) =>
												handleInputChange("phone", e.target.value)
											}
											placeholder="+251911234567"
											required
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="address" className="text-sm text-gray-700">
										አድራሻ / Address
									</Label>
									<div className="relative">
										<MapPin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
										<Input
											id="address"
											className="pl-10 text-sm border-gray-300 focus:border-blue-500"
											value={formData.address}
											onChange={(e) =>
												handleInputChange("address", e.target.value)
											}
											placeholder="Street address"
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="city" className="text-sm text-gray-700">
										ከተማ / City
									</Label>
									<Input
										id="city"
										className="text-sm border-gray-300 focus:border-blue-500"
										value={formData.city}
										onChange={(e) => handleInputChange("city", e.target.value)}
										placeholder="City name"
									/>
								</div>
							</CardContent>
						</Card>

						{/* Emergency Contact & Notes */}
						<Card className="w-full sm:w-auto h-auto border-gray-200 shadow-sm">
							<CardHeader className="p-4">
								<CardTitle className="flex items-center space-x-2 text-sm text-gray-800">
									<Shield className="h-4 w-4 text-gray-600" />
									<span>ተጨማሪ መረጃ / Additional Information</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-500">
									የአደጋ ጊዜ መገናኛ እና ማስታወሻዎች / Emergency contact and notes
								</CardDescription>
							</CardHeader>
							<CardContent className="p-4 space-y-3">
								<div className="space-y-2">
									<Label
										htmlFor="emergencyContact"
										className="text-sm text-gray-700"
									>
										የአደጋ ጊዜ መገናኛ / Emergency Contact
									</Label>
									<Input
										id="emergencyContact"
										className="text-sm border-gray-300 focus:border-blue-500"
										value={formData.emergencyContact}
										onChange={(e) =>
											handleInputChange("emergencyContact", e.target.value)
										}
										placeholder="Emergency contact name"
									/>
								</div>
								<div className="space-y-2">
									<Label
										htmlFor="emergencyPhone"
										className="text-sm text-gray-700"
									>
										የአደጋ ጊዜ ስልክ / Emergency Phone
									</Label>
									<Input
										id="emergencyPhone"
										className="text-sm border-gray-300 focus:border-blue-500"
										value={formData.emergencyPhone}
										onChange={(e) =>
											handleInputChange("emergencyPhone", e.target.value)
										}
										placeholder="+251911234567"
									/>
								</div>
								<div className="space-y-2">
									<Label htmlFor="notes" className="text-sm text-gray-700">
										ማስታወሻዎች / Notes
									</Label>
									<Textarea
										id="notes"
										className="text-sm border-gray-300 focus:border-blue-500"
										value={formData.notes}
										onChange={(e) => handleInputChange("notes", e.target.value)}
										placeholder="Additional notes about the user..."
										rows={4}
									/>
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Action Buttons */}
					<div className="flex justify-end space-x-4 p-4 bg-white">
						<Button
							variant="outline"
							type="button"
							asChild
							className="border-gray-300 hover:bg-gray-100 text-gray-700"
						>
							<Link href="/dashboard/admin/users">ተወው / Cancel</Link>
						</Button>
						<Button
							type="submit"
							className="bg-blue-600 hover:bg-blue-700 text-white"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span className="text-sm">በመጨመር ላይ... / Adding...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span className="text-sm">ተጠቃሚ ጨምር / Add User</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
